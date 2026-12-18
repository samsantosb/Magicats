// Short mono transients rendered once, then pitched and positioned per event.
// One Web Audio source per gesture, even for the layered metallic resonances.
export const soundRate = 24000;
export function synthesize(skin, contact, slot = 0) {
  const out = new Float32Array(
    soundRate *
      (slot === 4
        ? 1.08
        : slot === 2
          ? 0.76
          : slot === 1
            ? 0.59
            : contact
              ? 0.39
              : 0.46),
  );
  let seed = 1627 + skin * 47 + Number(contact) + slot * 7;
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
  // Clouds of short, independently filtered particles. Dense, dry grains for
  // sand, sparse brittle attacks for ice, wider low splashes for water.
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function scatter(start, span, count, low, high, length, level) {
    for (let n = 0; n < count; n++) {
      const f = random(),
        freq = low * (high / low) ** random();
      hiss(
        start + span * f,
        length * (0.36 + random()),
        freq,
        freq * (0.24 + random() * 0.48),
        level * (0.25 + 0.75 * random()) * (1 - 0.6 * f),
        0.00045,
      );
    }
  }
  function shards(at, count, span, base) {
    for (let i = 0; i < count; i++) {
      const u = i / count,
        h = base * (0.78 + random() * 1.45),
        t = at + span * u ** 1.55;
      hiss(t, 0.028, 4000, 850, 0.25, 0.0007);
      layer(
        t,
        0.09 + 0.21 * random(),
        h,
        h * (0.89 + random() * 0.19),
        0.18 * (1 - u * 0.64),
        0,
        0.001,
      );
      ring(t + 0.002, 0.12, h * 1.52, 0.052);
    }
  }
  function gust(at, span, from, to, amp) {
    let lo = 0,
      mid = 0;
    const frames = Math.round(span * soundRate);
    for (
      let j = 0, i = Math.round(at * soundRate);
      j < frames && i < out.length;
      j++, i++
    ) {
      const u = j / frames,
        f = from * (to / from) ** u;
      lo += Math.min(0.94, (f * 5.7) / soundRate) * (random() * 2 - 1 - lo);
      mid += ((f * 1.2) / soundRate) * (lo - mid);
      out[i] +=
        (lo - mid) *
        amp *
        Math.sin(Math.PI * u) ** 1.6 *
        (0.83 + 0.17 * Math.cos(u * 17));
    }
  }
  const second = slot === 1,
    field = slot === 2,
    ultimate = slot === 4;
  const big = ultimate || contact;
  const span = ultimate
    ? 0.89
    : field
      ? 0.62
      : second
        ? 0.43
        : contact
          ? 0.29
          : 0.34;
  if (contact) thump(skin === 5 ? 126 : 182, skin === 5 ? 0.65 : 0.21);
  switch (skin) {
    case 0: {
      gust(0, span, second ? 500 : 1550, second ? 2600 : 320, 0.74);
      scatter(0.015, span * 0.89, field ? 85 : 52, 560, 3900, 0.055, 0.12);
      for (let i = 0; i < (second ? 4 : 7); i++) {
        const f = 240 + random() * 580;
        layer(
          i * 0.045,
          0.091,
          f,
          f * (second ? 2.7 : 1.46),
          second ? 0.27 : 0.12,
        );
      }
      if (ultimate) gust(0.1, 0.75, 280, 97, 0.79);
      break;
    }
    case 1:
      hiss(0, 0.22, 2180, 140, 0.44, 0.009);
      gust(0, span, second ? 270 : 960, second ? 2260 : 95, 1.3);
      scatter(0.013, span, field ? 66 : 22, 1100, 4760, 0.035, 0.19);
      if (big || field) layer(0.008, span, 127, 39, 0.47);
      if (ultimate)
        for (let i = 0; i < 3; i++) hiss(0.14 + i * 0.23, 0.25, 950, 62, 0.74);
      break;
    case 2: {
      const chord = ultimate
        ? [392, 587, 784, 988, 1175]
        : field
          ? [523, 659, 784, 1047]
          : second
            ? [988, 659, 494]
            : contact
              ? [1318, 988]
              : [659, 988, 1318];
      chord.forEach((h, i) =>
        ring(
          i * (ultimate ? 0.09 : 0.039),
          span * 0.73,
          h,
          0.22 / (1 + i * 0.31),
        ),
      );
      gust(0, span, 540, 2600, 0.18);
      break;
    }
    case 3:
      for (const h of [137, 141, 209])
        layer(
          0,
          span,
          field ? h * 0.66 : h * 1.9,
          field ? h * 2 : h * 0.42,
          0.24,
          0,
          0.017,
        );
      gust(0.014, span, second ? 1700 : 690, field ? 1380 : 130, 0.86);
      if (second || ultimate)
        for (let i = 0; i < 3; i++) hiss(i * 0.094, 0.17, 1430, 150, 0.39);
      break;
    case 4:
      gust(0, span, field ? 1840 : 420, field ? 390 : 2850, 0.92);
      layer(
        0.01,
        span,
        second ? 455 : 1150,
        second ? 1480 : 380,
        0.075,
        0,
        0.047,
      );
      if (second) gust(0.13, 0.38, 1900, 420, 0.71);
      if (ultimate) {
        scatter(0, 0.13, 20, 1330, 4660, 0.034, 0.34);
        layer(0.03, 0.87, 123, 39, 0.43);
      }
      break;
    case 5:
      gust(0, span, 730, 135, 0.98);
      if (big || field) {
        ring(0.002, 0.096, 407, 0.35);
        ring(0.006, 0.16, 223, 0.38);
        hiss(0.003, 0.087, 2710, 386, 0.48);
        layer(0.01, span, 97, 34, 0.69);
      }
      if (second || field || ultimate)
        scatter(0.03, span * 0.81, 44, 113, 1290, 0.072, 0.44);
      if (second) layer(0.012, 0.29, 410, 116, 0.28);
      break;
    case 6:
      scatter(0, span, field ? 114 : 64, 913, 4290, 0.063, 0.15);
      gust(0, span, 2220, 295, 0.49);
      for (let j = 0; j < (ultimate ? 6 : second ? 3 : 2); j++)
        layer(0.046 * j, 0.183, 301 + j * 89, 224 + j * 90, 0.13);
      if (field || second) hiss(0.04, 0.24, 630, 132, 0.5);
      break;
    case 7:
      if (second) gust(0, 0.28, 370, 2860, 0.82);
      if (field || ultimate)
        for (const at of [0, 0.153, 0.406, 0.55]) layer(at, 0.2, 135, 47, 0.45);
      if (!field)
        for (let i = 0; i < (ultimate ? 6 : 3); i++) {
          const at = (second ? 0.14 : 0) + i * (ultimate ? 0.096 : 0.026);
          hiss(at, 0.116, 4900 - i * 310, 630, 0.47, 0.002);
          layer(at, 0.087, 1670 - i * 160, 355, 0.092);
        }
      if (contact) layer(0.005, 0.14, 285, 87, 0.4);
      break;
    case 8:
      if (contact || second) {
        hiss(0, 0.12, 3710, 260, 0.46, 0.001);
        layer(0.005, 0.094, 527, 128, 0.24);
      }
      gust(0, span, field ? 410 : 2500, field ? 1310 : 570, 0.52);
      shards(
        0.002,
        ultimate ? 23 : contact ? 9 : field ? 12 : 5,
        span * 0.74,
        field ? 921 : second ? 1910 : 1480,
      );
      if (field || ultimate) scatter(0.025, span, 95, 920, 4100, 0.045, 0.16);
      break;
    case 9:
      gust(
        0,
        second ? 0.23 : span,
        contact ? 3910 : 550,
        contact ? 890 : 2960,
        0.95,
      );
      if (contact || ultimate || field) {
        [991, 1531, 2327, 3269].forEach((h, i) =>
          ring(
            0.002 + i * 0.001,
            span * (1 - i * 0.12),
            h,
            0.26 / (1 + i * 0.45),
          ),
        );
      }
      layer(
        0.01,
        second ? 0.21 : 0.19,
        field ? 235 : 795,
        field ? 990 : 204,
        0.13,
      );
      if (ultimate) gust(0.12, 0.4, 1880, 177, 0.72);
      break;
    case 10:
      (field
        ? [587, 740, 880, 1175]
        : second
          ? [523, 659, 784]
          : ultimate
            ? [294, 440, 587, 740, 880]
            : [587, 880]
      ).forEach((h, i) => {
        ring(0.061 * i, span * 0.68, h, 0.22);
        ring(0.061 * i, 0.19, h * 2, 0.041);
      });
      gust(0, span, 710, 1590, 0.17);
      break;
    case 11:
      for (let i = 0; i < (ultimate ? 15 : field ? 9 : 4); i++)
        hiss(i * 0.031 * random(), 0.054, 4650, 315, 0.56, 0.0006);
      layer(
        0.006,
        span,
        field ? 119 : second ? 380 : 224,
        field ? 1130 : 44,
        0.42,
      );
      if (ultimate || second) gust(0.032, span, 388, 67, 1.37);
      break;
    case 12:
      if (ultimate) {
        gust(0, 0.85, 350, 1300, 1.1);
        hiss(0.02, 0.49, 1990, 164, 0.65);
        scatter(0.06, 0.64, 80, 910, 4420, 0.039, 0.17);
      } else if (second) {
        gust(0, 0.36, 610, 2280, 0.84);
        scatter(0.06, 0.32, 41, 2510, 4790, 0.033, 0.15);
      } else if (field) {
        for (let j = 0; j < 4; j++)
          layer(0.073 * j, 0.115, 325 + j * 81, 1090, 0.32);
        gust(0.12, 0.42, 1000, 2310, 0.42);
      } else {
        for (let i = 0; i < 3; i++) ring(i * 0.03, 0.18, 824 + i * 437, 0.21);
        if (contact) shards(0, 6, 0.082, 1220);
        scatter(0.018, 0.21, 35, 1710, 4180, 0.042, 0.13);
      }
      break;
    case 13:
      if (second) {
        gust(0, 0.19, 425, 3180, 0.58);
        gust(0.17, 0.26, 3180, 380, 0.61);
      }
      for (let j = 0; j < (ultimate ? 3 : field ? 4 : 2); j++) {
        const at = j * (ultimate ? 0.146 : field ? 0.078 : 0.047);
        ring(at, span * 0.7, [1047, 1568, 2093, 1319][j], 0.19);
        hiss(at, 0.03, 2430, 330, 0.23, 0.001);
      }
      layer(0.005, span, second ? 1120 : 290, second ? 220 : 735, 0.11);
      break;
    case 18:
    case 19: {
      const solar = skin === 19;
      if (contact) {
        thump(solar ? 208 : 177);
        hiss(0.01, 0.15, 1900, 130, 0.48, 0.002);
        ring(0.01, 0.14, solar ? 863 : 712, 0.11);
      } else if (field) {
        gust(0, 0.6, 170, 2200, 0.46);
        for (const [i, hz] of [330, 494, 660, 988].entries())
          ring(i * 0.072, 0.42, hz, 0.25);
        shards(0.08, 9, 0.39, 1600);
      } else if (ultimate && solar) {
        for (const [i, hz] of [220, 330, 494, 554, 659, 988].entries())
          ring(0.134 * i, 0.38, hz, 0.27);
        gust(0.01, 0.96, 110, 2400, 0.52);
      } else if (second || ultimate) {
        const rise = solar ? 0.39 : ultimate ? 0.27 : 0.075;
        layer(0, rise, 190, 990, 0.42, 0, 0.05);
        gust(0, rise, 250, 3350, 0.48);
        layer(rise, span, 200, 49, 0.61);
        hiss(rise, span, 1710, 210, 0.5, 0.007);
      } else {
        for (let j = 0; j < (slot === 3 ? 4 : 5); j++) {
          layer(j / 12, 0.11, (solar ? 1060 : 870) + j * 37, 161, 0.31);
          gust(j / 12, 0.087, 1740, 510, 0.22);
        }
      }
      break;
    }
    case 16:
    case 17: {
      const dark = skin === 16;
      if (ultimate) {
        gust(0, 0.54, 1700, 110, 0.56);
        layer(0.03, 0.52, dark ? 190 : 85, dark ? 42 : 280, 0.41);
        for (let j = 0; j < 4; j++)
          ring(
            j * 0.123,
            0.32,
            (dark ? 880 : 440) * 2 ** (((dark ? -1 : 1) * j) / 4),
            0.2,
          );
      } else if (field) {
        gust(0, 0.62, 380, 3100, 0.56);
        layer(0, 0.62, 170, dark ? 1090 : 660, 0.22);
        if (dark) shards(0.06, 11, 0.4, 1270);
      } else if (second && dark) {
        gust(0, 0.46, 2400, 140, 0.72);
        layer(0.02, 0.38, 190, 45, 0.49);
      } else
        for (let j = 0; j < (contact ? 1 : second ? 5 : dark ? 3 : 4); j++) {
          const at = j * 0.083;
          gust(at, 0.082, 3300, 810, 0.37);
          ring(at, 0.107, (dark ? 1680 : 1270) + j * 134, 0.17);
          layer(at, 0.076, contact ? 207 : 630, 98, 0.29);
        }
      break;
    }
    case 15:
      if (second) {
        gust(0, 0.42, 350, 2900, 0.64);
        gust(0.14, 0.29, 1700, 290, 0.32);
      } else if (field || ultimate) {
        for (let j = 0; j < (ultimate ? 5 : 2); j++)
          ring(j * 0.105, 0.43, [440, 660, 880, 990, 1320][j], 0.31);
        gust(0, 0.4, 280, 2080, 0.47);
      } else {
        gust(0, 0.1, 1440, 370, 0.66);
        layer(0.012, 0.093, contact ? 195 : 360, 84, 0.44);
        ring(0.014, 0.076, contact ? 634 : 850, 0.3);
        ring(0.015, 0.05, 1476, 0.14);
      }
      break;
    case 14:
      // A close dry scrape followed by falling grit, with no tonal chime.
      gust(0, span, second ? 240 : 1370, second ? 1840 : 255, 1.07);
      scatter(
        0,
        span,
        ultimate ? 660 : field ? 480 : contact ? 115 : 250,
        510,
        4860,
        0.012,
        0.245,
      );
      scatter(0.02, span * 0.91, second ? 48 : 29, 140, 940, 0.049, 0.35);
      if (second || big)
        layer(0.014, span, second ? 63 : 133, second ? 147 : 39, 0.31);
      if (ultimate) gust(0.14, 0.74, 130, 510, 0.88);
      break;
  }
  // Smooth the tail even on truncated grains and keep DC out of the mix.
  let dc = 0;
  for (let i = 0; i < out.length; i++) {
    dc += 0.009 * (out[i] - dc);
    out[i] = (out[i] - dc) * Math.min(1, (out.length - i - 1) / 260);
  }
  let peak = 0.05;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let n = 0; n < out.length; n++) out[n] = out[n] / peak;
  out[out.length - 1] = 0;
  return out;
}
