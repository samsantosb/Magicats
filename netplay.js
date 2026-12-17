// Same ICE connection as the room. Only gameplay inputs use the lossy lane.
// Negotiated out of band so PeerJS keeps ownership of its datachannel handler.
export function openLane(link, receive) {
  try {
    const lane = link.peerConnection.createDataChannel("magicats-input", {
      ordered: false,
      negotiated: true,
      id: 42,
      maxRetransmits: 0,
    });
    link.fast = lane;
    lane.onopen = () => {
      if (link.open) link.send({ fastReady: true });
    };
    lane.onmessage = ({ data }) => {
      if (!link.open || typeof data !== "string" || data.length > 8192) return;
      let packet;
      try {
        packet = JSON.parse(data);
      } catch {
        return;
      }
      if (Array.isArray(packet?.inputs)) {
        if (packet.inputs.length > 16) return;
        unpack(packet.inputs);
        receive(packet);
      }
    };
  } catch {
    // Browsers without negotiated channels retain immediate reliable delivery.
  }
}

// Only canonical cursor directions have a compact representation. Aim
// coordinates on any actual cast remain unmodified even at long range.
const bearings = Array.from({ length: 128 }, (_, n) => {
  const angle = (n * Math.PI) / 64;
  return [
    Math.round(1024 * Math.cos(angle)) || 0,
    Math.round(1024 * Math.sin(angle)) || 0,
  ];
});
const bearingIds = new Map(bearings.map(([x, y], id) => [x * 4096 + y, id]));
// Consecutive movement samples often repeat the same command. A tick
// number alone reuses the previous input within this datagram only.
export function pack(rows) {
  let last;
  return rows.map((row) => {
    const [tick, v] = row;
    if (last && v.length === last.length && v.every((x, i) => last[i] === x))
      return tick;
    last = v;
    if (v.length === 5 && !v[4] && Math.abs(v[3]) <= 1024) {
      const id = bearingIds.get(v[2] * 4096 + v[3]);
      if (id != null && v[2] === bearings[id][0] && v[3] === bearings[id][1])
        return [tick, [v[0], v[1], id]];
    }
    return row;
  });
}
export function unpack(rows) {
  let last;
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    if (Array.isArray(r)) {
      last = r[1];
      if (
        Array.isArray(last) &&
        last.length === 3 &&
        Number.isInteger(last[2]) &&
        bearings[last[2]]
      ) {
        r[1] = last = [last[0], last[1], ...bearings[last[2]], 0];
      }
    } else if (Number.isInteger(r) && last) rows[j] = [r, last];
  }
  return rows;
}

// Keep streams separate for guests relayed by the host. Repeat recent ticks
// on the quick lane and send every command exactly once over reliable WebRTC.
export class InputStream {
  recent = [];
  pending = [];
  constructor(quick, backup) {
    this.quick = quick;
    this.backup = backup;
  }
  push(rows) {
    const payload = [...this.recent, ...rows];
    this.recent = payload.slice(-4);
    let sent = true;
    for (let k = 0; k < payload.length; k += 16)
      sent = this.quick(payload.slice(k, k + 16)) && sent;
    this.pending.push(...rows);
    if (!sent || this.pending.length >= 6) this.flush();
    else if (!this.timer) this.timer = setTimeout(() => this.flush(), 85);
  }
  flush() {
    clearTimeout(this.timer);
    this.timer = null;
    while (this.pending.length) this.backup(this.pending.splice(0, 16));
  }
}
export function deliver(link, round, i, rows) {
  link.streams ??= new Map();
  let stream = link.streams.get(i);
  if (stream?.round !== round) {
    stream?.flush();
    stream = new InputStream(
      (inputs) => {
        const lane = link.fast;
        if (
          !link.fastReady ||
          lane?.readyState !== "open" ||
          lane.bufferedAmount > 8192
        )
          return false;
        try {
          lane.send(JSON.stringify({ round, i, inputs: pack(inputs) }));
          return true;
        } catch {
          return false;
        }
      },
      (inputs) => {
        if (link.open) link.send({ round, i, inputs });
      },
    );
    stream.round = round;
    link.streams.set(i, stream);
  }
  stream.push(rows);
}
export function drain(links) {
  for (const link of links) link.streams?.forEach((s) => s.flush());
}

// Only quantize idle facing, never the position, aim or range of a cast.
export function facing(v) {
  if (v[4] || v.length !== 5 || (!v[2] && !v[3])) return v;
  const a =
    (Math.round((Math.atan2(v[3], v[2]) * 64) / Math.PI) * Math.PI) / 64;
  return [
    v[0],
    v[1],
    Math.round(Math.cos(a) * 1024) || 0,
    Math.round(Math.sin(a) * 1024) || 0,
    0,
  ];
}

// Coalesce tiny cursor drift on shared tick boundaries. Movement, attacks,
// big turns, rolls and channelled beams always use this tick's input.
export function sampleFacing(v, t, prev) {
  const next = facing(v);
  if (next === v || !prev || prev[4] || prev.length !== 5 || t % 3 === 0)
    return next;
  const dx = next[2] - prev[2],
    dy = next[3] - prev[3];
  if (dx * dx + dy * dy > 210 * 210) return next;
  next[2] = prev[2];
  next[3] = prev[3];
  return next;
}

