// Map the thumb to the same eight bearings as WASD, including the network codec.
export function bearing(x, y) {
  if (Math.hypot(x, y) < 7) return [0, 0];
  const angle = (Math.round((Math.atan2(y, x) * 4) / Math.PI) * Math.PI) / 4;
  return [Math.round(Math.cos(angle)) || 0, Math.round(Math.sin(angle)) || 0];
}

export function touchControls(hud, actions) {
  const pad = document.getElementById("stick");
  const thumb = pad.firstElementChild;
  const root = document.documentElement;
  if (matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0)
    root.classList.add("touch");
  let move = null,
    attack = null,
    axis = [0, 0];
  function stopMove() {
    move = null;
    axis = [0, 0];
    thumb.style.transform = "";
    pad.classList.remove("active");
  }
  function reset() {
    clearTimeout(attack?.timer);
    stopMove();
    attack?.button?.classList.remove("pressed");
    attack = null;
  }
  function updateMove(e) {
    const x = e.clientX - move.x,
      y = e.clientY - move.y;
    axis = bearing(x, y);
    const scale = Math.min(1, move.radius / Math.max(1, Math.hypot(x, y)));
    thumb.style.transform = `translate(${x * scale}px,${y * scale}px)`;
  }
  function updateAim(e) {
    const x = e.clientX - attack.x,
      y = e.clientY - attack.y;
    attack.point = attack.direct
      ? [e.clientX, e.clientY]
      : Math.hypot(x, y) > 7
        ? [x, y]
        : null;
    actions.aim(attack);
  }
  hud.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !actions.active()) return;
    root.classList.add("touch");
    const button = e.target.closest(".rune,#special,#roll,#areaCast");
    if (!button && e.target.closest("button,input,dialog")) return;
    e.preventDefault();
    hud.setPointerCapture(e.pointerId);
    const x = e.clientX,
      y = e.clientY;
    if (button?.id === "roll") {
      actions.roll();
      return;
    }
    if (!button && x < innerWidth * 0.45 && y > innerHeight * 0.42) {
      if (move) return;
      const box = pad.getBoundingClientRect();
      const inside = pad.contains(e.target);
      move = {
        id: e.pointerId,
        x: inside ? box.x + box.width / 2 : x,
        y: inside ? box.y + box.height / 2 : y,
        radius: box.width * 0.32,
      };
      pad.style.setProperty("--sx", move.x + "px");
      pad.style.setProperty("--sy", move.y + "px");
      pad.classList.add("active");
      updateMove(e);
      return;
    }
    if (attack) return;
    const slot = !button
      ? 0
      : button.id === "areaCast"
        ? 4
        : button.id === "special"
          ? 3
          : [...button.parentElement.children].indexOf(button);
    if (slot < 0) return;
    attack = { id: e.pointerId, x, y, slot, button, direct: !button };
    button?.classList.add("pressed");
    updateAim(e);
    // Give a thumb starting on M1 time to point before the first shot.
    if (slot === 0 && button) {
      attack.timer = setTimeout(() => {
        attack.timer = null;
        actions.start(0);
      }, 85);
    } else actions.start(slot);
  });
  hud.addEventListener("pointermove", (e) => {
    if (move?.id === e.pointerId) updateMove(e);
    if (attack?.id === e.pointerId) updateAim(e);
  });
  function end(e) {
    if (move?.id === e.pointerId) stopMove();
    if (attack?.id !== e.pointerId) return;
    const cancel = e.type !== "pointerup";
    if (!cancel) updateAim(e);
    const { button, slot, timer } = attack;
    if (timer) {
      clearTimeout(timer);
      if (!cancel) actions.start(slot);
    }
    button?.classList.remove("pressed");
    attack = null;
    actions.end(slot, cancel);
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    hud.addEventListener(event, end);
  return {
    reset,
    direction: () => (move ? axis : null),
    track() {
      if (attack) actions.aim(attack);
    },
  };
}

// Free aim outside the cone. A tap without direction picks the closest clear rival.
export function aimScore(origin, target, point, direct, distance) {
  if (!point) return distance;
  const dx = target[0] - origin[0],
    dy = target[1] - origin[1];
  const x = point[0] - origin[0],
    y = point[1] - origin[1];
  const gap = Math.hypot(dx - x, dy - y);
  if (direct) return gap <= 42 ? gap : Infinity;
  const lengths = Math.hypot(x, y) * Math.hypot(dx, dy);
  if (!lengths) return Infinity;
  const cosine = (dx * x + dy * y) / lengths;
  if (cosine < Math.cos(Math.PI / 12)) return Infinity;
  return (1 - cosine) * 900 + gap * 0.06;
}

// Keep the world still until the player reaches the edge of the central band.
export function cameraAnchor(previous, player, margin) {
  return Math.max(
    player - margin,
    Math.min(player + margin, previous ?? player),
  );
}
