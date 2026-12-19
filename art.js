import { cameraAnchor } from "./touch.js";
import { echoPoint } from "./sim.js";
import { woodland, understory } from "./woodland.js";
import { gouache, tailoring } from "./atelier.js";
import { breeds, appearance } from "./breeds.js";
import { buildPlaza } from "./belaflora.js";
import { trunks, daylight } from "./geometry.js";
import * as T from "three";
import {
  affinity,
  bladePose,
  rollTicks,
  liftHeight,
  twisterTicks,
  grabHeight,
  skyCuts,
  staffPass,
  grabFrames,
  hookPull,
  throwPhase,
  leapHeight,
  seasonAt,
  seasonTicks,
  classes,
  colors,
  radius,
  areas,
} from "./sim";
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
document.body.prepend(renderer.domElement);

const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 150);
const sun = new T.DirectionalLight(0xffebbf, 2.1);
sun.position.set(-6, 10, 5);
scene.add(sun, new T.HemisphereLight(0xfffaff, 0xb199b9, 1.75));
const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
};
const gold = "#ffbd50",
  ink = "#271f39",
  cream = "#fff1c9";
const geo = new Map(),
  mats = new Map();
function shape(g, c, x, y, z, a, b, d, type = "ball", top = 0.01, n = 10) {
  const key = type + top + "-" + n;
  if (!geo.has(key))
    geo.set(
      key,
      type === "ball"
        ? new T.SphereGeometry(1, 14, 10)
        : type === "rock"
          ? new T.DodecahedronGeometry(1)
          : type === "ring"
            ? new T.TorusGeometry(1, top, 5, 64)
            : new T.CylinderGeometry(top, 1, 1, n),
    );
  const materialKey = type === "rock" ? "facet:" + c : c;
  if (!mats.has(materialKey))
    mats.set(
      materialKey,
      c[0] === "!"
        ? new T.MeshBasicMaterial({ color: c.slice(1) })
        : new T.MeshStandardMaterial({
            color: c,
            flatShading: type === "rock",
          }),
    );
  let o = new T.Mesh(geo.get(key), mats.get(materialKey));
  g.add(o);
  o.position.set(x, y, z);
  o.scale.set(a, b, d);
  return o;
}
const disc = (g, c, y, r, h, top = 1, n = 48) =>
  shape(g, c, 0, y, 0, r, h, r, "cone", top, n);
