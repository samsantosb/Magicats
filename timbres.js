// Short mono transients rendered once, then pitched and positioned per event.
// One Web Audio source per gesture, even for the layered metallic resonances.
export const soundRate = 24000;
export function synthesize(skin, contact) {
  const out = new Float32Array(soundRate * 0.56);
  let seed = 1627 + skin * 47 + Number(contact);
  function layer(at, duration, from, to, gain, band = 0, attack = 0.004) {
    let phase = 0,
      low = 0,
      slow = 0;
    for (
      let j = 0, i = Math.round(at * soundRate);
      j < duration * soundRate && i < out.length;
      j++, i++
    ) {
      const t = j / soundRate,
        u = t / duration,
        hz = from * (to / from) ** u;
      let v;
      if (band) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        low +=
          Math.min(0.96, (hz * 5.6) / soundRate) *
          (seed / 2147483648 - 1 - low);
        slow += ((hz * band) / soundRate) * (low - slow);
        v = (low - slow) * 3;
      } else {
        phase += (Math.PI * 2 * hz) / soundRate;
        v = Math.sin(phase);
      }
      out[i] += gain * v * Math.min(1, t / attack) * Math.exp(-5 * u) * (1 - u);
    }
  }
  const hiss = (at, d, a, b, g, attack) => layer(at, d, a, b, g, 1.6, attack);
  const ring = (at, d, h, g) => layer(at, d, h, h * 0.998, g);
  const thump = (hz = 165, g = 0.44) => layer(0, 0.28, hz, 42, g, 0, 0.002);
  if (contact) thump(skin === 5 ? 148 : 215, skin === 5 ? 0.83 : 0.32);
  switch (skin) {
    case 0: // foam and rising air bubbles
      hiss(0, 0.46, 1120, 3800, 0.48, 0.036);
      for (let i = 0; i < 5; i++)
        layer(0.017 + i * 0.033, 0.096, 315 + 91 * i, 845 + i * 175, 0.19);
      break;
    case 1: // ignition, expanding flame, cracking embers
      hiss(0, 0.51, 1950, 125, 0.76, 0.014);
      layer(0.01, 0.32, 151, 51, 0.43);
      for (const t of [0.03, 0.071, 0.131, 0.16])
        hiss(t, 0.031, 4550, 900, 0.22);
      break;
    case 2:
      [659, 988, 1318, 1976].forEach((h, i) =>
        ring(0.034 * i, 0.42, h, 0.26 / (1 + i * 0.5)),
      );
      hiss(0, 0.28, 1200, 3300, 0.085, 0.03);
      break;
    case 3:
      for (const h of [174, 182, 265]) layer(0, 0.44, h * 1.6, h * 0.45, 0.28);
      hiss(0.01, 0.27, 930, 179, 0.52);
      break;
    case 4:
      hiss(0, 0.46, 690, 3890, 0.54, 0.05);
      layer(0.024, 0.3, 1180, 380, 0.15, 0, 0.041);
      break;
    case 5: // matabi, wood knock and low body
      hiss(0, 0.29, 680, 155, 0.78, contact ? 0.002 : 0.026);
      if (contact) {
        ring(0.002, 0.096, 407, 0.41);
        ring(0.006, 0.16, 223, 0.39);
        hiss(0.002, 0.072, 2640, 622, 0.51);
        layer(0.016, 0.46, 84, 41, 0.62);
      } else layer(0.01, 0.23, 302, 102, 0.31);
      break;
    case 6:
      for (let i = 0; i < 6; i++)
        hiss(i * 0.021, 0.137, 1560 + 383 * i, 390, 0.27);
      ring(0, 0.16, 440, 0.29);
      ring(0.047, 0.2, 659, 0.17);
      break;
    case 7: // three rakes across the stereo-positioned source
      for (let i = 0; i < 3; i++) {
        const t = i * 0.024;
        hiss(t, 0.119, 4900 - i * 310, 630, 0.48, 0.002);
        layer(t, 0.079, 1750 - i * 202, 390, 0.123);
      }
      if (contact) layer(0.005, 0.14, 285, 87, 0.39);
      break;
    case 8:
      hiss(0, 0.14, 3260, 1100, 0.31);
      [1420, 2183, 3175, 1784, 2660].forEach((h, i) =>
        ring(i * 0.023, 0.285 - i * 0.024, h, 0.23),
      );
      break;
    case 9: // blade cutting air and inharmonic steel partials
      hiss(
        0,
        0.27,
        contact ? 4600 : 1280,
        contact ? 1050 : 3930,
        0.39,
        contact ? 0.002 : 0.025,
      );
      if (contact)
        [1027, 1571, 2351, 3343].forEach((h, i) =>
          ring(0.003 + i * 0.001, 0.49 - i * 0.062, h, 0.315 / (1 + i * 0.42)),
        );
      else layer(0.021, 0.18, 819, 206, 0.12);
      break;
    case 10:
      ring(0, 0.25, 587, 0.26);
      ring(0.032, 0.29, 880, 0.23);
      hiss(0, 0.16, 1290, 400, 0.08);
      break;
    case 12:
      for (let i = 0; i < 3; i++) ring(i * 0.041, 0.15, 842 + i * 403, 0.21);
      hiss(0.025, 0.21, 2066, 615, 0.17);
      break;
    case 13:
      ring(0, 0.36, 1047, 0.25);
      ring(0.064, 0.3, 1568, 0.18);
      layer(0.005, 0.17, 290, 770, 0.13);
      break;
    case 14:
      hiss(0, 0.32, 1550, 180, 0.45);
      layer(0.05, 0.3, 128, 38, 0.38);
      break;
    case 11:
      for (const t of [0, 0.018, 0.052, 0.091])
        hiss(t, 0.061, 4800, 383, 0.57, 0.001);
      layer(0.009, 0.29, 211, 45, 0.52);
      break;
  }
  let peak = 0.05;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let n = 0; n < out.length; n++) out[n] = out[n] / peak;
  return out;
}
