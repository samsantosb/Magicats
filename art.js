import { trunks, daylight } from "./geometry.js";
import * as T from "three";
import { seasonAt, seasonTicks, classes, colors, radius, areas } from "./sim";
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
document.body.prepend(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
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
  if (!mats.has(c))
    mats.set(
      c,
      c[0] === "!"
        ? new T.MeshBasicMaterial({ color: c.slice(1) })
        : new T.MeshStandardMaterial({
            color: c,
            flatShading: type === "rock",
          }),
    );
  let o = new T.Mesh(geo.get(key), mats.get(c));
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
function cat(g, id) {
  const [, coat, fur, el] = classes[id],
    gem = "!" + colors[[0, 3, 2, 4, 8, 6, 5][id]],
    trim = [
      gold,
      "#ffd58b",
      "#b28148",
      "#d495ff",
      "#f7ce81",
      "#ffb858",
      "#ffdb81",
    ][id];
  const limb = (...args) => shape(g, ...args);
  for (let k = 0; k < 12; k++)
    limb(
      k > 8 ? cream : fur,
      0.3 + 0.58 * Math.sin(k * 0.22),
      0.25 + k * 0.066,
      -0.26,
      0.115,
      0.13,
      0.12,
    );
  for (let i of [-1, 1]) {
    limb(ink, i * 0.22, 0.125, 0.12, 0.158, 0.13, 0.21);
    limb(cream, i * 0.22, 0.14, 0.24, 0.14, 0.105, 0.12);
  }
  disc(g, coat, 0.58, 0.56, 0.8, 0.54, 12);
  disc(g, trim, 0.205, 0.57, 0.055, 0.98, 12);
  limb(ink, 0, 0.59, 0.353, 0.155, 0.38, 0.09);
  for (let i of [-1, 1]) {
    limb(coat, i * 0.41, 0.64, 0, 0.19, 0.32, 0.22).rotation.z = i * 0.45;
    limb(fur, i * 0.51, 0.49, 0.14, 0.135, 0.146, 0.145);
    limb(trim, i * 0.155, 0.57, 0.424, 0.02, 0.35, 0.02).rotation.z = -i * 0.17;
  }
  limb(coat, 0, 0.96, 0, 0.55, 0.19, 0.48);
  limb(trim, 0, 0.878, 0.463, 0.136, 0.143, 0.07, "rock");
  limb(gem, 0, 0.88, 0.52, 0.08, 0.095, 0.038, "rock");
  limb(fur, 0, 1.4, 0, 0.687, 0.555, 0.54);
  for (let i of [-1, 1]) {
    limb(
      fur,
      i * 0.485,
      1.79,
      0.39,
      0.27,
      0.665,
      0.245,
      "cone",
      0.02,
      3,
    ).rotation.z = -i * 0.34;
    limb(
      "#ed9087",
      i * 0.519,
      1.81,
      0.56,
      0.155,
      0.43,
      0.122,
      "cone",
      0.01,
      3,
    ).rotation.z = -i * 0.34;
    limb(
      fur,
      i * 0.55,
      1.245,
      0.09,
      0.235,
      0.26,
      0.19,
      "cone",
      0.01,
      4,
    ).rotation.z = i * 2.13;
    limb(cream, i * 0.108, 1.231, 0.469, 0.165, 0.122, 0.083);
    limb(ink, i * 0.296, 1.423, 0.478, 0.091, 0.135, 0.054);
    limb("!#ffffff", i * 0.278, 1.478, 0.527, 0.03, 0.039, 0.015);
    limb("#f38c81", i * 0.417, 1.28, 0.411, 0.09, 0.037, 0.029);
    for (let j = 0; j < 2; j++)
      limb(
        ink,
        i * 0.562,
        1.24 - j * 0.077,
        0.375,
        0.215,
        0.011,
        0.012,
      ).rotation.z = i * (0.12 - j * 0.32);
  }
  limb("#71394a", 0, 1.28, 0.562, 0.067, 0.045, 0.038, "rock");
  const hat = group(g, 0, 1.825, -0.056);
  hat.rotation.z = -0.095;
  hat.rotation.x = -0.11;
  disc(hat, trim, 0, 0.95, 0.058, 0.985, 20);
  disc(hat, coat, 0.055, 0.94, 0.097, 0.96, 20);
  disc(hat, coat, 0.41, 0.675, 0.72, 0.5, 12);
  disc(hat, ink, 0.196, 0.647, 0.18, 0.88, 12);
  disc(hat, trim, 0.275, 0.606, 0.043, 0.93, 12);
  let tip = group(hat, 0.119, 0.867);
  tip.rotation.z = -0.55;
  disc(tip, coat, 0.052, 0.36, 0.54, 0.44, 12);
  shape(
    hat,
    coat,
    0.457,
    1.091,
    0,
    0.174,
    0.47,
    0.164,
    "cone",
    0.02,
    10,
  ).rotation.z = -1.72;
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
  const rod = group(g, -0.62, 0.54, 0.23);
  rod.rotation.z = 0.16;
  disc(rod, "#79453c", 0.19, 0.045, 1.46, 1, 8);
  disc(rod, trim, 0.87, 0.08, 0.175, 0.8, 8);
  shape(rod, trim, 0, 1.13, 0, 0.212, 0.248, 0.212, "ring", 0.102);
  shape(rod, gem, 0, 1.13, 0, 0.119, 0.185, 0.12, "rock");
  for (let j = 0; j < id; j++)
    shape(
      rod,
      trim,
      (j % 2 ? 1 : -1) * 0.206,
      1.16 + Math.floor(j / 2) * 0.11,
      0,
      0.065,
      0.095,
      0.05,
      "rock",
    );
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
      for (const k of [-1, 1]) {
        for (let j = 0; j < 7; j++)
          decorate(
            j % 2 ? "#724aba" : "#41295e",
            k * (0.45 + 0.29 * Math.sin(j * 0.51)),
            0.16 + j * 0.109,
            -0.03,
            0.19 - j * 0.019,
            0.15 - j * 0.012,
            0.18 - j * 0.018,
            "rock",
          );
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
  const eyes = g.children.filter(
    (o) => o.position.y === 1.423 || o.position.y === 1.478,
  );
  for (const eye of eyes) {
    eye.scale.multiplyScalar(1.24);
    eye.userData.height = eye.scale.y;
  }
  const tail = g.children.slice(0, 12),
    feet = g.children.slice(12, 16);
  g.userData.animate = (time, moving, cast, hit) => {
    const stride = Math.sin(g.userData.stride || 0),
      run = Number(moving),
      phase = cast ? 1 - cast / 20 : 1,
      lift = Math.sin(Math.PI * phase) ** 2,
      prep = Math.sin(Math.min(phase * 4, 1) * Math.PI);
    rod.rotation.z = 0.16 + 0.71 * prep - 0.48 * lift;
    hat.rotation.x = -0.11 + 0.24 * lift - 0.17 * prep;
    const blink = Math.pow(Math.max(0, Math.cos(time * 1.73 + id)), 160);
    eyes.forEach((o) => (o.scale.y = o.userData.height * (1 - 0.95 * blink)));
    tail.forEach(
      (o, j) =>
        (o.position.z =
          -0.26 + (0.24 * Math.sin(time * 3 + j * 0.22) * j) / 12),
    );
    feet.forEach((o, j) => {
      const gait = stride * (j < 2 ? 1 : -1) * run;
      o.position.z = (j % 2 ? 0.24 : 0.12) + gait * 0.29;
      o.position.y = 0.13 + Math.max(0, gait) * 0.16;
    });
    wings.forEach(
      (o, j) =>
        (o.rotation.z =
          (j ? 1 : -1) * (0.15 * Math.sin(time * 5) + lift * 0.5)),
    );
    hat.rotation.z = -0.06 + 0.052 * Math.sin(time * 2) + run * stride * 0.11;
    rod.rotation.x = 0.13 * Math.sin(time * 3.4) + lift * 1.12;
    rod.position.y = 0.54 + lift * 0.31;
    g.rotation.x = run * 0.13 - lift * 0.24 + hit * 0.13;
    g.rotation.z = run * stride * 0.079 + 0.024 * Math.sin(time * 2);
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
      run * 0.15 * Math.abs(stride) +
      lift * 0.17 +
      hit * 0.22;
  };
}
let seed = 155;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const menu = group(scene),
  stage = group(scene),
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
const foliage = { value: new T.Vector2() };
function seasonal(shader) {
  shader.uniforms.foliage = foliage;
  shader.fragmentShader =
    "uniform vec2 foliage;\n" +
    shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
 #include <map_fragment>
 float lightness=dot(diffuseColor.rgb,vec3(.27,.61,.12));
 float leaf=smoothstep(-.06,.2,diffuseColor.g-diffuseColor.b);
 vec3 ochre=vec3(1.66,.69,.22)*lightness;
 diffuseColor.rgb=mix(diffuseColor.rgb,ochre,leaf*foliage.x*.78);
 vec3 snow=vec3(.72,.87,1.)*(lightness*.92+.39);
 diffuseColor.rgb=mix(diffuseColor.rgb,snow,foliage.y*(.41+.55*smoothstep(.025,.36,lightness)));
 `,
    );
}
field.material.onBeforeCompile = seasonal;
field.rotation.x = -Math.PI / 2;
stage.add(field);
const boundary = ring(stage, "!#fff3ad", 0.014, radius, 0.036);
const grove = [];
function shade(parent, r) {
  const o = new T.Mesh(
    new T.CircleGeometry(r, 18),
    new T.MeshBasicMaterial({
      color: 0x183738,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
  );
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
function tree(x, z, h, orange) {
  const base = group(stage, x, 0, z);
  shade(base, h * 0.35);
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
  const offset = h * 0.58;
  g.position.set(variety === 1 ? h * 0.23 : 0, offset * 0.614, -offset * 0.79);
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
  const roots = group(stage, x, 0.04, z);
  disc(roots, "#594335", 0.57, 0.49, 1.18, 0.68, 8);
  for (let j = 0; j < 5; j++) {
    const a = j * 1.257 + x;
    const root = shape(
      roots,
      j % 2 ? "#665338" : "#775a3d",
      0.39 * Math.sin(a),
      0.16,
      0.39 * Math.cos(a),
      0.19,
      0.28,
      0.59,
      "rock",
    );
    root.rotation.y = a;
    root.rotation.x = 0.29;
  }
  ring(roots, "!#f3d28f", 0.05, size, 0.027);
  tree(x, z + 0.37, 4.35, z * x >= 0);
}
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
stage.add(blades);
const fireflies = group(stage);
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
let follow = 0;
const fx = group(stage);
const visuals = new Map();
function paint(s) {
  const current = new Set(s.effects);
  for (const [e, g] of visuals)
    if (!current.has(e)) {
      fx.remove(g);
      g.traverse((o) => o.material?.dispose());
      visuals.delete(e);
    }
  for (const e of s.effects) {
    if (e.type !== "wall") continue;
    let g = visuals.get(e);
    const wall = true;
    if (!g) {
      g = group(fx, e.x, 0.12, e.y);
      visuals.set(e, g);
      g.rotation.y = e.angle || 0;
      const add = (o, c = e.color) => {
        o.material = new T.MeshBasicMaterial({
          color: c,
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        });
      };
      {
        for (let k = 0; k < 2; k++)
          add(
            ring(g, "!#ffffff", 0.05, e.size * (1 - 0.1 * k), 0.045),
            k ? "#fffbee" : e.color,
          );
        for (let k = 0; k < 20; k++) {
          const a = (k * Math.PI) / 10;
          add(
            shape(
              g,
              "!#ffffff",
              e.size * Math.sin(a),
              wall ? 0.77 : 0.25,
              e.size * Math.cos(a),
              wall ? 0.32 : 0.082,
              wall ? 1.08 : 0.31,
              wall ? 0.32 : 0.082,
              "rock",
            ),
          );
        }
      }
    }
    const f = e.life / e.total;
    g.scale.set(1, Math.min(1, (e.total - e.life + 1) / 9), 1);
    g.traverse((o) => {
      if (o.material)
        o.material.opacity = wall ? 0.56 : Math.min(0.93, f * 1.8);
    });
  }
}
export function track(s) {
  const c = s.cats[follow].hp
    ? s.cats[follow]
    : s.cats.find((t) => t.hp) || s.cats[follow];
  const clamp = (x, k) => Math.max(-k, Math.min(x, k));
  camera.position.x = clamp(c.x * 0.94, Math.max(0, 43.95 - camera.right));
  camera.position.z =
    15 + clamp(c.y * 0.94, Math.max(0, 43.45 - scale * 1.274));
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
function resize() {
  aspect = innerWidth / innerHeight;
  renderer.setSize(innerWidth, innerHeight);
  scale = playing
    ? Math.min(43.9 / aspect, Math.min(16, Math.max(11.2, 12 / aspect)))
    : aspect < 1
      ? 5.9
      : Math.max(2.98, 4.6 / aspect);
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
export function preview(id) {
  playing = false;
  hero.clear();
  cat(hero, id);
  hero.scale.setScalar(1.32);
  resize();
}
export function arena(s, me) {
  playing = true;
  follow = me;
  actors.children.forEach((a) => {
    a.children[1].material.dispose();
    a.children[2].material.dispose();
  });
  actors.clear();
  resize();
  s.cats.forEach((c, i) => {
    let a = group(actors);
    if (!c.dummy) cat(group(a), c.skin);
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
        g.rotation.z = hit ? 0.21 : 0;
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
    a.children[0].scale.setScalar(0.94);
    shade(a, 0.79);
    const bubble = shape(a, "!#ffffff", 0, 1, 0, 1.22, 1.55, 1.22);
    bubble.material = new T.MeshBasicMaterial({
      color: 0x73edff,
      transparent: true,
      opacity: 0.35,
      wireframe: true,
    });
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
export function screen(x, y, h = 0) {
  let a = new T.Vector3(x, h, y).project(camera);
  return [((a.x + 1) * innerWidth) / 2, ((1 - a.y) * innerHeight) / 2];
}
let previous = 0;
export function draw(s, time) {
  const blend = 1 - Math.exp(-28 * Math.max(0, time - previous));
  previous = time;
  menu.visible = !playing;
  stage.visible = playing;
  if (playing) {
    paint(s);
    const { night, dusk } = daylight(s.t);
    field.material.color.setRGB(
      1 - 0.82 * night,
      1 - 0.69 * night - 0.18 * dusk,
      1 - 0.32 * night - 0.31 * dusk,
    );
    const season = seasonAt(s.t),
      phase = Math.min(1, (s.t % seasonTicks) / 160);
    const mix = phase * phase * (3 - 2 * phase);
    const palette = [
      [1, 0.94, 1.1],
      [1.13, 1, 0.84],
      [1.24, 0.68, 0.49],
      [0.78, 1.03, 1.68],
    ];
    const tint = new T.Color(
      ...palette[s.t < seasonTicks ? 0 : (season + 3) % 4],
    ).lerp(new T.Color(...palette[season]), mix);
    const weight = (i) =>
      (season === i ? mix : 0) +
      (s.t >= seasonTicks && (season + 3) % 4 === i ? 1 - mix : 0);
    foliage.value.set(weight(2), weight(3));
    field.material.color.multiply(tint);
    blades.material.color.copy(field.material.color);

    grove.forEach((g) => {
      const near = s.cats.some(
        (c) =>
          c.hp &&
          Math.abs(c.x - g.parent.position.x - g.position.x) <
            g.scale.x * 0.56 &&
          Math.abs(c.y - g.parent.position.z + g.scale.y * 0.46) <
            g.scale.y * 0.8,
      );
      g.material.color.copy(field.material.color);
      g.rotation.z = 0.019 * Math.sin(time * 1.5 + g.parent.position.x);
      g.material.opacity += ((near ? 0.21 : 1) - g.material.opacity) * 0.34;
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
        (a.children[0].userData.stride || 0) + travel * 1.57;
      a.position.set(c.x, 0, c.y);
      a.userData.run =
        (a.userData.run || 0) * (1 - blend) + Number(!!c.moving) * blend;
      a.visible = !!c.hp;
      a.children[2].visible = !!(c.guard || c.freeze);
      a.children[2].material.color.set(c.freeze ? "#ffffff" : "#6a75ff");
      const body = a.children[0],
        delta = c.angle - body.rotation.y;
      body.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * blend;
      const mantle = a.userData.mantle;
      if (mantle) {
        const f = (a.userData.rise =
          (a.userData.rise || 0) +
          (Number(!!(c.form || c.armor)) - (a.userData.rise || 0)) *
            blend *
            0.45);
        mantle.visible = f > 0.01;
        mantle.scale.setScalar(Math.max(0.001, f));
        body.scale.setScalar(0.94 + f * (c.skin === 5 ? 0.32 : 0.16));
      }
      body.userData.animate(
        time + i,
        a.userData.run,
        c.casting,
        (a.userData.impact =
          (a.userData.impact || 0) * (1 - blend) + blend * (c.hit / 8)),
      );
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
      let b = balls.children[i];
      b.visible = true;
      b.position.set(p.x, 0.72, p.y);
      b.rotation.y = Math.atan2(p.dx, p.dy);
      let key = "!" + p.color;
      if (!mats.has(key))
        mats.set(key, new T.MeshBasicMaterial({ color: p.color }));
      b.children.forEach((o) => (o.material = mats.get(key)));
    });
  } else {
    hero.rotation.y = -0.27 + 0.14 * Math.sin(time * 0.78);
    hero.userData.animate(time, false, 0, false);
    dust.children.forEach((d, i) => {
      d.position.y = (i * 3.72 + time * 0.23) % 6;
      d.rotation.z = time + i;
    });
  }
  renderer.render(scene, camera);
}