const ring = (g, c, y, r, w) => {
  let o = shape(g, c, 0, y, 0, r, r, r, "ring", w / r);
  o.rotation.x = Math.PI / 2;
  return o;
};
// Warm lit planes, violet half-tones and a narrow ink edge on the silhouette.
const painted = new Map();
const softBall = new T.SphereGeometry(1, 32, 22);
// The arena camera sees the smallest details at just a few pixels.
const arenaBalls = [
  new T.SphereGeometry(1, 8, 6),
  new T.SphereGeometry(1, 14, 10),
  new T.SphereGeometry(1, 24, 16),
];
function paintCoat(obj) {
  if (obj.isMesh && obj.geometry.type === "SphereGeometry") {
    if (playing) {
      const size = Math.max(obj.scale.x, obj.scale.y, obj.scale.z);
      obj.geometry = arenaBalls[size < 0.17 ? 0 : size < 0.45 ? 1 : 2];
    } else if (obj.scale.x >= 0.07) obj.geometry = softBall;
  }
  if (!obj.isMesh || !obj.material.isMeshStandardMaterial) return;
  const robe = obj.geometry === tailoring.robe;
  const key = robe ? "robe" + obj.material.id : obj.material;
  if (!painted.has(key)) {
    const m = obj.material.clone();
    if (robe) m.defines = { BROCADE: 1 };
    m.onBeforeCompile = gouache;
    painted.set(key, m);
  }
  obj.material = painted.get(key);
}
// Paint directly on the curved head so markings follow every turn and blink.
const faces = new Map();
function portraitMaterial(kind) {
  if (faces.has(kind)) return faces.get(kind);
  const { fur, mark, bib } = breeds[kind];
  const base = new T.Color(fur),
    dark = new T.Color(mark),
    light = new T.Color(bib),
    c = new T.Color(),
    rouge = new T.Color("#ef8073"),
    apricot = new T.Color("#ee863a");
  const width = 768,
    height = 384,
    data = new Uint8Array(width * height * 4);
  // Three sphere UVs, painted independently of the triangulation.
  for (let row = 0; row < height; row++) {
    const latitude = ((row + 0.5) / height - 0.5) * Math.PI;
    const r = Math.cos(latitude),
      y = Math.sin(latitude);
    for (let col = 0; col < width; col++) {
      const a = ((col + 0.5) * Math.PI * 2) / width;
      const x = -Math.cos(a) * r,
        z = Math.sin(a) * r,
        w = Math.abs(x);
      c.copy(base);
      if (kind === 7)
        c.lerp(
          dark,
          Math.min(1, Math.max(0, (z + 0.13 - y * 0.18 - 0.69) * 3.5)),
        );
      if (kind === 8) {
        if (x < -0.08 + 0.16 * Math.sin(y * 6) && y > -0.19 + x * 0.21)
          c.copy(apricot);
        if (x > 0.28 + 0.1 * Math.sin(y * 7) && y > 0.09 - 0.14 * x)
          c.copy(dark);
        if (z < -0.36 && x < 0.34) c.copy(dark);
      }
      if (kind === 3 && y < 0.14 - 1.45 * w + 0.035 * Math.sin(x * 13))
        c.copy(light);
      if ([1, 4, 11].includes(kind)) {
        if (y < -0.18 - w * 0.47 && z > 0) c.copy(light);
        if (
          (y > 0.19 && w < 0.012 + (y - 0.19) * 0.31) ||
          (y > 0.24 &&
            Math.abs(w - 0.24 - y * 0.16) <
              Math.min(0.09, (y - 0.24) * 0.42 + 0.006))
        )
          c.copy(dark);
        if (
          (w > 0.66 &&
            Math.abs(y - 0.31 * w + 0.27) < 0.082 * (w - 0.55) * 3) ||
          (w > 0.7 && Math.abs(y - 0.28 * w + 0.49) < 0.055)
        )
          c.copy(dark);
      }
      if (
        kind === 2 &&
        z > 0.65 &&
        w < 0.33 &&
        Math.abs(y - 0.41 - w * w * 1.5) < 0.024
      )
        c.lerp(dark, 0.38);
      // Feather the edge of the mask into little tufts of fur.
      const hair =
        Math.sin(x * 153 + y * 91 + Math.sin(y * 85) * 1.5) *
        Math.sin(78 * y - 47 * x);
      if (z > 0.2 && kind !== 2 && kind !== 5) {
        const blush = Math.exp(-58 * ((w - 0.59) ** 2 + (y + 0.19) ** 2));
        c.lerp(rouge, blush * 0.1);
        if (y < 0.42)
          c.lerp(
            light,
            Math.max(0, 1 - 6 * Math.abs(y + 0.22 + 0.56 * w + hair * 0.034)) *
              0.18,
          );
        if (w > 0.34 && w < 0.84 && y < 0.26 && y > -0.26)
          c.multiplyScalar(1 + 0.09 * hair);
      }
      const k = (row * width + col) * 4;
      c.convertLinearToSRGB();
      data[k] = Math.min(255, Math.round(c.r * 255));
      data[k + 1] = Math.min(255, Math.round(c.g * 255));
      data[k + 2] = Math.min(255, Math.round(c.b * 255));
      data[k + 3] = 255;
    }
  }
  const map = new T.DataTexture(data, width, height);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const m = new T.MeshStandardMaterial({ map });
  faces.set(kind, m);
  return m;
}
const facePaint = new T.MeshStandardMaterial({ vertexColors: true });
// A continuous tapered tube with local pivot at the root. Share immutable
// geometry between cats and animate the pivot independently per actor.
const tails = new Map();
function makeTail(kind, fur, stripe, toe, width) {
  const key = kind || fur;
  if (!tails.has(key)) {
    const coon = kind === 1,
      bare = kind === 2;
    const spine = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0),
      new T.Vector3(0.36, 0.17, -0.04),
      new T.Vector3(coon ? 0.69 : 0.56, coon ? 0.49 : 0.38, -0.07),
      new T.Vector3(coon ? 0.73 : 0.61, coon ? 0.79 : 0.63, -0.035),
      new T.Vector3(coon ? 0.57 : 0.43, coon ? 0.98 : 0.84, 0.035),
      new T.Vector3(coon ? 0.43 : 0.32, coon ? 1.01 : 0.87, 0.085),
    ]);
    const geo = new T.TubeGeometry(spine, 64, 1, 20, false);
    const pos = geo.attributes.position,
      rgb = [];
    for (let i = 0; i < pos.count; i++) {
      const t = geo.attributes.uv.getX(i),
        p = spine.getPointAt(t);
      const end = Math.min(1, (1 - t) * 9);
      const r =
        width *
        0.14 *
        (bare ? 1.23 - 0.65 * t : 0.87 + 0.18 * Math.sin(t * Math.PI)) *
        Math.sqrt(end * (2 - end));
      pos.setXYZ(
        i,
        p.x + (pos.getX(i) - p.x) * r,
        p.y + (pos.getY(i) - p.y) * r,
        p.z + (pos.getZ(i) - p.z) * r,
      );
      const ring = (t > 0.47 && t < 0.56) || (t > 0.68 && t < 0.76);
      let col = fur;
      if (kind === 7 || kind === 8) col = t > 0.37 ? stripe : fur;
      else if (!bare) col = t > 0.84 ? toe : ring ? stripe : fur;
      const c = new T.Color(col);
      rgb.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geo.computeVertexNormals();
    tails.set(key, geo);
  }
  const tail = new T.Mesh(tails.get(key), facePaint);
  tail.position.set(0.28, 0.25, -0.26);
  return tail;
}
// Only combine rigid siblings. Moving joints keep their local transforms.
const batchMaterials = new Map();
function batchDetails(parent, joints) {
  const groups = new Map();
  for (const part of parent.children) {
    if (part.children.length) batchDetails(part, joints);
    if (!part.isMesh || joints.has(part)) continue;
    const m = part.material;
    if (m.map || m.vertexColors || m.transparent) continue;
    const style = m.isMeshBasicMaterial
      ? "basic"
      : m.flatShading
        ? "facet"
        : "smooth";
    const key = part.geometry.id + style;
    if (!groups.has(key)) groups.set(key, { style, parts: [] });
    groups.get(key).parts.push(part);
  }
  for (const { style, parts } of groups.values()) {
    if (parts.length < 2) continue;
    if (!batchMaterials.has(style)) {
      const original = parts[0].material;
      const white = original.clone();
      white.onBeforeCompile = original.onBeforeCompile;
      white.color.set(0xffffff);
      batchMaterials.set(style, white);
    }
    const batch = new T.InstancedMesh(
      parts[0].geometry,
      batchMaterials.get(style),
      parts.length,
    );
    parts.forEach((part, i) => {
      part.updateMatrix();
      batch.setMatrixAt(i, part.matrix);
      batch.setColorAt(i, part.material.color);
      parent.remove(part);
    });
    parent.add(batch);
  }
}
// Stride per travelled unit, vertical lift, forward lean, and stride length.
const gaitProfiles = [
  [1.42, 0.08, 0.08, 0.23],
  [1.85, 0.19, 0.22, 0.33],
  [1.25, 0.07, 0.07, 0.17],
  [1.62, 0.1, 0.18, 0.32],
  [1.92, 0.22, 0.19, 0.31],
  [1.19, 0.115, 0.15, 0.24],
  [1.68, 0.18, 0.12, 0.31],
  [2.04, 0.14, 0.29, 0.37],
  [1.21, 0.04, 0.09, 0.18],
  [1.53, 0.1, 0.13, 0.2],
  [1.64, 0.16, 0.08, 0.29],
  [1.94, 0.12, 0.24, 0.34],
  [1.76, 0.14, 0.12, 0.28],
  [1.24, 0.06, 0.04, 0.18],
  [1.37, 0.09, 0.15, 0.23],
  [1.8, 0.16, 0.21, 0.34],
  [2.04, 0.084, 0.29, 0.37],
  [2.12, 0.15, 0.24, 0.36],
  [1.84, 0.11, 0.21, 0.27],
  [1.99, 0.16, 0.18, 0.33],
];
function cat(g, id, kind = 0) {
  const [, bounce, lean, reach] = gaitProfiles[id];
  const breed = breeds[kind],
    coon = kind === 1,
    plush = kind === 5,
    bare = kind === 2,
    orange = kind === 4;
  const [, coat, original] = classes[id],
    fur = kind ? breed.fur : original,
    muzzle = breed.bib || cream,
    stripe = kind ? breed.mark : coat,
    tailWidth = plush ? 1.35 : coon ? 1.62 : bare ? 0.39 : orange ? 1.19 : 1,
    toe = bare ? fur : kind === 7 ? stripe : muzzle,
    gem = colors[affinity[id]],
    trim = [
      gold,
      "#ffd58b",
      "#b28148",
      "#d495ff",
      "#f7ce81",
      "#ffb858",
      "#ffdb81",
      "#fbc0a4",
      "#e4ffff",
      gold,
      "#ffdd83",
      "#ffe16b",
      "#ffbb6e",
      "#ffdf75",
      "#ffea9c",
      "#ffcd72",
      "#ff526a",
      "#73fff2",
      "#ffce68",
      "#163e7d",
    ][id];
  const limb = (...args) => shape(g, ...args);
  const tail = makeTail(kind, fur, stripe, toe, tailWidth);
  g.add(tail);
  const suit = ["#302c4c", "#ff8831", "#25489f", "#f06a29"][id - 16];
  const cuff = ["#9287bc", "#163963", cream, "#193872"][id - 16];
  const feet = [];
  for (let i of [-1, 1]) {
    feet.push(limb(ink, i * 0.22, 0.125, 0.12, 0.158, 0.13, 0.21));
    feet.push(limb(cuff ?? toe, i * 0.22, 0.14, 0.24, 0.14, 0.105, 0.12));
  }
  const fabric = (parent, color, geometry) => {
    const mesh = shape(parent, color, 0, 0, 0, 1, 1, 1);
    mesh.geometry = geometry;
  };
  if (suit) {
    fabric(g, suit, tailoring.jacket);
    for (const side of [-1, 1])
      limb(id === 16 ? ink : suit, side * 0.217, 0.365, 0, 0.228, 0.235, 0.277);
  } else {
    fabric(g, coat, tailoring.robe);
    fabric(g, trim, tailoring.hem);
    limb(ink, 0, 0.59, 0.353, 0.155, 0.38, 0.09);
    for (let i of [-1, 1]) {
      limb(coat, i * 0.41, 0.64, 0, 0.19, 0.32, 0.22).rotation.z = i * 0.45;
      limb(
        kind === 7 || kind === 3 ? toe : fur,
        i * 0.51,
        0.49,
        0.14,
        0.135,
        0.146,
        0.145,
      );
      limb(trim, i * 0.155, 0.57, 0.424, 0.02, 0.35, 0.02).rotation.z =
        -i * 0.17;
    }
    limb(coat, 0, 0.96, 0, 0.55, 0.19, 0.48);
    limb(trim, 0, 0.878, 0.463, 0.136, 0.143, 0.07, "rock");
    limb(gem, 0, 0.88, 0.52, 0.08, 0.095, 0.038);
  }
  // Two wind-blown ties trail the shoulder opposite the staff.
  const streamers = [];
  if (!suit && ![5, 7, 9].includes(id))
    for (const side of [-1, 1]) {
      const tie = group(g, side * 0.29, 0.94, -0.27);
      const sash = shape(tie, side < 0 ? trim : coat, 0, 0, 0, 1, 1, 1);
      sash.geometry = tailoring.sash;
      tie.scale.set(side * 0.92, 1, side < 0 ? 0.86 : 1.1);
      streamers.push(tie);
    }
  const headStart = g.children.length;
  const face = limb(
    fur,
    0,
    1.4,
    0,
    plush ? 0.752 : bare ? 0.616 : orange ? 0.757 : coon ? 0.72 : 0.687,
    plush ? 0.598 : orange ? 0.57 : 0.555,
    0.54,
  );
  if (kind) {
    face.material = portraitMaterial(kind);
  }
  const ears = [];
  for (const i of [-1, 1]) {
    const ear = group(g, i * (bare ? 0.511 : 0.502), 1.808, 0.265);
    ears.push(ear);
    const earFur =
      kind === 7 ? stripe : kind === 8 ? (i === 1 ? stripe : "#ed893e") : fur;
    const h = plush
      ? 0.54
      : bare
        ? 1.08
        : coon
          ? 0.98
          : orange
            ? 0.58
            : kind === 3 && i < 0
              ? 0.49
              : 0.665;
    const w = bare ? 0.395 : coon ? 0.309 : 0.27;
    shape(
      ear,
      earFur,
      0,
      0,
      0,
      w,
      h,
      0.245,
      "cone",
      kind === 3 && i < 0 ? 0.26 : 0.02,
      3,
    );
    shape(
      ear,
      plush ? "#a07e86" : bare ? "#c57774" : "#ed9087",
      0,
      0.035,
      0.142,
      w * 0.58,
      h * 0.65,
      0.122,
      "cone",
      0.01,
      3,
    );
    if (coon) {
      for (let j = 0; j < 3; j++) {
        shape(
          ear,
          stripe,
          i * j * 0.03,
          0.51,
          0.03,
          0.048,
          0.285 - j * 0.048,
          0.047,
          "cone",
          0.01,
          5,
        ).rotation.z = -i * j * 0.34;
        const a = j * 0.37;
        limb(
          j === 2 ? muzzle : fur,
          i * (0.657 - 0.05 * j),
          1.35 - 0.135 * j,
          0.175,
          0.19,
          0.48,
          0.175,
          "cone",
          0.025,
          6,
        ).rotation.z = -i * (1.42 + a);
      }
      for (let j = 0; j < 3; j++)
        limb(
          muzzle,
          i * (0.16 + j * 0.12),
          1.04 + 0.05 * j,
          0.399,
          0.127,
          0.36,
          0.114,
          "cone",
          0.015,
          6,
        ).rotation.z = i * (2.75 - 0.36 * j);
    } else if (!bare) {
      limb(
        fur,
        i * 0.55,
        1.245,
        0.09,
        orange ? 0.29 : 0.235,
        0.26,
        0.19,
        "cone",
        0.01,
        4,
      ).rotation.z = i * 2.13;
    }
    if (bare) {
      for (let j = 0; j < 2; j++)
        limb(
          stripe,
          i * 0.124,
          1.586 + j * 0.062,
          0.518 - j * 0.033,
          0.147,
          0.012,
          0.014,
        ).rotation.z = i * 0.17;
    }
    if (kind === 3 && i === -1) {
      for (let j = 0; j < 2; j++)
        limb(
          "#ffb499",
          -0.453 - 0.052 * j,
          1.316,
          0.434 - j * 0.052,
          0.014,
          0.061,
          0.016,
        ).rotation.z = 0.43;
      shape(ear, trim, -0.12, -0.016, 0.174, 0.068, 0.091, 0.063, "ring", 0.22);
    }
    limb(
      muzzle,
      i * 0.108,
      1.231,
      0.469,
      orange || coon || plush ? 0.199 : 0.165,
      coon ? 0.14 : 0.122,
      0.083,
    );
    limb(ink, i * 0.286, 1.423, 0.496, 0.096, 0.126, 0.061);
    limb(
      "!" +
        (kind === 6 && i > 0
          ? "#efac46"
          : (breed.eye ??
            [
              "#51b2c6",
              "#ca602e",
              "#57b6aa",
              "#c994f8",
              "#a3c454",
              "#e29942",
              "#72b878",
              "#ff395e",
              "#00b5da",
              "#94faba",
              "#68cba5",
              "#b8ed65",
              "#69e5a9",
              "#64cfff",
              "#0696ac",
              "#89eac1",
            ][id])),
      i * 0.286,
      1.423,
      0.526,
      0.078,
      0.111,
      0.043,
    );
    limb("!#241c32", i * 0.28, 1.423, 0.558, 0.062, 0.091, 0.023);
    limb("!#fff2b2", i * 0.316, 1.374, 0.579, 0.015, 0.014, 0.009);
    limb(ink, i * 0.306, 1.609, 0.444, 0.066, 0.014, 0.019).rotation.z =
      i * 0.16;
    limb(ink, i * 0.045, 1.208, 0.558, 0.049, 0.011, 0.013).rotation.z =
      i * 0.34;
    limb(ink, i * 0.016, 1.242, 0.574, 0.023, 0.008, 0.01).rotation.z =
      -i * 0.97;
    for (let j = 0; j < 3; j++)
      limb(
        "!#fff0c0",
        i * (0.381 + j * 0.035),
        1.266 + 0.035 * (j % 2),
        0.477 - j * 0.023,
        0.012,
        0.013,
        0.009,
      );
    if (!kind)
      for (let j = 0; j < 2; j++)
        limb(
          coat,
          i * (0.59 - j * 0.025),
          1.35 + j * 0.085,
          0.267,
          0.074,
          0.023,
          0.061,
        ).rotation.z = i * 0.38;
    limb("!#ffffff", i * 0.278, 1.478, 0.584, 0.03, 0.039, 0.015);
    limb(
      kind === 3 ? "#bf7c7a" : "#f38c81",
      i * 0.417,
      1.28,
      0.411,
      0.09,
      0.037,
      0.029,
    );
    if (!bare)
      for (let j = 0; j < 2; j++)
        limb(
          kind === 3 || kind === 7 ? cream : ink,
          i * 0.562,
          1.24 - j * 0.077,
          0.375,
          0.215,
          0.011,
          0.012,
        ).rotation.z = i * (0.12 - j * 0.32);
  }
  limb("#71394a", 0, 1.28, 0.562, 0.067, 0.045, 0.038);
  const hat = group(g, 0, 1.825, -0.056);
  hat.rotation.z = -0.095;
  hat.rotation.x = -0.11;
  if (id === 0) {
    fabric(hat, trim, tailoring.piping);
    fabric(hat, coat, tailoring.brim);
    fabric(hat, coat, tailoring.crown);
    disc(hat, ink, 0.196, 0.682, 0.18, 0.91, 48);
    disc(hat, trim, 0.275, 0.643, 0.043, 0.96, 48);
  }
  shape(hat, trim, 0.692, 1.015, 0, 0.083, 0.102, 0.083, "rock");
  shape(hat, trim, 0, 0.219, 0.64, 0.159, 0.174, 0.066, "rock");
  shape(hat, gem, 0, 0.222, 0.69, 0.102, 0.12, 0.055, "rock");
  for (let j = 0; j <= id; j++)
    shape(
      hat,
      trim,
      -0.25 + 0.11 * j,
      0.407 + j * 0.06,
      0.49,
      0.036,
      0.06,
      0.03,
      "rock",
    );
  const headEnd = g.children.length;
  const rod = group(g, -0.62, 0.54, 0.23);
  rod.rotation.z = 0.16;
  // Each school carries a different silhouette. The grip remains the pivot.
  const ornament = (...args) => shape(rod, ...args);
  if (id !== 7 && id !== 4) {
    disc(
      rod,
      id === 8 ? "#8bc3cf" : "#774856",
      0.16,
      0.042,
      id === 5 ? 1.22 : 1.43,
      1,
      10,
    );
    disc(rod, trim, 0.8, 0.072, 0.16, 0.84, 12);
  }
  if (id === 0) {
    ornament(trim, 0, 1.13, 0, 0.23, 0.255, 0.21, "ring", 0.11);
    ornament(gem, 0, 1.1, 0, 0.122, 0.185, 0.12, "rock");
    for (const side of [-1, 1])
      ornament("#9dedee", side * 0.114, 1.47, 0, 0.08, 0.19, 0.052).rotation.z =
        -side * 0.74;
  } else if (id === 1) {
    disc(rod, gold, 0.93, 0.24, 0.26, 0.38, 8).rotation.z = Math.PI;
    for (let j = -1; j <= 1; j++)
      ornament(
        j ? "#ff8554" : "!#ffe19a",
        j * 0.124,
        1.19,
        0,
        0.13,
        j ? 0.39 : 0.64,
        0.13,
        "cone",
      ).rotation.z = -j * 0.31;
  } else if (id === 2) {
    ornament(trim, 0, 1.14, 0, 0.26, 0.26, 0.2, "ring", 0.1);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      ornament(
        "#ffd678",
        Math.sin(a) * 0.29,
        1.14 + Math.cos(a) * 0.29,
        0,
        0.054,
        j % 2 ? 0.096 : 0.173,
        0.058,
        "rock",
      ).rotation.z = -a;
    }
    ornament(gem, 0, 1.14, 0, 0.155, 0.155, 0.155);
  } else if (id === 3) {
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.405,
        r = 0.112 - Math.abs(j) * 0.011;
      ornament(
        j % 2 ? "#604077" : "#ae83bd",
        -0.25 * Math.cos(a),
        1.15 + 0.25 * Math.sin(a),
        0,
        r,
        r,
        r,
        "rock",
      );
    }
    ornament(gem, 0.034, 1.15, 0.035, 0.09, 0.16, 0.09, "rock");
  } else if (id === 4) {
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.37;
      ornament(
        j % 2 ? "#9fdbca" : "#fff2cb",
        Math.sin(a) * 0.45,
        0.06 + Math.cos(a) * 0.45,
        0,
        0.114,
        0.49,
        0.064,
      ).rotation.z = -a;
    }
    ornament(trim, 0, 0.06, 0.04, 0.1, 0.11, 0.08);
  } else if (id === 5) {
    disc(rod, "#9f5b38", 0.53, 0.099, 2.43, 1.28, 9);
    for (const h of [-0.54, 0.41, 0.86, 1.46])
      disc(rod, "#ecbd72", h, 0.143, 0.097, 1, 10);
    for (const side of [-1, 1])
      ornament(
        "#8eb26b",
        side * 0.117,
        1.71,
        0,
        0.082,
        0.22,
        0.054,
      ).rotation.z = -side * 0.68;
    ornament("#fab665", 0, 1.77, 0.01, 0.112, 0.137, 0.105, "rock");
  } else if (id === 6) {
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4;
      ornament(
        j % 2 ? "#ffc1c7" : "#fff1dc",
        Math.sin(a) * 0.18,
        1.11 + Math.cos(a) * 0.18,
        0,
        0.133,
        0.195,
        0.071,
      ).rotation.z = -a;
    }
    ornament(gold, 0, 1.11, 0.062, 0.115, 0.115, 0.08);
    ornament("#8bc57d", -0.15, 0.74, 0, 0.095, 0.24, 0.058).rotation.z = 0.98;
  } else if (id === 7) {
    for (const j of [-1, 0, 1])
      ornament(
        j ? "#bb425f" : "#ffe3bc",
        j * 0.143,
        0.19,
        0.24,
        0.091,
        0.095,
        0.46,
        "rock",
      ).rotation.x = -0.51;
    ornament("#65243e", 0, 0.08, -0.01, 0.27, 0.19, 0.23);
  } else {
    for (const j of [-1, 0, 1])
      ornament(
        j ? "#77bddb" : "#d2ffff",
        j * 0.13,
        1.13,
        0,
        0.097,
        j ? 0.3 : 0.54,
        0.096,
        "rock",
      ).rotation.z = -j * 0.53;
  }
  const decorate = (...a) => shape(hat, ...a);
  const wings = [];
  if (id === 0) {
    for (let j = 0; j < 5; j++) {
      const a = j * 1.256;
      decorate(
        "!#abfaff",
        Math.cos(a) * 0.75,
        0.17,
        Math.sin(a) * 0.75,
        0.072,
        0.15,
        0.07,
        "rock",
      );
    }
    decorate(gold, 0.685, 0.84, 0.01, 0.126, 0.136, 0.08, "ring", 0.23);
  } else {
    hat.clear();
    if (id === 1) {
      disc(hat, "#852834", 0.11, 0.667, 0.23, 0.91, 18);
      for (let j = 0; j < 9; j++) {
        const a = j * 0.698;
        decorate(
          j % 2 ? "#ffbc43" : "#e54d1e",
          0.48 * Math.cos(a),
          0.34,
          0.48 * Math.sin(a),
          0.2,
          0.58,
          0.2,
          "cone",
          0.01,
          6,
        ).rotation.z = -0.32 * Math.cos(a);
      }
      for (const k of [-1, 1])
        decorate(
          gold,
          k * 0.55,
          0.39,
          0,
          0.14,
          0.72,
          0.16,
          "cone",
          0.02,
          9,
        ).rotation.z = -k * 0.61;
      decorate("#fff297", 0, 0.4, 0, 0.35, 0.47, 0.35, "rock");
    } else if (id === 2) {
      ring(hat, "!#ffdd64", 0.51, 0.64, 0.045);
      ring(hat, "!#fff6be", 0.53, 0.5, 0.018);
      for (const k of [-1, 1]) {
        const wing = group(g, k * 0.38, 0.81, -0.29);
        wings.push(wing);
        for (let j = 0; j < 5; j++)
          shape(
            wing,
            j % 2 ? "#fffef1" : "#ffd794",
            k * (0.27 + j * 0.09),
            0.12 + j * 0.115,
            0,
            0.15,
            0.39,
            0.105,
          ).rotation.z = -k * 1.02;
      }
    } else if (id === 3) {
      decorate("#33244e", 0, 0.015, -0.22, 0.72, 0.54, 0.6);
      for (const side of [-1, 1]) {
        const horn = decorate("#442355", side * 0.42, 0.095, -0.05, side, 1, 1);
        horn.geometry = tailoring.horn;
        for (const [x, y, r, a] of [
          [0.285, 0.28, 0.168, 0.52],
          [0.335, 0.42, 0.132, 0.14],
          [0.32, 0.56, 0.096, -0.32],
        ]) {
          const band = decorate(
            y === 0.42 ? trim : "#9359bc",
            side * (0.42 + x),
            0.095 + y,
            -0.05,
            r,
            r,
            r,
            "ring",
            0.095,
          );
          band.rotation.order = "ZXY";
          band.rotation.x = Math.PI / 2;
          band.rotation.z = -side * a;
        }
      }
      decorate("!#ed95ff", 0, 0.21, 0.35, 0.102, 0.19, 0.1, "rock");
    } else if (id === 4) {
      for (const side of [-1, 1])
        for (let j = 0; j < 5; j++) {
          const feather = decorate(
            j % 2 ? "#bafbef" : "#f6f7ce",
            side * (0.47 + j * 0.06),
            0.22 + j * 0.095,
            0,
            0.095,
            0.42 - j * 0.023,
            0.087,
            "rock",
          );
          feather.rotation.z = -side * (1.12 - j * 0.17);
        }
      ring(hat, "!#adffe8", 0.14, 0.69, 0.035);
    } else if (id === 5) {
      disc(hat, "#7c4334", 0.12, 0.71, 0.32, 0.85, 9);
      disc(hat, "#e9a052", 0.3, 0.61, 0.08, 1, 9);
      for (let k = -2; k <= 2; k++)
        decorate(
          k % 2 ? "#9b6858" : "#ffb945",
          k * 0.24,
          0.44,
          0,
          0.16,
          0.5 - Math.abs(k) * 0.1,
          0.15,
          "rock",
        );
    } else if (id === 7) {
      disc(hat, "#421d42", 0.12, 0.64, 0.27, 0.91, 24);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          const tip = decorate(
            j === 3 ? trim : "#701b42",
            side * (0.36 + 0.06 * j),
            0.27 + j * 0.12,
            -0.06,
            0.16 - j * 0.027,
            0.22,
            0.13,
            "rock",
          );
          tip.rotation.z = side * (j - 1) * 0.23;
        }
        decorate(
          "#e53a57",
          side * 0.21,
          0.32,
          0.36,
          0.18,
          0.27,
          0.12,
          "rock",
        ).rotation.z = side * 0.42;
      }
      decorate(gem, 0, 0.32, 0.49, 0.14, 0.24, 0.14, "rock");
    } else if (id === 8) {
      disc(hat, coat, 0.1, 0.68, 0.2, 0.9, 16);
      ring(hat, trim, 0.14, 0.66, 0.046);
      for (let j = 0; j < 9; j++) {
        const a = (j * 2 * Math.PI) / 9;
        const tip = decorate(
          j % 2 ? "#99edff" : "#dffdff",
          0.48 * Math.sin(a),
          0.28,
          0.48 * Math.cos(a),
          0.144,
          0.48 + 0.23 * Math.cos(a * 3),
          0.13,
          "cone",
          0.01,
          5,
        );
        tip.rotation.z = -0.5 * Math.sin(a);
        tip.rotation.x = 0.5 * Math.cos(a);
      }
    } else {
      for (let j = 0; j < 11; j++) {
        const a = j * 0.571;
        const o = decorate(
          j % 2 ? "#449665" : "#8dc147",
          0.48 * Math.sin(a),
          0.19,
          0.43 * Math.cos(a),
          0.18,
          0.39,
          0.13,
        );
        o.rotation.z = -Math.sin(a);
        o.rotation.x = Math.cos(a);
      }
      for (let j = 0; j < 7; j++)
        decorate(
          "#ffa0a5",
          0.21 * Math.cos(j * 0.898),
          0.44 + 0.2 * Math.sin(j * 0.898),
          0.4,
          0.128,
          0.13,
          0.09,
        );
      decorate("#ffce4d", 0, 0.44, 0.51, 0.14, 0.14, 0.08);
    }
    decorate(trim, 0, 0.045, 0.55, 0.48, 0.065, 0.066);
    decorate(gem, 0, 0.05, 0.612, 0.097, 0.134, 0.074, "rock");
  }
  // Embroidered hem and individual scallops around the collar.
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    limb(
      trim,
      0.551 * Math.sin(a),
      0.29,
      0.551 * Math.cos(a),
      0.028,
      k % 2 ? 0.039 : 0.064,
      0.029,
      "rock",
    );
    if (k % 16 !== 0)
      limb(
        k % 3 ? coat : trim,
        0.502 * Math.sin(a),
        0.933,
        0.431 * Math.cos(a),
        0.105,
        0.092,
        0.093,
      );
  }
  if (id === 10) {
    rod.clear();
    hat.clear();
    disc(hat, coat, 0.06, 0.68, 0.22, 0.85, 24);
    ring(hat, trim, 0.04, 0.675, 0.028);
    decorate("#379985", 0.11, 0.19, -0.08, 0.62, 0.25, 0.53);
    for (let j = 0; j < 5; j++)
      decorate(
        j % 2 ? "#ffabb1" : "#fff1cc",
        0.49 + j * 0.069,
        0.22 + j * 0.105,
        0.2,
        0.089,
        0.17,
        0.045,
      ).rotation.z = -0.61;
    disc(rod, "#8b4b2e", 0, 0.069, 1.78, 1, 14);
    for (const y of [-0.84, -0.72, -0.38, 0.21, 0.79, 0.86])
      disc(rod, trim, y, 0.082, 0.054);
    for (let j = 0; j < 6; j++)
      ornament("#362136", 0, -0.28 + j * 0.15, 0.063, 0.032, 0.041, 0.021);
    for (const y of [-0.26, 0.28]) ornament(fur, 0, y, -0.07, 0.12, 0.13, 0.14);
  }
  if (id === 11) {
    hat.clear();
    disc(hat, coat, 0.13, 0.65, 0.3, 0.7);
    ring(hat, trim, 0.04, 0.64, 0.042);
    for (const k of [-1, 1])
      for (let j = 0; j < 3; j++)
        decorate(
          j % 2 ? trim : "#fff2ad",
          k * (0.4 + 0.11 * j),
          0.26 + 0.08 * j,
          0,
          0.085,
          0.37 - 0.05 * j,
          0.1,
          "rock",
        ).rotation.z = -k * (0.4 + j * 0.27);
    rod.clear();
    disc(rod, "#432760", 0.26, 0.06, 1.65);
    for (const k of [-1, 1])
      ornament(
        "!#ffe277",
        k * 0.063,
        1.11 + k * 0.23,
        0,
        0.126,
        0.37,
        0.105,
        "rock",
      ).rotation.z = -0.54;
    ornament("!#fffadd", 0, 1.1, 0, 0.23, 0.083, 0.09, "rock");
  }
  if (id === 9) {
    // Open visor, swept plume, scalloped pauldrons and a two-handed greatsword.
    hat.clear();
    rod.clear();
    const silver = "#bfd9ea",
      steel = "#6584ab",
      blue = "#243755";
    shape(hat, steel, 0, 0.06, 0, 0.69, 0.43, 0.61);
    disc(hat, silver, 0.04, 0.694, 0.135, 0.94, 24);
    ring(hat, trim, -0.032, 0.68, 0.028);
    shape(hat, trim, 0, 0.28, 0.03, 0.07, 0.23, 0.56);
    for (let i = 0; i < 11; i++) {
      const f = i / 10;
      shape(
        hat,
        i % 3 ? "#c13b55" : "#fc8565",
        0,
        0.51 + 0.22 * Math.sin(f * 3.7),
        -0.85 * f,
        0.11,
        0.19 - 0.08 * f,
        0.2,
      ).rotation.x = -0.7 + f * 1.9;
    }
    for (const side of [-1, 1]) {
      shape(hat, steel, side * 0.57, -0.21, 0.13, 0.115, 0.3, 0.35);
      shape(hat, trim, side * 0.565, -0.12, 0.46, 0.06, 0.065, 0.04);
      limb(steel, side * 0.52, 0.94, 0, 0.31, 0.23, 0.4);
      limb(silver, side * 0.52, 1, 0, 0.3, 0.21, 0.4);
    }
    for (let j = 0; j < 3; j++)
      disc(
        g,
        j % 2 ? steel : silver,
        0.5 + j * 0.18,
        0.535 - j * 0.03,
        0.23,
        0.9,
        14,
      );
    rod.position.set(-0.4, 0.76, 0.72);
    disc(rod, blue, 0, 0.075, 0.93);
    for (const side of [-1, 1]) {
      ornament(steel, 0, side * 0.155, 0, 0.145, 0.135, 0.15);
      ornament(silver, 0, side * 0.155, 0.055, 0.14, 0.1, 0.13);
      ornament(
        trim,
        side * 0.29,
        0.34,
        0,
        0.35,
        0.072,
        0.1,
        "rock",
      ).rotation.z = side * 0.22;
    }
    ornament(trim, 0, -0.47, 0, 0.14, 0.14, 0.14, "rock");
    ornament(gem, 0, 0.34, 0.11, 0.14, 0.14, 0.1, "rock");
    const blade = group(rod, 0, 0.31, 0);
    shape(blade, silver, 0, 0.57, 0, 0.175, 1.18, 0.065, "cone", 0.78, 4);
    shape(blade, "!#dcfbff", 0, 1.33, 0, 0.14, 0.36, 0.055, "cone", 0.001, 4);
    shape(blade, "!#f6ffff", 0, 0.68, 0.055, 0.025, 0.63, 0.019);
    blade.scale.set(1.65, 1.72, 1.5);
    for (const side of [-1, 1])
      shape(
        blade,
        "!#e6fcff",
        side * 0.136,
        0.56,
        0.022,
        0.015,
        0.57,
        0.018,
      ).rotation.z = side * 0.04;
    const shimmer = shape(
      blade,
      "!#fff7b2",
      0,
      0.64,
      0.02,
      0.182,
      1.24,
      0.088,
      "cone",
      0.8,
      4,
    );
    shimmer.visible = false;
    g.userData.shimmer = shimmer;
    g.userData.knight = (c, time) => {
      const edge = bladePose(c, time),
        flash = c.aerial && time - c.airCutAt < 4;
      shimmer.visible = flash;
      rod.position.set(-0.4, 0.69, 0.72);
      rod.rotation.z = 0.48;
      blade.scale.set(1.65, 1.72, 1.5);
      hat.rotation.y = 0;
      rod.rotation.order = "YXZ";
      rod.rotation.y = 0;
      if (c.aerial && c.grabbing != null) {
        const age = time - c.grabStart;
        let i = skyCuts.findIndex((frame) => age <= frame + 4);
        if (i < 0) i = 4;
        const f = Math.min(1, Math.max(0, (age - skyCuts[i] + 4) / 8));
        const swing = (i % 2 ? -1 : 1) * Math.cos(Math.PI * f);
        const tilt = [0.62, -0.56, 0.14, -0.74, 0.89][i] * swing;
        g.rotation.set(
          0.09 * Math.sin(Math.PI * f),
          c.angle + swing * 0.6,
          swing * 0.15,
        );
        rod.position.set(0, 0.97, 0.58);
        rod.rotation.set(1.46 - tilt, swing * 0.52, 0);
        blade.scale.set(
          i === 4 ? 2.5 : 1.92,
          1.92 + 0.55 * Math.sin(Math.PI * f),
          1.7,
        );
        return;
      }
      if (edge?.spin) {
        g.rotation.set(0, edge.angle, 0);
        rod.position.set(0, 0.92, 0.55);
        rod.rotation.set(Math.PI / 2 - 0.11 * Math.sin(edge.angle * 2), 0, 0);
        blade.scale.set(2.6, (edge.reach / g.scale.x - 0.86) / 1.51, 1.65);
        g.position.y += 0.055 * Math.sin(edge.angle * 2);
        return;
      }
      if (c.windup && c.action === "prepare") {
        const ready = Math.min(
          1,
          (c.prepare - c.windup + time - c.tick) / c.prepare,
        );
        const coil = ready * ready * (3 - 2 * ready);
        rod.rotation.set(0.13 + 1.62 * coil, -0.24 * coil, 0.48 * (1 - coil));
        rod.position.x = -0.4 * (1 - coil);
        rod.position.y += 0.23 * coil;
        blade.scale.y -= 0.38 * coil;
        head.rotation.y -= coil * 0.21;
        return;
      }
      const age = time - c.cutAt;
      if (!(age >= 0 && age < 12) || c.action !== "sword") return;
      const pose = edge || bladePose(c, c.cutAt + 8);
      if (!pose) return;
      const k = Math.min(1, (12 - age) / 4);
      const drive = Math.sin(Math.PI * Math.min(1, age / 8));
      const side = c.cutIndex === 1 ? -1 : c.cutIndex === 2 ? 1 : 0;
      const turn = c.cutAngle - g.rotation.y;
      g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
      g.rotation.x *= 1 - k;
      g.rotation.z = side * 0.085 * drive;
      g.position.y += 0.1 * drive;
      const wrist = 0.45 + 0.67 * drive;
      const dy = (cutHeight(c.cutIndex, age) - g.position.y) / g.scale.y - 0.93;
      const dz = pose.reach / g.scale.x - wrist;
      rod.position.set(
        -0.4 * (1 - k) + side * 0.18 * k * (1 - drive),
        0.69 + 0.24 * k,
        0.72 + (wrist - 0.72) * k,
      );
      rod.rotation.set(
        0.08 + (Math.atan2(dz, dy) - 0.08) * k,
        0,
        0.48 * (1 - k),
      );
      blade.scale.set(
        1.65 + (side ? 0.26 : 0.62) * k,
        1.72 + ((Math.hypot(dy, dz) - 0.31) / 1.51 - 1.72) * k,
        1.5 + 0.2 * k,
      );
    };
  }
  if (id >= 12) {
    hat.clear();
    rod.clear();
  }
  const arms = [],
    bandTails = [];
  if (id >= 16) {
    for (const side of [-1, 1]) {
      const arm = group(g, side * 0.41, 0.91, 0);
      arms.push(arm);
      shape(arm, id === 19 ? cuff : suit, 0, -0.24, 0, 0.166, 0.309, 0.17);
      shape(arm, cuff, 0, -0.393, 0.018, 0.147, 0.093, 0.156);
      shape(arm, id === 18 ? cream : fur, 0, -0.56, 0.044, 0.144, 0.158, 0.165);
      arm.rotation.z = side * 0.29;
      arm.rotation.x = -0.44;
    }
    g.userData.strike = (c, frame) => {
      const phase = frame - c.castTick;
      const charge = c.kiBeam && c.beamDuration - c.kiBeam < c.beamPrep;
      const f = c.spirit ? Math.min(1, (301 - c.spirit) / 26) : 0;
      for (const [i, arm] of arms.entries()) {
        const side = i ? 1 : -1;
        const throwBeat =
          phase >= 0 && phase < 24
            ? Math.pow(Math.max(0, Math.cos(phase * 0.628 + Math.PI * i)), 2)
            : 0;
        arm.rotation.x = f
          ? -0.44 - f * 2.65
          : c.kiBeam
            ? charge
              ? -1.18
              : -1.61
            : c.ninjaCharge
              ? -1.09
              : c.ninjaDash
                ? -1.65
                : -0.44 - throwBeat * 1.48;
        arm.rotation.z = side * (f ? 0.4 : c.kiBeam ? -0.37 : 0.32);
        arm.position.x = side * (c.kiBeam ? 0.19 : f ? 0.6 : 0.43);
        arm.position.z = c.kiBeam ? (charge ? 0.16 : 0.36) : throwBeat * 0.19;
        arm.position.y = f
          ? 0.98 + f * 0.46
          : c.kiBeam
            ? charge
              ? 0.65
              : 1
            : 0.91;
      }
    };
  }
  // Curved locks share a single mesh across both transformation states.
  function lock(parent, color, x, y, z, w, h, roll) {
    const o = shape(parent, color, x, y, z, w, h, w * 0.89);
    o.geometry = tailoring.tuft;
    o.rotation.set(-0.24, 0, roll);
  }
  if (id >= 18) {
    const royal = id === 18;
    g.userData.crest = [false, true].map((shining) => {
      const crest = group(hat, 0, -0.083, 0.19);
      crest.visible = !shining;
      const base = shining ? "#ffb322" : royal ? "#161831" : "#3a202a";
      const light = shining ? "#fff589" : royal ? "#383e64" : "#774237";
      for (let k = -2; k <= 2; k++) {
        const height =
          (royal ? 0.58 : 0.48) +
          0.085 * Math.cos(k * 2) +
          (shining ? 0.17 : 0);
        const roll = royal ? 0.17 - k * 0.28 : 0.52 - k * 0.47;
        lock(
          crest,
          base,
          k * 0.127,
          0,
          0.15 - 0.03 * Math.abs(k),
          0.177,
          height,
          roll,
        );
        lock(
          crest,
          light,
          k * 0.127,
          0.085,
          0.264 - 0.03 * Math.abs(k),
          0.064,
          height * 0.71,
          roll,
        );
      }
      for (const side of [-1, 1]) {
        lock(crest, base, side * 0.23, 0.08, 0.09, 0.13, 0.36, -side * 1.16);
        lock(
          crest,
          base,
          side * 0.135,
          0.14,
          0.32,
          0.108,
          royal ? 0.24 : side < 0 ? 0.31 : 0.18,
          side * 2.61,
        );
      }
      return crest;
    });
    if (royal) {
      disc(g, cream, 0.795, 0.459, 0.31, 1.08);
      for (const side of [-1, 1]) {
        limb(gold, side * 0.5, 0.885, 0, 0.25, 0.144, 0.277);
        limb(cream, side * 0.5, 0.93, 0, 0.265, 0.142, 0.288);
        limb(gold, side * 0.165, 0.78, 0.446, 0.189, 0.043, 0.038).rotation.z =
          side * 0.4;
      }
      for (let j = 0; j < 3; j++)
        disc(
          g,
          j === 2 ? cream : gold,
          0.48 + j * 0.075,
          0.459 + j * 0.008,
          0.062,
        );
      for (const side of [-1, 1]) {
        limb(gold, 0, 0.76, side * 0.477, 0.108, 0.147, 0.05, "rock");
        limb("#3171c5", 0, 0.76, side * 0.518, 0.072, 0.098, 0.035, "rock");
      }
    } else {
      for (const side of [-1, 1]) {
        limb(cuff, side * 0.144, 0.821, 0.42, 0.079, 0.285, 0.052).rotation.z =
          -side * 0.6;
        limb(
          "#ffa34e",
          side * 0.205,
          0.821,
          0.396,
          0.046,
          0.288,
          0.049,
        ).rotation.z = -side * 0.6;
      }
      disc(g, cuff, 0.55, 0.478, 0.138);
      limb(cuff, -0.136, 0.54, 0.461, 0.124, 0.084, 0.066);
      for (const side of [-1, 1])
        limb(
          cuff,
          -0.135 + side * 0.084,
          0.374,
          0.437,
          0.066,
          0.195,
          0.039,
        ).rotation.z = side * 0.48;
      // Paw school crest on the lapel and back.
      for (const side of [-1, 1]) {
        const badge = group(
          g,
          side === 1 ? 0.25 : 0,
          0.785,
          side === 1 ? 0.39 : -0.466,
        );
        badge.rotation.y = side === 1 ? 0.49 : Math.PI;
        badge.scale.setScalar(side === 1 ? 0.58 : 1);
        shape(badge, cuff, 0, 0, 0, 0.207, 0.207, 0.035);
        shape(badge, cream, 0, 0, 0.019, 0.182, 0.182, 0.029);
        shape(badge, ink, 0, -0.04, 0.05, 0.091, 0.063, 0.018);
        for (let k = -1; k <= 1; k++)
          shape(
            badge,
            ink,
            k * 0.082,
            0.085 - 0.03 * Math.abs(k),
            0.05,
            0.032,
            0.043,
            0.019,
          );
      }
    }
  }
  if (id === 16 || id === 17) {
    const silk = id === 16 ? "#a01f42" : "#144884";
    const night = id === 16;
    for (let k = -1; k <= 1; k++)
      lock(
        hat,
        night ? "#202034" : "#ffb13b",
        k * 0.119,
        0.061,
        0.305,
        0.115,
        0.21 + 0.075 * Math.cos(k * 2),
        0.51 - k * 0.59,
      );
    const pack = group(g, 0, 0.84, -0.494);
    pack.rotation.z = -1.03;
    if (night) {
      disc(g, ink, 1, 0.483, 0.263, 1.2);
      ring(g, silk, 1.113, 0.575, 0.026);
      limb("#625782", 0, 0.783, 0.447, 0.081, 0.325, 0.04).rotation.z = -0.91;
      for (let k = -1; k <= 1; k++)
        ring(g, k === 0 ? "#7961ac" : cuff, 0.526 + k * 0.064, 0.449, 0.042);
      limb(cuff, 0.187, 0.53, 0.441, 0.104, 0.115, 0.083);
      disc(pack, ink, 0, 0.066, 1.76);
      disc(pack, gold, 0.63, 0.146, 0.04);
      for (let k = 0; k < 5; k++)
        disc(pack, silk, 0.685 + k * 0.055, 0.074, 0.027);
    } else {
      disc(g, cuff, 0.931, 0.491, 0.184);
      for (let k = 0; k < 3; k++)
        ring(g, cream, 0.984 + k * 0.047, 0.515, 0.049);
      limb(ink, 0, 0.769, 0.471, 0.037, 0.235, 0.021);
      limb(gold, 0, 0.815, 0.5, 0.038, 0.066, 0.02);
      disc(g, cuff, 0.53, 0.47, 0.105);
      disc(pack, cream, 0, 0.174, 1.25);
      for (const side of [-1, 1]) {
        disc(pack, silk, 0.57 * side, 0.192, 0.113);
        disc(pack, gold, 0.467 * side, 0.179, 0.041);
      }
    }
    // Curved forehead guard with a dark inset, polished lip and a clan engraving.
    hat.rotation.z = -0.026;
    const cloth = id === 16 ? "#352748" : "#153b6a",
      steel = "#cbdfed",
      etched = "#202c46";
    disc(hat, cloth, -0.013, 0.62, 0.226, 0.94);
    disc(hat, silk, -0.114, 0.624, 0.024, 0.99);
    const plate = (color, z, w, h, d) =>
      decorate(color, 0, -0.014, z, w, h, d, "cone", 1, 40);
    plate(etched, 0.566, 0.383, 0.206, 0.093);
    plate(steel, 0.582, 0.363, 0.181, 0.094);
    decorate("#f3ffff", 0, 0.06, 0.641, 0.273, 0.009, 0.035);
    for (const k of [-1, 1]) {
      for (const y of [-0.052, 0.026]) {
        decorate(etched, 0.288 * k, y, 0.642, 0.022, 0.022, 0.02);
        decorate("#ffffff", 0.288 * k, y + 0.004, 0.653, 0.012, 0.012, 0.012);
      }
      if (id === 16) {
        decorate(
          etched,
          k * 0.073,
          -0.006,
          0.682,
          0.022,
          0.089,
          0.013,
        ).rotation.z = -k * 1.01;
        decorate(
          etched,
          k * 0.041,
          -0.05,
          0.682,
          0.016,
          0.056,
          0.011,
        ).rotation.z = k * 0.75;
      } else {
        decorate(etched, 0, -0.014, 0.683, 0.12, 0.019, 0.011).rotation.z =
          k * 0.71;
      }
    }
    decorate(trim, 0, -0.014, 0.701, 0.031, 0.031, 0.012, "rock");
    decorate(cloth, -0.27, 0, -0.51, 0.161, 0.152, 0.142);
    for (const k of [-1, 1]) {
      const tie = group(hat, -0.28, 0.02 * k, -0.56);
      bandTails.push(tie);
      const strip = shape(tie, k === 1 ? cloth : silk, 0, 0, 0, 1, 1, 1);
      strip.geometry = tailoring.sash;
      tie.scale.set(0.83, 0.84, k === 1 ? 1.23 : 0.98);
    }

    disc(rod, "#322941", -0.05, 0.061, 0.54);
    ring(rod, gold, -0.37, 0.093, 0.028);
    disc(rod, trim, 0.19, 0.135, 0.066);
    disc(rod, "#c1e4fa", 0.5, 0.14, 0.59, 0.015, 4);
  }
  if (id === 12) {
    disc(hat, coat, 0.06, 0.59, 0.21, 0.89);
    ring(hat, trim, 0.08, 0.58, 0.039);
    for (const k of [-1, 1]) {
      decorate("#713c34", k * 0.245, 0.1, 0.49, 0.24, 0.206, 0.114);
      decorate(trim, k * 0.245, 0.1, 0.54, 0.218, 0.188, 0.098);
      decorate("#40c4ae", k * 0.245, 0.1, 0.58, 0.164, 0.143, 0.083);
      decorate("#f2fff3", k * 0.245 - 0.049, 0.15, 0.646, 0.047, 0.053, 0.025);
      limb("#714032", k * 0.218, 0.8, -0.46, 0.217, 0.57, 0.24);
      limb("#88e459", k * 0.218, 0.81, -0.49, 0.195, 0.44, 0.23);
      for (const y of [0.51, 1.09])
        limb(trim, k * 0.218, y, -0.51, 0.211, 0.057, 0.231);
    }
    disc(rod, "#422e32", 0, 0.063, 1.24);
    ornament("#94fbd3", 0, 0.53, 0, 0.235, 0.27, 0.235);
    disc(rod, trim, 0.785, 0.127, 0.1);
    const nozzle = (g.userData.cannon = group(g, 0.52, 0.74, -0.29));
    disc(nozzle, "#35464a", 0.54, 0.167, 1.3);
    for (const h of [0.27, 0.7, 1.1, 1.21]) disc(nozzle, trim, h, 0.197, 0.069);
    disc(nozzle, "#97f43b", 1.26, 0.161, 0.05);
    nozzle.rotation.x = -0.38;
  }
  if (id === 13) {
    disc(hat, coat, 0.06, 0.76, 0.13, 0.81);
    ring(hat, trim, 0.05, 0.74, 0.038);
    disc(hat, "#305893", 0.35, 0.48, 0.56, 0.71);
    ring(hat, trim, 0.58, 0.38, 0.022);
    decorate(trim, 0, 0.33, 0.435, 0.268, 0.268, 0.07);
    decorate("#173968", 0, 0.33, 0.47, 0.229, 0.229, 0.059);
    decorate("#ffeeac", 0, 0.405, 0.53, 0.02, 0.1, 0.018);
    decorate("#ffeeac", 0.061, 0.303, 0.532, 0.08, 0.022, 0.02).rotation.z =
      -0.4;
    g.userData.hourglass = rod;
    disc(rod, trim, 0, 0.048, 1.83);
    for (const k of [-1, 1]) {
      disc(rod, trim, 0.82 + k * 0.29, 0.235, 0.05);
      disc(
        rod,
        "#93eeff",
        0.82 + k * 0.14,
        k < 0 ? 0.205 : 0.037,
        0.27,
        k < 0 ? 0.18 : 5.5,
      );
      ornament(trim, k * 0.206, 0.82, 0, 0.026, 0.32, 0.026);
    }
  }
  if (id === 14) {
    for (let j = 0; j < 4; j++) {
      disc(
        hat,
        j === 1 ? "#c44a39" : "#fbe3ad",
        0.04 + j * 0.12,
        0.663 - j * 0.067,
        0.2,
        0.94,
      );
      ring(hat, trim, 0.076 + j * 0.12, 0.662 - j * 0.067, 0.028);
    }
    decorate(trim, 0, 0.25, 0.56, 0.185, 0.24, 0.085, "rock");
    decorate("#127796", 0, 0.25, 0.61, 0.124, 0.164, 0.084, "rock");
    for (let j = 0; j < 3; j++)
      limb("#bf4938", 0, 0.94 + j * 0.05, 0, 0.62, 0.14, 0.54);
    disc(rod, "#9c4d26", 0, 0.058, 1.87);
    for (let j = 0; j <= 16; j++) {
      const f = j * 0.31;
      ornament(
        trim,
        0.238 - 0.238 * Math.cos(f),
        0.92 + 0.238 * Math.sin(f),
        0,
        0.068,
        0.068,
        0.067,
      );
    }
    ornament("#0c96b3", 0.238, 0.92, 0, 0.106, 0.15, 0.11, "rock");
  }
  if (id === 15) {
    // Woven douli, jade binding and a knotted red tassel.
    disc(hat, "#754226", 0.025, 1.01, 0.08, 0.97);
    disc(hat, "#e9ae54", 0.29, 1.01, 0.52, 0.075, 32);
    for (let n = 0; n < 4; n++)
      ring(
        hat,
        n === 0 ? coat : "#f8cc80",
        0.044 + n * 0.12,
        0.996 - n * 0.213,
        n === 0 ? 0.045 : 0.012,
      );
    for (let j = 0; j < 16; j++) {
      const rib = group(hat);
      rib.rotation.y = (j * Math.PI) / 8;
      const reed = shape(rib, "#cc873f", 0, 0.29, 0.54, 0.011, 0.013, 0.537);
      reed.rotation.x = 0.5;
    }
    decorate("#b53526", 0, 0.56, 0, 0.102, 0.078, 0.102);
    decorate("#f8ca71", 0.82, -0.045, 0.43, 0.083, 0.12, 0.083);
    decorate("#c5362a", 0.82, -0.25, 0.43, 0.059, 0.183, 0.059);
    limb("#902628", 0, 0.79, 0, 0.62, 0.116, 0.54);
    for (const side of [-1, 1]) {
      limb("#fae3ac", side * 0.18, 0.99, 0.47, 0.05, 0.27, 0.065).rotation.z =
        -side * 0.57;
      limb("#542f27", side * 0.54, 1.43, 0.275, 0.074, 0.043, 0.145);
    }
    disc(rod, "#632d20", 0, 0.067, 3.36);
    disc(rod, coat, 0, 0.08, 0.7);
    for (const side of [-1, 1]) {
      disc(rod, "#b33824", side * 1.32, 0.081, 0.55);
      for (const y of [0.33, 1.12, 1.47, 1.61])
        disc(rod, trim, side * y, 0.096, 0.068);
      ornament("#88ffd9", 0, side * 1.68, 0, 0.092, 0.1, 0.092);
    }
    g.userData.monk = (c, time) => {
      const airborne = c.staffAir && c.grabbing != null;
      const age = time - c.castTick;
      const f = c.action === "staff" && age >= 0 && age < 11 ? age / 11 : 0;
      const weight = Math.sin(Math.PI * f);
      const turn = (c.chain % 2 ? 1 : -1) * (f - 0.5) * 2.3;
      rod.position.set(-0.56 * (1 - weight), 1.12, 0.48 + weight * 0.94);
      rod.rotation.set(0.18 + weight * 1.35, 0, 0.38 * (1 - weight));
      rod.scale.y = 0.78 + weight * 1.05;
      if (weight) {
        g.rotation.y += turn * weight;
        g.rotation.z += 0.18 * weight * (c.chain % 2 ? 1 : -1);
      }
      if (airborne) {
        const a =
          Math.min(10, Math.max(0, (time - c.grabStart - 11.5) / 9)) *
          Math.PI *
          2;
        rod.position.set(0, 1.15, 0.61);
        rod.rotation.set(1.54, 0, a);
        rod.scale.y = 1.32;
        g.rotation.y = c.angle + 0.24 * Math.sin(a);
        g.rotation.z = 0.15 * Math.cos(a);
      } else if (c.rushing) {
        g.rotation.x = 0.58;
        rod.rotation.z = 1.36;
      }
      if (c.slipAt && time - c.slipAt < 14)
        g.rotation.z += 0.64 * Math.sin(((time - c.slipAt) * Math.PI) / 14);
    };
  }
  if (id === 5) g.userData.staff = rod;
  if (!playing) {
    // Facet glints on the staff and clasps.
    for (const node of [g, hat, rod]) {
      for (const o of [...node.children]) {
        if (
          !o.isMesh ||
          o.geometry.type !== "DodecahedronGeometry" ||
          o.scale.x < 0.06 ||
          o.material !== mats.get("facet:" + gem)
        )
          continue;
        shape(
          node,
          "!#fff6cd",
          o.position.x - 0.19 * o.scale.x,
          o.position.y + 0.29 * o.scale.y,
          o.position.z + 0.92 * o.scale.z,
          0.15 * o.scale.x,
          0.27 * o.scale.y,
          0.012,
        ).rotation.z = -0.48;
      }
    }
  }
  const accentStart = g.children.length;
  for (const side of [-1, 1]) {
    if (suit)
      limb(ink, side * 0.238, 1.58, 0.489, 0.106, 0.022, 0.03).rotation.z =
        side * (id % 2 ? 0.13 : 0.28);
    else
      limb(trim, side * 0.137, 1.673, 0.472, 0.018, 0.084, 0.018).rotation.z =
        side * 0.49;
    if (!bare)
      limb(muzzle, side * 0.48, 1.155, 0.302, 0.108, 0.04, 0.073).rotation.z =
        side * 0.36;
  }
  if (!suit) limb(gem, 0, 1.658, 0.493, 0.042, 0.067, 0.023, "rock");

  g.traverse(paintCoat);
  const eyes = g.children.filter(
    (o) =>
      o.position.y === 1.423 ||
      o.position.y === 1.478 ||
      o.position.y === 1.374,
  );
  for (const eye of eyes) {
    eye.scale.multiplyScalar(bare ? 1.42 : 1.24);
    if (orange) eye.scale.y *= 0.86;
    eye.userData.height = eye.scale.y;
    eye.userData.offset = eye.position.y - 1.423;
  }

  const headParts = g.children
    .slice(headStart, headEnd)
    .concat(g.children.slice(accentStart));
  const head = group(g, 0, 1.4, 0);
  for (const part of headParts) {
    part.position.y -= 1.4;
    head.add(part);
  }
  if (playing)
    batchDetails(
      g,
      new Set([
        g.userData.shimmer,
        g.userData.cannon,
        ...arms,
        ...eyes,
        ...feet,
        ...ears,
        ...wings,
        rod,
        hat,
        tail,
        ...(id === 9 ? g.children.filter((o) => o.isGroup) : []),
      ]),
    );
  const pose = id < 12 ? id : [1, 2, 5, 7, 3, 4, 1, 8][id - 12];
  g.userData.animate = (time, moving, cast, hit) => {
    const cycle = g.userData.stride || 0,
      stride = Math.sin(cycle),
      bound = 0.5 - 0.5 * Math.cos(cycle),
      stepLift = [
        bound,
        Math.abs(stride),
        0,
        bound,
        Math.sqrt(bound),
        Math.abs(stride) ** 2,
        bound ** 2,
        bound,
        0,
        bound,
        Math.abs(stride),
        bound ** 2,
      ][pose],
      run = Number(moving),
      phase = cast ? 1 - cast / 20 : 1,
      lift = Math.sin(Math.PI * phase) ** 2,
      prep = Math.sin(Math.min(phase * 4, 1) * Math.PI);
    if (!playing)
      arms.forEach((arm, i) => {
        arm.rotation.x =
          (i ? [-0.44, -1.36, -0.66, -0.86] : [-1.22, -0.59, -0.66, -1.51])[
            id - 16
          ] +
          0.045 * Math.sin(time * 3 + i);
        arm.rotation.z = (i ? 1 : -1) * (id === 18 ? 0.18 : 0.31);
      });
    bandTails.forEach((tie, k) => {
      tie.rotation.x =
        -0.24 +
        0.19 * k +
        0.12 * Math.sin(time * 4.8 + 1.7 * k) +
        run * 0.33 +
        lift * 0.19;
      tie.rotation.y =
        0.68 + k * 0.46 + 0.16 * Math.sin(time * 3.6 + k) - run * 0.46;
      tie.rotation.z = 0.16 * Math.sin(time * 5.8 + k);
    });
    streamers.forEach((tie, k) => {
      tie.rotation.x =
        0.07 * Math.sin(time * 3.8 + k + id) +
        run * (0.54 + 0.1 * stride) +
        0.31 * lift;
      tie.rotation.y =
        (k ? 1 : -1) * (0.08 * Math.sin(time * 2.9 + k) - 0.21 + 0.32 * run);
    });
    ears.forEach((o) => {
      const side = Math.sign(o.position.x),
        twitch = Math.max(0, Math.sin(time * 1.55 + side * 2 + id)) ** 26;
      o.rotation.z =
        -side *
        ((bare ? 0.59 : coon ? 0.39 : 0.34) +
          0.21 * twitch +
          0.16 * prep -
          0.09 * lift);
    });
    rod.rotation.z = 0.16 + 0.71 * prep - 0.48 * lift;
    hat.rotation.x = bandTails.length
      ? -0.04 + 0.04 * lift
      : -0.11 + 0.24 * lift - 0.17 * prep;
    const blink = Math.pow(
      Math.max(0, Math.cos(time * 1.43 + id + 0.38 * Math.sin(time * 0.79))),
      230,
    );
    head.rotation.z = 0.045 * Math.sin(time * 1.39 + id) + run * stride * 0.035;
    head.rotation.x =
      (playing ? -0.14 : -0.04) +
      0.035 * Math.sin(time * 2.4 + kind) +
      prep * 0.09 -
      lift * 0.065;
    head.rotation.y = 0.105 * Math.sin(time * 1.09 + kind) * (1 - run);
    eyes.forEach((o) => {
      const open = 1 - 0.95 * blink;
      o.scale.y = o.userData.height * open;
      o.position.y = 0.023 + o.userData.offset * open;
    });
    tail.rotation.x =
      (bare ? 0.34 : 0.23) * Math.sin(time * (coon ? 2.1 : 3) + id) -
      0.16 * run;
    tail.rotation.z =
      0.084 * Math.sin(time * 2.6 + id) + 0.1 * lift - 0.1 * stride * run;
    feet.forEach((o, j) => {
      const side = j < 2 ? 1 : -1;
      const gait =
        run *
        (id === 7
          ? Math.sin(cycle + (j % 2) * 2.45 + side * 0.29)
          : id === 6
            ? Math.sin(cycle + side * 0.36)
            : stride * side);
      o.rotation.x = run * (id === 2 ? 0.48 : id === 8 ? 0.09 : 0.24 * gait);
      o.position.z = (j % 2 ? 0.24 : 0.12) + gait * reach;
      o.position.y = 0.13 + Math.max(0, gait) * 0.16;
    });
    wings.forEach(
      (o, j) =>
        (o.rotation.z =
          (j ? 1 : -1) * (0.15 * Math.sin(time * 5) + lift * 0.5)),
    );
    hat.rotation.z = -0.06 + 0.052 * Math.sin(time * 2) + run * stride * 0.11;
    const beat = Math.sin(phase * Math.PI * 2) * lift;
    rod.rotation.x =
      0.13 * Math.sin(time * 3.4) +
      lift *
        [0.73, 1.24, 0.24, 0.85, 0.34, 1.61, 0.59, 0.18, 0.94, 1, 0.59, 1.24][
          pose
        ];
    rod.rotation.z +=
      beat *
      [0.48, 0.14, 0.24, -0.41, 0.92, 0.23, 0.55, -0.8, 0.12, 0.5, 0.55, 0.14][
        pose
      ];
    head.rotation.z +=
      beat *
      [0.07, 0.13, 0.04, -0.1, 0.12, 0.05, 0.15, 0.19, -0.04, 0.03, 0.15, 0.13][
        pose
      ];
    tail.rotation.z += beat * 0.21;
    rod.position.y = 0.54 + lift * 0.31;
    g.rotation.x = run * lean - lift * 0.24 + hit * 0.13;
    g.rotation.z =
      run *
        stride *
        [
          0.12, 0.06, 0.055, 0.11, 0.2, 0.055, 0.14, 0.08, 0.22, 0.075, 0.14,
          0.06,
        ][pose] +
      0.024 * Math.sin(time * 2);
    if (id === 2 || id === 4)
      tail.rotation.z += run * 0.29 * Math.sin(time * 4);
    if (id === 10) {
      rod.position.set(
        -0.33,
        1.18 + 0.045 * Math.sin(time * 6) + lift * 0.065,
        0.68,
      );
      rod.rotation.set(0.09, 0, 1.39 + 0.08 * Math.sin(time * 5) + beat * 0.14);
      head.rotation.z += 0.05 * Math.sin(time * 6);
    }
    if (id === 15) {
      rod.position.set(-0.6, 1.22, 0.39);
      rod.rotation.set(0.18, 0, 0.38);
      rod.scale.y = 0.79;
    }
    if (id === 5) rod.rotation.x += run * 0.23 * (1 - stepLift);
    if (id === 8) rod.rotation.z += run * 0.52 * stride;
    if (id === 7) g.rotation.x += run * 0.15 * Math.cos(cycle);
    g.scale.y =
      g.scale.x *
      (1 +
        0.022 * Math.sin(time * 3) +
        0.062 * run * Math.abs(stride) +
        lift * 0.14 -
        prep * 0.16 -
        hit * 0.13);
    g.position.y =
      0.042 +
      0.036 * Math.sin(time * 3) +
      run * (id === 2 ? 0.31 + 0.08 * Math.sin(time * 5) : bounce * stepLift) +
      lift *
        [
          0.12, 0.16, 0.24, 0.08, 0.28, 0.035, 0.17, 0.09, 0.055, 0.15, 0.17,
          0.16,
        ][pose] +
      hit * 0.22;
  };
}
let seed = 155;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const menu = group(scene),
  stage = group(scene),
  forest = group(stage),
  town = group(stage),
  hero = group(menu);