// Use the freshest host sample as the clock. Contiguous input confirmation
// is still required by rollback, but a missing packet must not slow the clock.
export class HostClock {
  tick = -1;
  rate = 1;
  observe(rows) {
    for (const [tick] of rows) this.tick = Math.max(this.tick, tick);
  }
  update(local, rtt, ms) {
    const goal = clockRate(local, this.tick, rtt);
    this.rate += (goal - this.rate) * (1 - Math.exp(-ms / 125));
    return this.rate;
  }
}

// The host runs at 60 Hz. Ease guest clocks toward its estimated tick,
// with a dead band so individual packets don't modulate movement.
export function clockRate(t, received, rtt) {
  if (received < 0 || !rtt) return 1;
  const lead = received + 1 + Math.min(10, rtt * 0.03) - t;
  if (Math.abs(lead) <= 2) return 1;
  return (
    1 +
    Math.sign(lead) *
      Math.min(lead > 0 ? 0.16 : 0.05, (Math.abs(lead) - 2) * 0.012)
  );
}

export class Reconciliation {
  offsets = [];
  headings = [];
  // Use the shortest arc across ±π. Keep casts, grabs and rolls frame-exact.
  face(view, me, dt) {
    view.cats.forEach((c, i) => {
      const a = this.headings[i];
      if (
        i !== me &&
        a != null &&
        c.hp &&
        !c.casting &&
        !c.rolling &&
        !c.leap &&
        !c.push &&
        !c.pouncing &&
        !c.form &&
        !c.lift &&
        !c.windup &&
        !c.channelEnd &&
        c.grabbing == null &&
        c.captive == null &&
        c.blinkAt !== view.t
      ) {
        const diff = c.angle - a;
        c.angle =
          a +
          Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt / 38));
      }
      this.headings[i] = c.angle;
    });
  }
  correct(game, me) {
    if (game.dirty === Infinity) return;
    const old = game.s;
    game.flush();
    if (game.s.t !== old.t || game.s.end) {
      this.offsets = [];
      return;
    }
    this.offsets = game.s.cats.map((cat, i) => {
      const prev = old.cats[i];
      if (
        !cat.hp ||
        cat.dodge ||
        cat.leap ||
        cat.push ||
        cat.captive != null ||
        cat.grabbing != null ||
        cat.blinkAt !== prev.blinkAt ||
        prev.dodge ||
        prev.leap ||
        prev.push
      )
        return;
      const x = prev.x - cat.x + (this.offsets[i]?.x || 0);
      const y = prev.y - cat.y + (this.offsets[i]?.y || 0);
      const distance = Math.hypot(x, y);
      if (distance < 0.006 || distance > 1.8) return;
      const scale = Math.min(1, (i === me ? 0.22 : 0.85) / distance);
      return { x: x * scale, y: y * scale };
    });
  }
  apply(view, dt) {
    if (view.end) return view;
    const decay = Math.exp(-dt / 45);
    // interpolate() has already made private copies of all render poses.
    this.offsets.forEach((o, i) => {
      if (!o) return;
      const cat = view.cats[i];
      if (
        !cat.hp ||
        cat.dodge ||
        cat.push ||
        cat.grabbing != null ||
        cat.captive != null ||
        cat.blinkAt === view.t ||
        cat.leap ||
        Math.hypot(o.x, o.y) < 0.006
      ) {
        this.offsets[i] = null;
        return;
      }
      cat.x += o.x;
      cat.y += o.y;
      o.x *= decay;
      o.y *= decay;
    });
    return view;
  }
}

// Recover only confirmed inputs. Predictions in history must never become
// authoritative when a host relays commands between two guests.
export class InputRecovery {
  next = new Map();
  replies = new WeakMap();
  stalledAt = null;
  progress = -1;
  poll(game, me, links, round, now) {
    const confirmed = Math.min(...game.last);
    const blocked = game.waiting || (game.s.end && confirmed < game.s.t - 1);
    if (!blocked) this.stalledAt = null;
    else if (this.stalledAt == null || confirmed !== this.progress)
      this.stalledAt = now;
    this.progress = confirmed;
    for (const i of game.humans) {
      if (i === me) continue;
      const from = game.last[i] + 1;
      if (from >= game.s.t || now < (this.next.get(i) ?? 0)) continue;
      // Skip ordinary latency. A hole behind newer rows, a prediction
      // stop or a provisional finish needs a repair even on a quiet link.
      if (
        !game.waiting &&
        !game.s.end &&
        (game.s.t - from < 8 || !game.frames.get(from + 5)?.[i])
      )
        continue;
      const link = me === 0 ? links.find((l) => l.slot === i) : links[0];
      if (!link?.open) continue;
      link.send({ round, repair: from, i });
      this.next.set(
        i,
        now + Math.max(125, Math.min(500, (link.rtt || 60) * 1.5)),
      );
    }
    return this.stalledAt != null && now - this.stalledAt >= 15000;
  }
  reply(game, me, link, round, message, now) {
    const { repair: from, i } = message;
    if (
      !link.open ||
      message.round !== round ||
      !Number.isSafeInteger(from) ||
      from < 0 ||
      !game.humans.includes(i) ||
      (me === 0 ? i === link.slot : i !== me)
    )
      return;
    const last = this.replies.get(link) ?? new Map();
    if (now < (last.get(i) ?? 0)) return;
    this.replies.set(link, last);
    last.set(i, now + 80);
    const inputs = [];
    for (let t = from; t < from + 16; t++) {
      const row = game.frames.get(t)?.[i];
      if (!row) break;
      inputs.push([t, row]);
    }
    if (inputs.length) link.send({ round, i, inputs });
  }
}
