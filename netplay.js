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
      if (Array.isArray(packet?.inputs)) receive(packet);
    };
  } catch {
    // Browsers without negotiated channels retain immediate reliable delivery.
  }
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
    this.recent = payload.slice(-2);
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
          lane.send(JSON.stringify({ round, i, inputs }));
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
    Math.round(Math.cos(a) * 1024),
    Math.round(Math.sin(a) * 1024),
    0,
  ];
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
        prev.dodge ||
        prev.leap ||
        prev.push
      )
        return;
      const x = prev.x - cat.x + (this.offsets[i]?.x || 0);
      const y = prev.y - cat.y + (this.offsets[i]?.y || 0);
      const distance = Math.hypot(x, y);
      if (distance < 0.006 || distance > 1.8) return;
      const scale = Math.min(1, (i === me ? 0.22 : 0.55) / distance);
      return { x: x * scale, y: y * scale };
    });
  }
  apply(view, dt) {
    if (view.end) return view;
    const decay = Math.exp(-dt / 42);
    // interpolate() has already made private copies of all render poses.
    this.offsets.forEach((o, i) => {
      if (!o) return;
      const cat = view.cats[i];
      if (
        !cat.hp ||
        cat.dodge ||
        cat.push ||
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