shade(menu, 1.5);
ring(menu, "!#ffea91", 0.035, 1.72, 0.019);
ring(menu, "!#fffac5", 0.035, 1.81, 0.009);
const ground = new T.TextureLoader().load("/santuarios.webp");
ground.colorSpace = T.SRGBColorSpace;
ground.anisotropy = 4;
const field = new T.Mesh(
  new T.PlaneGeometry(88, 88),
  new T.MeshBasicMaterial({ map: ground }),
);
// Repaint foliage using its original luminance, preserving the illustrated shadows.
const foliage = { value: new T.Vector3() };
const breeze = { value: 0 };
const canopyMap = woodland();
function landscape(shader) {
  shader.uniforms.canopyMap = { value: canopyMap };
  seasonal(shader);
  shader.uniforms.breeze = breeze;
  shader.fragmentShader =
    "uniform sampler2D canopyMap; uniform float breeze;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
 #include <color_fragment>
 vec2 garden=vMapUv*88.;
 float drift=breeze*.26;
 float canopy=sin(garden.x*.43+drift+sin(garden.y*.54))+sin(garden.y*.73+drift*.7+sin(garden.x*.81));
 float fleck=sin(garden.x*3.8+sin(garden.y*6.+drift))+sin(garden.y*4.2+sin(garden.x*5.-drift));
 float cloud=smoothstep(.3,1.41,canopy+fleck*.15);
 float rays=smoothstep(1.45,1.95,canopy+fleck*.54);
 vec3 groundPaint=diffuseColor.rgb;
 float value=dot(groundPaint,vec3(.25,.65,.10));
 vec3 mark=texture2D(canopyMap,vMapUv).rgb;
 float glints=texture2D(canopyMap,vMapUv+vec2(.00072*sin(drift*3.+garden.y),.0006*cos(drift*2.+garden.x))).g;
 float green=smoothstep(.015,.18,groundPaint.g-groundPaint.b);
 float light=smoothstep(.12,.84,cloud*.83+mark.g*.42+glints*.28+.09*fleck);
 groundPaint=max(vec3(.006),groundPaint*1.14-.066);
 groundPaint=mix(groundPaint,groundPaint*vec3(.89,.92,1.08),green*.83);
 vec3 shadeInk=groundPaint*vec3(.32,.61,.85)+vec3(.009,.024,.046);
 vec3 sunInk=groundPaint*vec3(1.23,1.04,.77)+vec3(.076,.049,.005);
 vec3 gardenColor=mix(shadeInk,sunInk,.2+.76*light);
 gardenColor+=vec3(.23,.19,.059)*(glints*.78+rays*.32)*light;
 gardenColor=mix(gardenColor,gardenColor*vec3(.29,.49,.67)+vec3(.005,.015,.039),mark.r);
 gardenColor*=1.-mark.b*.45;
 float luminance=dot(gardenColor,vec3(.27,.6,.13));
 diffuseColor.rgb=mix(gardenColor,vec3(luminance)*vec3(1.,.94,.98),.22)+vec3(.004,.007,.017);
 `,
    );
}
function seasonal(shader) {
  shader.uniforms.foliage = foliage;
  shader.fragmentShader =
    "uniform vec3 foliage;\n" +
    shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
 #include <map_fragment>
 float lightness=dot(diffuseColor.rgb,vec3(.27,.61,.12));
 #ifdef CHERRY
 // Keep the value structure of the painted canopy, including its dark branches.
 float buds=smoothstep(.027,.185,lightness)*smoothstep(.616,.77,vMapUv.y);
 vec3 rose=mix(vec3(.26,.11,.20),vec3(1.19,.72,.68),smoothstep(.045,.68,lightness));
 rose+=vec3(.18,.23,.16)*smoothstep(.60,.94,lightness);
 diffuseColor.rgb=mix(diffuseColor.rgb,rose,buds*(.74+.24*foliage.z));
 #endif
 #ifndef GROUND
 diffuseColor.rgb=max(vec3(.004),diffuseColor.rgb*1.14-.023);
 #endif
 float leaf=smoothstep(-.06,.2,diffuseColor.g-diffuseColor.b);
 vec3 ochre=vec3(1.66,.69,.22)*lightness;
 diffuseColor.rgb=mix(diffuseColor.rgb,ochre,leaf*foliage.x*.78);
 vec3 snow=vec3(.72,.87,1.)*(lightness*.92+.39);
 diffuseColor.rgb=mix(diffuseColor.rgb,snow,foliage.y*(.41+.55*smoothstep(.025,.36,lightness)));
 `,
    );
}
field.material.defines = { GROUND: 1 };
field.material.onBeforeCompile = landscape;
field.rotation.x = -Math.PI / 2;
forest.add(field);
ring(forest, "!#fff3ad", 0.014, radius, 0.036);
const grove = [];
function shade(parent, r) {
  const o = new T.Mesh(
    new T.CircleGeometry(r, 24),
    new T.MeshBasicMaterial({
      color: 0x382a4c,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  o.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 spot;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n spot=uv-.5;",
      );
    shader.fragmentShader =
      "varying vec2 spot;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        "diffuseColor.a*=1.-smoothstep(.2,.5,length(spot));\n#include <opaque_fragment>",
      );
  };
  o.rotation.x = -Math.PI / 2;
  o.position.y = 0.021;
  parent.add(o);
}
const atlas = new T.TextureLoader().load("/arvores.webp");
atlas.colorSpace = T.SRGBColorSpace;
// UVs isolate each painted crown and its roots, with gutters between the rows.
const crowns = [
  [0.001, 0.502, 0.558, 0.999],
  [0.503, 0.999, 0.558, 0.999],
  [0.001, 0.466, 0.001, 0.55],
  [0.475, 0.998, 0.001, 0.548],
].map(([u, v, y, z]) => {
  const g = new T.PlaneGeometry(1, 1);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, u + (v - u) * uv.getX(i), y + (z - y) * uv.getY(i));
  return g;
});
function tree(x, z, h, orange, sceneGroup = forest) {
  const base = group(sceneGroup, x, 0, z);
  shade(base, h * 0.29);
  const variety = orange ? 1 : [0, 2, 3][grove.length % 3];
  const g = new T.Mesh(
    crowns[variety],
    new T.MeshBasicMaterial({
      map: atlas,
      transparent: true,
      depthWrite: false,
    }),
  );
  g.rotation.x = -Math.atan2(19.35, 15);
  g.scale.set(h * 1.33, h * 1.33, 1);
  const offset = h * 0.53;
  g.position.set(variety === 1 ? h * 0.12 : 0, offset * 0.614, -offset * 0.79);
  if (orange) g.material.defines = { CHERRY: 1 };
  g.material.onBeforeCompile = seasonal;
  base.add(g);
  grove.push(g);
}
for (let i = 0; i < 40; i++) {
  const a = (i * Math.PI) / 20,
    d = 38 + rand() * 2;
  tree(Math.sin(a) * d, Math.cos(a) * d, 3 + rand() * 4, i % 4 === 1);
}
for (const { x, y: z, size } of trunks) {
  tree(x, z + 0.32, 5.68, z * x >= 0);
}
const thicket = understory();
thicket.material.onBeforeCompile = seasonal;
thicket.renderOrder = 1;
forest.add(thicket);
const blades = new T.InstancedMesh(
  new T.OctahedronGeometry(),
  new T.MeshBasicMaterial(),
  3600,
);
const dummy = new T.Object3D();
for (let i = 0; i < 600; i++) {
  const a = rand() * 6.28,
    r = 4 + rand() * 32,
    x = r * Math.cos(a),
    z = r * Math.sin(a);
  for (let j = 0; j < 6; j++) {
    dummy.position.set(x + rand() * 0.58, 0.1, z + rand() * 0.42);
    dummy.rotation.z = rand() * 1.4 - 0.7;
    dummy.scale.set(0.048, 0.09 + rand() * 0.19, 0.044);
    dummy.updateMatrix();
    blades.setMatrixAt(i * 6 + j, dummy.matrix);
    blades.setColorAt(
      i * 6 + j,
      new T.Color(
        j === 0
          ? i % 2
            ? "#fffac2"
            : "#ffab33"
          : j % 2
            ? "#91b746"
            : "#779c43",
      ),
    );
  }
}
forest.add(blades);
// Hand-shaped clusters rendered in one draw, with stems anchored in world space.
const bloomMaterial = new T.MeshBasicMaterial();
bloomMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.breeze = breeze;
  shader.vertexShader =
    "uniform float breeze;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `
 vec4 p=instanceMatrix*vec4(transformed,1.);
 p.x+=p.y*.24*sin(breeze*1.9+p.x*1.1+p.z*.41);
 vec4 mvPosition=modelViewMatrix*p;
 gl_Position=projectionMatrix*mvPosition;
 `,
    );
};
const meadow = new T.InstancedMesh(
  new T.OctahedronGeometry(1),
  bloomMaterial,
  128 * 5 * 7,
);
let flowerIndex = 0;
for (let j = 0; j < 128; j++) {
  const a = rand() * Math.PI * 2,
    d = 2 + 32 * rand(),
    x = d * Math.cos(a),
    z = d * Math.sin(a);
  const hue = ["#fff3cb", "#fff9ed", "#ffd3c0", "#ffb9a6", "#c8bafb"][j % 5];
  for (let i = 0; i < 5; i++) {
    const h = 0.18 + 0.31 * rand(),
      px = x + rand() * 1.45,
      pz = z + rand() * 0.96;
    for (let m = 0; m < 7; m++) {
      const k = m * Math.PI * 0.4 + i * 3.4;
      dummy.position.set(
        px + (m < 5 ? (0.075 + 0.018 * Math.sin(i * 7 + j)) * Math.sin(k) : 0),
        m === 6 ? h * 0.5 : h + (m === 5 ? 0.024 : 0),
        pz + (m < 5 ? (0.075 + 0.018 * Math.sin(i * 7 + j)) * Math.cos(k) : 0),
      );
      dummy.rotation.set(0.23 * Math.sin(i + j), k, 0);
      if (m === 6) dummy.scale.set(0.018, h * 0.52, 0.016);
      else
        dummy.scale
          .set(0.066, 0.038, m === 5 ? 0.066 : 0.106)
          .multiplyScalar(0.83 + 0.21 * Math.sin(i * 7 + j));
      dummy.updateMatrix();
      meadow.setMatrixAt(flowerIndex, dummy.matrix);
      meadow.setColorAt(
        flowerIndex++,
        new T.Color(m === 6 ? "#50763a" : m === 5 ? "#ffb83c" : hue),
      );
    }
  }
}
forest.add(meadow);
const fireflies = group(forest);
for (let j = 0; j < 100; j++)
  shape(
    fireflies,
    "!#fff5a4",
    rand() * 72 - 36,
    rand() * 3,
    rand() * 72 - 36,
    0.036,
    0.069,
    0.036,
    "rock",
  );
let anchorX, anchorY, watched;
let follow = 0,
  inTown = false,
  paintTown;
function setCity(active) {
  inTown = active;
  forest.visible = !active;
  town.visible = active;
  if (!active || paintTown) return;
  paintTown = buildPlaza(town, breeze);
}
export function track(s, sub = 0) {
  const c =
    s.mvp != null
      ? s.cats[s.mvp]
      : s.cats[follow].hp
        ? s.cats[follow]
        : s.cats.find((t) => t.hp) || s.cats[follow];
  // Follow the apex only for the two participants, easing back before impact.
  const bento = c.captive != null ? s.cats[c.captive] : c;
  const phase =
    bento.skin === 5 && bento.grabbing != null && !bento.tethered
      ? T.MathUtils.clamp(
          (s.t + sub - bento.grabStart - 6) / (grabFrames - 6),
          0,
          1,
        )
      : 0;
  const pan = Math.sin(Math.PI * phase) ** 2 * 3.6;
  const mobile = document.documentElement.classList.contains("touch");
  let x = c.x,
    y = c.y;
  if (mobile) {
    if (watched !== s.cats.indexOf(c)) anchorX = anchorY = undefined;
    watched = s.cats.indexOf(c);
    x = anchorX = cameraAnchor(anchorX, x, camera.right * 0.36);
    y = anchorY = cameraAnchor(anchorY, y, scale * 1.274 * 0.28);
  }
  const factor = mobile ? 1 : inTown ? 0.97 : 0.94;
  const clamp = (x, k) => Math.max(-k, Math.min(x, k));
  camera.position.x = clamp(
    x * factor,
    inTown ? Infinity : Math.max(0, 43.95 - camera.right),
  );
  camera.position.z =
    15 +
    clamp(
      y * factor - pan,
      inTown ? Infinity : Math.max(0, 43.45 - scale * 1.274),
    );
  camera.updateMatrixWorld();
}
const actors = group(stage),
  balls = group(stage),
  dust = group(menu);
for (let i = 0; i < 75; i++)
  shape(
    dust,
    "!#ffeda2",
    rand() * 18 - 9,
    rand() * 6,
    rand() * 4 - 2,
    0.023,
    0.061,
    0.021,
    "rock",
  ).rotation.z = 0.59;
let playing = false,
  aspect,
  scale;
// Reduce only the 3D buffer after sustained slow frames. Avoid changing
// camera/aim or the separate text and effects layers between quality steps.
let fidelity = 1,
  slowTime = 0,
  fastTime = 0,
  nativeSample = 1;
function adaptBuffer(dt) {
  if (!playing || dt <= 0 || dt > 0.2 || document.hidden) return;
  slowTime = Math.max(0, slowTime + (dt > 0.022 ? dt : -2 * dt));
  fastTime = dt < 0.0185 ? fastTime + dt : Math.max(0, fastTime - dt * 5);
  const next =
    slowTime > 1.5
      ? Math.max(0.7, fidelity - 0.15)
      : fastTime > 7
        ? Math.min(1, fidelity + 0.15)
        : fidelity;
  if (next === fidelity) return;
  fidelity = next;
  slowTime = fastTime = 0;
  renderer.setPixelRatio(Math.max(0.85, nativeSample * fidelity));
}
function resize() {
  anchorX = anchorY = undefined;
  aspect = innerWidth / innerHeight;
  const handheld = matchMedia("(pointer:coarse)").matches;
  const budget = handheld ? 1250000 : playing ? 3000000 : 4300000;
  const sample = Math.min(
    2,
    Math.max(devicePixelRatio, playing ? 1.2 : 1.65),
    Math.max(1, Math.sqrt(budget / (innerWidth * innerHeight))),
  );
  nativeSample = sample;
  const ratio = Math.max(0.85, sample * fidelity);
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight);
  scale = playing
    ? inTown
      ? Math.min(47 / aspect, Math.min(20, Math.max(14, 15 / aspect)))
      : Math.min(43.9 / aspect, Math.min(16, Math.max(11.2, 12 / aspect)))
    : aspect < 1
      ? 5.9
      : Math.max(2.98, 4.6 / aspect);
  if (playing && handheld && aspect < 1)
    scale = Math.max(scale, Math.min(23, 9.8 / aspect));
  camera.left = -scale * aspect;
  camera.right = -camera.left;
  camera.top = scale;
  camera.bottom = -scale;
  camera.position.set(0, playing ? 19 : 6, playing ? 15 : 22);
  camera.lookAt(0, playing ? -0.35 : 1.37, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  menu.position.set(
    aspect < 1 ? 0 : scale * aspect * 0.395,
    aspect < 1 ? 2.46 : 0,
    0,
  );
}
addEventListener("resize", resize);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let yaw = 0,
  intro = 0,
  pose = -1,
  dramatic = false;
export function turnHero(delta) {
  yaw += delta;
}
export function salute(big = false) {
  pose = performance.now() / 1000;
  dramatic = big;
}
export function preview(id, kind) {
  yaw = 0;
  intro = performance.now() / 1000;
  pose = -1;
  const tint = colors[affinity[id]];
  if (!mats.has("!" + tint))
    mats.set("!" + tint, new T.MeshBasicMaterial({ color: tint }));
  dust.children.forEach((d, j) => {
    if (j % 2) d.material = mats.get("!" + tint);
  });
  playing = false;
  fidelity = 1;
  slowTime = fastTime = 0;
  hero.clear();
  cat(hero, id, appearance(kind));
  hero.scale.setScalar(id === 0 ? 1.23 : 1.32);
  resize();
}
// Materials are shared across actors. Flash only the struck model, then
// restore its original materials without allocating new ones during combat.
const hitPaint = [0xffdb82, 0xff574b].map(
  (emissive) => new T.MeshStandardMaterial({ color: 0x562e42, emissive }),
);
function flashBody(body, paint) {
  if (body.userData.flash === paint) return;
  body.userData.flash = paint;
  body.traverse((part) => {
    if (!part.isMesh || part.material.transparent) return;
    if (paint) {
      part.userData.basePaint ??= part.material;
      part.material = paint;
    } else if (part.userData.basePaint) part.material = part.userData.basePaint;
  });
}
export function arena(s, me, looks) {
  playing = true;
  setCity(s.mode === 4);
  follow = me;
  actors.children.forEach((a) => {
    a.children[1].material.dispose();
    a.children[1].geometry.dispose();
  });
  actors.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
  });
  actors.clear();
  resize();
  s.cats.forEach((c, i) => {
    let a = group(actors);
    if (!c.dummy) cat(group(a), c.skin, appearance(looks[i]));
    else {
      const g = group(a);
      shape(g, "#894737", 0, 1, 0, 0.11, 2.3, 0.11, "cone", 1);
      shape(g, "#ad6132", 0, 1.2, 0, 1.12, 0.1, 0.11);
      shape(g, "#99643a", 0, 0.96, 0, 0.57, 0.7, 0.4);
      shape(g, "#ffc568", 0, 1.8, 0, 0.54, 0.5, 0.5);
      for (const i of [-1, 1]) {
        shape(g, "#2b273e", i * 0.21, 1.8, 0.46, 0.065, 0.105, 0.043);
        for (let k = -2; k <= 2; k++)
          shape(
            g,
            "#edb34a",
            i * 0.99,
            1.2 + k * 0.07,
            0,
            0.32,
            0.05,
            0.06,
          ).rotation.z = i * k * 0.19;
      }
      disc(g, "#a55a28", 2.17, 0.77, 0.11);
      disc(g, "#d28b3a", 2.34, 0.51, 0.33, 0.6);
      shape(g, "#c53e2b", 0, 1.4, 0, 0.59, 0.15, 0.54);
      for (let k = 0; k < 3; k++)
        shape(
          g,
          k % 2 ? "#fff3bc" : "#d03c28",
          0,
          0.93,
          0.4 + k * 0.024,
          0.43 - k * 0.14,
          0.43 - k * 0.14,
          0.04,
        );
      g.userData.animate = (time, moving, cast, hit) => {
        g.rotation.x = g.rotation.z = 0;
        g.rotation.y = 0;
      };
    }
    if ([2, 3, 5].includes(c.skin)) {
      const mantle = group(a.children[0]);
      a.userData.mantle = mantle;
      if (c.skin === 2) {
        ring(mantle, "!#fff4ae", 2.98, 0.84, 0.06);
        ring(mantle, "!#ffbf59", 3.08, 0.63, 0.032);
        for (let j = 0; j < 8; j++)
          shape(
            mantle,
            "!#fffde0",
            0.83 * Math.cos(j * 0.785),
            3.06,
            0.83 * Math.sin(j * 0.785),
            0.055,
            j % 2 ? 0.12 : 0.23,
            0.055,
            "rock",
          );
      }
      if (c.skin === 3) {
        for (const side of [-1, 1])
          for (let j = 0; j < 5; j++) {
            const horn = shape(
              mantle,
              j === 4 ? "!#ff8970" : j % 2 ? "#692644" : "#291733",
              side * (0.57 + 0.43 * Math.sin(j * 0.63)),
              1.95 + j * 0.22,
              0.23,
              0.24 - j * 0.033,
              0.38,
              0.19 - j * 0.027,
              "cone",
              0.38,
              7,
            );
            horn.rotation.z = side * (j * 0.54 - 1);
          }
      }
      if (c.skin === 5) {
        for (let j = 0; j < 10; j++) {
          const a = j * 0.6283;
          const plate = shape(
            mantle,
            j % 2 ? "#955740" : "#67423d",
            0.66 * Math.sin(a),
            0.74,
            0.66 * Math.cos(a),
            0.35,
            0.51,
            0.26,
            "rock",
          );
          plate.rotation.y = a;
          shape(
            mantle,
            "!#ffbf58",
            0.87 * Math.sin(a),
            0.81,
            0.87 * Math.cos(a),
            0.09,
            0.21,
            0.09,
            "rock",
          );
        }
        for (const side of [-1, 1])
          shape(
            mantle,
            "#bb7852",
            side * 0.86,
            1.05,
            0,
            0.53,
            0.47,
            0.53,
            "rock",
          );
      }
    }
    a.children[0].scale.setScalar(1.035);
    shade(a, 1.02);
    if (c.skin === 13 && !c.dummy)
      a.userData.echoes = [-1, 1].map((side) => {
        const echo = group(a);
        cat(echo, 13, appearance(looks[i]));
        echo.scale.setScalar(0.84);
        echo.visible = false;
        return echo;
      });
    const castShadow = a.children[1];
    castShadow.position.set(0.33, 0.022, -0.25);
    castShadow.scale.set(1.58, 0.85, 1);
    castShadow.rotation.z = 0.61;
    castShadow.material.opacity = 0.53;
    ring(
      a,
      i === me
        ? "!#fff9a2"
        : c.team === s.cats[me].team
          ? "!#8bf7ff"
          : "!#ff8077",
      0.03,
      0.65,
      0.045,
    );
  });
}
const projected = new T.Vector3();
// Elevation only. The horizontal sweep is defined in bladePose.
export function cutHeight(index, age) {
  const f = Math.min(1, Math.max(0, age / 8));
  if (index === 3) return 0.28 + 2.63 * (f * f * (3 - 2 * f));
  return index === 2 ? 1.34 : 0.92;
}
export function screen(x, y, h = 0) {
  const a = projected.set(x, h, y).project(camera);
  return [((a.x + 1) * innerWidth) / 2, ((1 - a.y) * innerHeight) / 2];
}
const tip = new T.Vector3();
export function timeSource(seat, side) {
  const a = actors.children[seat];
  const body = side ? a?.userData.echoes?.[side < 0 ? 0 : 1] : a?.children[0];
  if (!a?.visible || !body?.visible || !body.userData.hourglass) return;
  body.userData.hourglass.localToWorld(tip.set(0, 0.82, 0));
  return screen(tip.x, tip.z, tip.y);
}
let previous = 0;
export function draw(s, time, sub = 0) {
  const blend = 1 - Math.exp(-28 * Math.max(0, time - previous));
  adaptBuffer(time - previous);
  previous = time;
  menu.visible = !playing;
  stage.visible = playing;
  if (playing) {
    breeze.value = time;
    const { night, dusk } = daylight(s.t);
    field.material.color.setRGB(
      1 - 0.82 * night,
      1 - 0.69 * night - 0.18 * dusk,
      1 - 0.32 * night - 0.31 * dusk,
    );
    const season = seasonAt(s.t, s.opening),
      phase = s.t < seasonTicks ? 1 : Math.min(1, (s.t % seasonTicks) / 160);
    const mix = phase * phase * (3 - 2 * phase);
    const palette = [
      [1, 0.94, 1.1],
      [1.13, 1, 0.84],
      [1.24, 0.68, 0.49],
      [0.78, 1.03, 1.68],
    ];
    const tint = new T.Color(...palette[(season + 3) % 4]).lerp(
      new T.Color(...palette[season]),
      mix,
    );
    const weight = (i) =>
      (season === i ? mix : 0) +
      (s.t >= seasonTicks && (season + 3) % 4 === i ? 1 - mix : 0);
    const sakura = Math.max(
      0,
      ...s.cats.map((c) =>
        c.skin === 6 && c.hp && c.form
          ? Math.min(1, (420 - c.form) / 40, c.form / 40)
          : 0,
      ),
    );
    tint.lerp(new T.Color(1.38, 0.74, 1.13), sakura);
    foliage.value.set(
      weight(2) * (1 - sakura),
      weight(3) * (1 - sakura),
      weight(0) + sakura * 2,
    );

    field.material.color.multiply(tint);
    thicket.material.color.copy(field.material.color);
    blades.material.color.copy(field.material.color);
    meadow.material.color.copy(field.material.color);

    if (inTown) paintTown(time, night, field.material.color, s.cats, blend);
    grove.forEach((g) => {
      if (!g.parent.parent.visible) return;
      // Trees face the camera. Test the full projected silhouette, including the apex.
      let opacity = 1;
      for (const c of s.cats) {
        if (!c.hp) continue;
        const dx =
          Math.abs(c.x - g.parent.position.x - g.position.x) - g.scale.x * 0.5;
        if (dx > 3) continue;
        const height =
          grabHeight(c, sub) +
          leapHeight(c.leap) +
          (c.lift ? liftHeight(c.lift, c.twister, c.uppercut) : 0);
        const dy =
          (c.y - g.parent.position.z - g.position.z) * 0.79 -
          (height - g.position.y) * 0.613;
        const gap = Math.max(dx, Math.abs(dy - 1) - g.scale.y * 0.5 - 1);
        opacity = Math.min(
          opacity,
          0.11 + 0.89 * Math.max(0, Math.min(1, (gap - 1) / 2)),
        );
      }
      g.material.color
        .copy(field.material.color)
        .lerp(new T.Color(1.65, 0.66, 1.07), sakura);
      g.rotation.z = 0.019 * Math.sin(time * 1.5 + g.parent.position.x);
      g.material.opacity = Math.min(
        opacity,
        g.material.opacity + (1 - g.material.opacity) * blend * 0.32,
      );
    });
    fireflies.children.forEach((o, i) => {
      o.position.y = 1.5 + 1.2 * Math.sin(time + i);
      o.rotation.z = i + time;
    });
    s.cats.forEach((c, i) => {
      let a = actors.children[i];
      const travel = Math.min(
        0.7,
        Math.hypot(a.position.x - c.x, a.position.z - c.y),
      );
      a.children[0].userData.stride =
        (a.children[0].userData.stride || 0) + travel * gaitProfiles[c.skin][0];
      a.position.set(
        c.x,
        grabHeight(c, sub) +
          (c.lift ? liftHeight(c.lift, c.twister, c.uppercut) : 0),
        c.y,
      );
      a.userData.run =
        (a.userData.run || 0) * (1 - blend) + Number(!!c.moving) * blend;
      const clock = s.showTick ?? s.t + sub;
      const fell = (clock - c.fellAt) / 21;
      const winHop = clock - c.killAt;
      if (c.hp && winHop >= 0 && winHop < 22 && !c.rolling && !c.leap)
        a.position.y += 0.38 * Math.sin((Math.PI * winHop) / 22);
      a.visible = !!c.hp || fell < 1;
      if (!c.hp && fell < 1) {
        a.position.y += Math.sin(fell * Math.PI) * 0.75 + fell * 0.65;
        a.scale.setScalar(Math.max(0.001, 1 - fell * fell));
        a.rotation.z = -0.76 * fell;
        a.rotation.y = 2.6 * fell;
      } else {
        a.scale.setScalar(1);
        a.rotation.set(0, 0, 0);
      }
      a.children[1].position.y = 0.022 - a.position.y;
      a.children[1].material.opacity = Math.max(
        0.14,
        0.53 - 0.058 * Math.max(a.position.y, c.leap ? leapHeight(c.leap) : 0),
      );

      const body = a.children[0],
        facing = c.blinkAt === s.t ? c.angle : (a.userData.facing ?? c.angle),
        delta = c.angle - facing;
      body.rotation.y = a.userData.facing =
        facing + Math.atan2(Math.sin(delta), Math.cos(delta)) * blend;
      const mantle = a.userData.mantle;
      if (mantle) {
        const f = (a.userData.rise =
          (a.userData.rise || 0) +
          (Number(!!(c.form || c.armor)) - (a.userData.rise || 0)) *
            blend *
            0.45);
        mantle.visible = f > 0.01;
        mantle.scale.setScalar(Math.max(0.001, f));
        body.scale.setScalar(1.035 + f * (c.skin === 5 ? 0.32 : 0.16));
      }
      const attackTicks =
        c.skill === 0 ? Math.min(19, c.slots[0].total || 19) : 19;
      // Hold the contact pose for two frames, then blend back into the swing.
      const hitAge = s.t + sub - c.castTick;
      const connected =
        c.skill === 0 &&
        [5, 7, 9].includes(c.skin) &&
        hitAge < 7 &&
        s.cats.some((t) => t.impactSource === i && t.impactAt === c.castTick);
      const poseTime = connected
        ? Math.min(hitAge, 2) * (1 - Math.max(0, hitAge - 2) / 5)
        : 0;
      const castPose = c.channelEnd
        ? 12
        : c.grabbing != null
          ? 12
          : 19 *
            Math.max(
              0,
              1 - Math.max(0, 19 - c.casting - poseTime) / attackTicks,
            );
      const age = s.t + sub - c.impactAt;
      const flash =
        age >= 0 &&
        age < (c.impactHeavy ? 6 : 3.5) &&
        c.impactKind !== "beam" &&
        !c.rolling &&
        !c.leap;
      flashBody(
        body,
        flash
          ? i === follow
            ? hitPaint[1]
            : c.impactSource === follow
              ? hitPaint[0]
              : null
          : null,
      );
      // Brace in the direction of the real hit, then recover as control returns.
      const staggerAge = s.t + sub - c.staggerAt;
      const braced =
        c.stun &&
        !c.lift &&
        c.captive == null &&
        staggerAge >= 0 &&
        staggerAge < c.staggerFrames;
      const kick = braced
        ? (c.impactHeavy ? 1.24 : 0.94) *
          Math.min(1, (c.staggerFrames - staggerAge) / 3)
        : age >= 0 && age < 16
          ? (c.impactHeavy ? 1.12 : c.impactKind === "beam" ? 0.38 : 0.7) *
            Math.cos(age * 0.32) *
            Math.pow(1 - age / 16, 2)
          : 0;
      // Keep a single channel pose across the twelve-frame damage pulses.
      const castingTimeRay =
        c.skin === 13 && c.action === "beam" && c.casting > 0;
      const channelPose = castingTimeRay
        ? 10 + 1.1 * Math.sin(time * 5)
        : castPose;
      body.userData.animate(
        time + i,
        a.userData.run,
        c.sandCast ? 10 : channelPose,
        kick,
      );
      body.userData.strike?.(c, s.t + sub);
      if (body.userData.crest) {
        body.userData.crest[0].visible = !c.goldTime;
        body.userData.crest[1].visible = !!c.goldTime;
      }
      if (s.effects.some((e) => e.type === "spiritFall"))
        body.rotation.x -= 0.48;
      if (body.userData.cannon) {
        const gun = body.userData.cannon;
        gun.rotation.x += ((c.form ? 1.57 : -0.38) - gun.rotation.x) * blend;
        gun.position.z = c.form ? 0.21 : -0.29;
      }
      a.userData.echoes?.forEach((echo, j) => {
        echo.visible = !!(c.form && c.hp);
        if (!echo.visible) return;
        const side = j ? 1 : -1,
          pt = echoPoint(s, c, side);
        echo.position.set(pt.x - c.x, 0, pt.y - c.y);
        echo.rotation.y = c.angle;
        echo.userData.animate(time + side, a.userData.run, channelPose, 0);
      });
      if (!c.dummy) {
        body.rotation.order = "YXZ";
        if (
          c.skin < 10 &&
          hitAge >= 0 &&
          hitAge < 19 &&
          c.action !== "dash" &&
          !c.rolling &&
          !c.leap &&
          !c.form
        ) {
          const phase = hitAge / 19,
            weight = Math.sin(Math.PI * phase) * (c.skill === 0 ? 0.76 : 1);
          const lean = [
            0.14, 0.22, -0.09, 0.12, 0.18, 0.26, -0.08, 0.27, -0.15, 0.15,
          ][c.skin];
          const sway = [
            0.23, -0.13, 0.09, -0.21, 0.27, -0.12, 0.17, -0.23, 0.1, -0.18,
          ][c.skin];
          body.rotation.x += lean * weight * Math.cos(phase * 3.9);
          body.rotation.z += sway * weight * (c.chain === 2 ? -1 : 1);
        }
        // Small, distinct silhouettes on release, without changing the footprint.
        if (
          hitAge >= 0 &&
          hitAge < 24 &&
          !c.rolling &&
          !c.leap &&
          !c.lift &&
          c.hp
        ) {
          const f = hitAge / 24,
            z = Math.sin(Math.PI * f),
            snap = Math.sin(2 * Math.PI * f) * z;
          switch (c.skin) {
            case 0:
              body.rotation.z += snap * 0.21;
              body.position.y += 0.13 * z;
              break;
            case 1:
              body.rotation.x += 0.29 * snap;
              body.position.y += 0.16 * z * z;
              break;
            case 2:
              body.position.y += z * (c.skill === 0 ? 0.06 : 0.26);
              body.rotation.x -= 0.11 * z;
              break;
            case 3:
              body.rotation.y += 0.34 * snap;
              body.rotation.z -= 0.11 * z;
              break;
            case 4:
              body.rotation.z += 0.3 * snap;
              body.position.y += 0.22 * z;
              break;
            case 5:
              if (c.skill !== 0) {
                body.position.y -= 0.19 * z;
                body.rotation.x += 0.23 * snap;
              }
              break;
            case 6:
              body.rotation.y -= 0.34 * z;
              body.position.y += 0.19 * z * z;
              break;
            case 7:
              body.rotation.z += (c.paw === 1 ? 1 : -1) * 0.22 * z;
              body.position.y -= 0.11 * z;
              break;
            case 8:
              body.rotation.x -= 0.19 * z;
              body.rotation.y += 0.16 * snap;
              break;
            case 10:
              body.rotation.z += 0.15 * Math.sin(8 * Math.PI * f) * z;
              break;
            case 11:
              body.rotation.x += 0.28 * snap;
              body.position.y += 0.16 * z ** 4;
              break;
          }
        }
        if (c.skin === 15) body.userData.monk(c, s.t + sub);
        if (c.skin === 9) {
          body.userData.knight(c, s.t + sub);
          if (c.leap) body.position.y += leapHeight(c.leap);
        }
        if (c.windup) {
          const coil = Math.sin(((1 - c.windup / c.prepare) * Math.PI) / 2);
          body.rotation.y +=
            (c.skin === 9 ? 0.24 : c.skin === 7 ? -0.52 : 0) * coil;
          body.rotation.x -= coil * (c.skin === 5 ? 0.44 : 0.18);
          body.position.y -= coil * 0.14;
        }
        if (c.frenzy) body.rotation.y += Math.sin(c.frenzy * 0.52) * 1.1;
        const vault = c.glide
          ? Math.sin((Math.PI * c.glide) / 10)
          : c.dodge && !c.rolling && !c.leap
            ? Math.sin((Math.PI * c.dodge) / 11)
            : 0;
        if (vault) {
          body.position.y +=
            vault *
            [0.15, 0.62, 0, 0.28, 0.96, 0.13, 0.62, 0.85, 0.09, 0, 0.62, 0.62][
              c.skin
            ];
          body.rotation.x +=
            vault * (c.glide && [0, 6, 8].includes(c.skin) ? -0.28 : 0.3);
          body.rotation.z += vault * (c.skin === 4 ? 0.46 : -0.12);
        }
        if (
          c.skin === 5 &&
          c.action === "crush" &&
          hitAge >= 0 &&
          hitAge < c.spinFrames &&
          !c.rolling
        ) {
          const f = hitAge / c.spinFrames,
            arc = Math.sin(Math.PI * f);
          const staff = body.userData.staff;
          body.rotation.y =
            c.angle + (c.chain === 2 ? -1 : 1) * Math.PI * 2 * f;
          body.rotation.z = (c.chain === 2 ? -1 : 1) * 0.21 * arc;
          body.position.y += arc * (c.chain === 3 ? 0.46 : 0.12);
          staff.rotation.z = 0.16 + 1.32 * Math.min(1, arc * 3);
          staff.rotation.x = 0.12 * arc;
        } else if (castPose && (c.action === "claw" || c.action === "crush")) {
          const swing = 1 - castPose / 19;
          body.rotation.y +=
            Math.sin(swing * Math.PI * 2) *
            ((c.skin === 7 ? c.paw : c.chain) === 2 ? -0.78 : 0.78);

          const lift = Math.sin(swing * Math.PI);
          if (c.skin === 5) {
            body.rotation.y +=
              c.chain === 3
                ? 0
                : (c.chain === 2 ? -1 : 1) * Math.sin(swing * 6.28) * 0.95;
            body.rotation.x +=
              c.chain === 3 ? 0.85 * lift - 0.44 * (1 - swing) : 0.2 * lift;
            body.rotation.z += (c.chain === 2 ? -0.44 : 0.26) * lift;
            body.position.y += c.chain === 3 ? 0.55 * lift : 0;
          } else body.rotation.x += lift * 0.26;
        }
        if (c.rolling) {
          const progress = 1 - c.rolling / rollTicks;
          const arc = Math.sin(progress * Math.PI);
          const spin = progress * Math.PI * 2,
            id = c.skin;
          body.position.x = body.position.z = 0;
          body.rotation.y = c.angle;
          // Tuck, bank or stretch around the root, keeping the feet readable.
          if (id === 1 || id === 6) {
            const sign = id === 6 ? -1 : 1;
            body.rotation.x = spin * sign;
            body.rotation.z = 0;
            body.scale.y *= 1 - 0.28 * arc;
            const pivot = 1.36 * body.scale.y;
            body.position.y +=
              pivot * (1 - Math.cos(spin)) + (id === 6 ? 0.8 : 0.6) * arc;
            body.position.x =
              -pivot * Math.sin(spin) * Math.sin(c.angle) * sign;
            body.position.z =
              -pivot * Math.sin(spin) * Math.cos(c.angle) * sign;
          } else {
            body.position.y +=
              arc *
              [0.45, 0, 0.85, 0.52, 1.05, 0.05, 0, 0.56, 0.08, 0.3, 0, 0][
                id < 12 ? id : [1, 2, 5, 7, 3, 4, 1, 8][id - 12]
              ];
            body.rotation.x +=
              arc *
              [0.56, 0, -0.14, 0.42, 0.18, 0.36, 0, 0.71, -0.18, 0.2, 0, 0][
                id < 12 ? id : [1, 2, 5, 7, 3, 4, 1, 8][id - 12]
              ];
            body.rotation.z +=
              arc *
              [0.12, 0, -0.2, 0.28, 0.52, 0.05, 0, -0.15, 0.32, 0.3, 0, 0][
                id < 12 ? id : [1, 2, 5, 7, 3, 4, 1, 8][id - 12]
              ];
            body.scale.y *=
              1 -
              arc *
                [0.18, 0, -0.04, 0.17, 0.1, 0.2, 0, 0.21, 0.06, 0.18, 0, 0][
                  id < 12 ? id : [1, 2, 5, 7, 3, 4, 1, 8][id - 12]
                ];
            if (id === 4) body.rotation.y += spin;
            if (id === 8) body.rotation.y -= 1.27 * arc;
            if (id === 0) body.rotation.z += 0.35 * Math.sin(spin);
          }
        } else body.position.x = body.position.z = 0;
      }
      if (c.uppercut && c.lift)
        body.rotation.x -= (0.51 * liftHeight(c.lift, false, true)) / 2.36;
      if (c.twister && c.lift) {
        body.rotation.y +=
          ((twisterTicks - c.lift) * Math.PI * 4) / twisterTicks;
        body.rotation.z += 0.45 * Math.sin((Math.PI * c.lift) / twisterTicks);
      }
      if (c.staffAir && c.grabbing != null) {
        const age = s.t + sub - c.grabStart;
        const d = staffPass(c, s.cats[c.grabbing], age);
        body.position.x = d.x;
        body.position.z = d.z;
        body.position.y += d.h;
        body.rotation.z += 0.45 * d.sweep;
      }
      if (c.shadowAir && c.grabbing != null) {
        const f = s.t + sub - c.grabStart;
        body.rotation.z += Math.PI * 2 * T.MathUtils.clamp((f - 58) / 17, 0, 1);
        body.position.y +=
          1.76 * Math.sin(Math.PI * T.MathUtils.clamp((f - 53) / 24, 0, 1));
        body.rotation.x -= 0.84 * Math.max(0, 1 - Math.abs(f - 11) / 9);
      }
      if (c.ninjaCharge) body.rotation.x += 0.3;
      if (c.ninjaDash) body.rotation.x += 0.72;
      if (s.t - c.shockAt < 27) body.rotation.z += 0.18 * Math.sin(s.t * 2);
      if (s.t - c.knockdownAt < 27 && c.stun) {
        const phase = (s.t + sub - c.knockdownAt) / 27;
        body.rotation.z += 1.36 * Math.min(1, phase * 4, (1 - phase) * 4);
      }
      if (c.aerial) {
        if (c.captive != null) {
          const owner = s.cats[c.captive];
          const kick = Math.max(
            0,
            1 - (s.t + sub - (owner.airCutAt ?? -100)) / 8,
          );
          body.rotation.y = owner.angle + Math.PI;
          body.rotation.x = -0.25 - 0.51 * kick;
          body.rotation.z = (owner.airHits % 2 ? 1 : -1) * kick * 0.43;
        }
      } else if (c.tethered) {
        const age = s.t + sub - c.grabStart,
          f = Math.min(1, age / hookPull),
          arc = throwPhase(age),
          lift = Math.sin(arc * Math.PI);
        if (c.captive != null) {
          body.rotation.y = s.cats[c.captive].angle + Math.PI;
          body.rotation.x = 0.7 * Math.sin(Math.PI * f) + Math.PI * 2 * arc;
          body.rotation.z = 0.35 * lift;
        } else {
          body.rotation.x += 0.47 * Math.sin(Math.PI * f) - 0.91 * lift;
          body.rotation.z -= 0.42 * lift;
          body.rotation.y = c.angle + (c.throwBack ? Math.PI * arc * arc : 0);
        }
      } else if (c.grabbing != null || c.captive != null) {
        const age = s.t + sub - c.grabStart;
        const f = T.MathUtils.clamp((age - 10) / (grabFrames - 10), 0, 1);
        const arc = Math.sin(Math.PI * f);
        const windup = Math.sin(Math.PI * T.MathUtils.clamp(age / 10, 0, 1));
        const spin = 4 * Math.PI * T.MathUtils.smoothstep(f, 0, 0.89);
        const flip = 2 * Math.PI * T.MathUtils.smoothstep(f, 0.22, 0.83);
        body.position.y += 1.14 * (1 - Math.cos(flip));
        if (c.grabbing != null) {
          body.rotation.y = c.angle + spin;
          body.rotation.x =
            0.64 * windup -
            0.57 * arc +
            0.93 * T.MathUtils.smoothstep(f, 0.74, 1);
          body.rotation.z = flip - 0.29 * arc;
          body.scale.y *= 1 - 0.23 * windup + 0.12 * Math.sin(f * Math.PI * 2);
        } else {
          body.rotation.y = s.cats[c.captive].angle + Math.PI + spin;
          body.rotation.z =
            flip + Math.PI * T.MathUtils.smoothstep(f, 0.13, 0.42);
          body.rotation.x = 0.72 * arc + 0.36 * windup;
        }
      }
      if (kick && !c.rolling && !c.leap) {
        const direction = c.impactAngle - body.rotation.y;
        body.rotation.x += Math.cos(direction) * kick * 0.29;
        body.rotation.z -= Math.sin(direction) * kick * 0.29;
      }
      if (c.skin === 2 || c.skin === 3)
        body.position.y +=
          (a.userData.rise || 0) * (0.45 + 0.15 * Math.sin(time * 4));
    });
    balls.children.forEach((b) => (b.visible = false));
    s.shots.forEach((p, i) => {
      if (!balls.children[i]) {
        let b = group(balls);
        for (let j = 0; j < 5; j++)
          shape(
            b,
            "!#ffffff",
            0,
            0,
            -j * 0.18,
            0.21 - j * 0.036,
            0.21 - j * 0.036,
            0.21 - j * 0.036,
            "rock",
          );
      }
      if (p.inferno) return;
      let b = balls.children[i];
      if (
        [
          "flask",
          "kunai",
          "shuriken",
          "blackSun",
          "fuma",
          "ki",
          "bigBang",
        ].includes(p.type)
      )
        return;
      b.visible = true;
      b.position.set(p.x, 0.72, p.y);
      b.rotation.y = Math.atan2(p.dx, p.dy);
      let key = "!" + p.color;
      if (!mats.has(key))
        mats.set(key, new T.MeshBasicMaterial({ color: p.color }));
      b.children.forEach((o) => (o.material = mats.get(key)));
    });
  } else {
    const enter = reduced.matches
      ? 1
      : Math.min(1, Math.max(0, (time - intro) / 0.48));
    const cast = reduced.matches
      ? 1
      : Math.min(1, Math.max(0, (time - pose) / (dramatic ? 0.78 : 0.45)));
    const hop = Math.sin(Math.PI * enter);
    hero.rotation.y =
      yaw -
      0.22 +
      0.12 * Math.sin(time * 0.78) -
      0.65 * (1 - enter) ** 3 +
      (dramatic ? Math.PI * 2 * cast * cast * (3 - 2 * cast) : 0);
    hero.userData.animate(time, false, 20 * (1 - cast), false);
    hero.position.y +=
      hop * 0.18 + (dramatic ? 0.34 : 0) * Math.sin(Math.PI * cast);
    hero.rotation.z += 0.09 * hop;
    dust.children.forEach((d, i) => {
      d.position.y = (i * 3.72 + time * 0.23) % 6;
      d.rotation.z = time + i;
    });
  }
  renderer.render(scene, camera);
}
