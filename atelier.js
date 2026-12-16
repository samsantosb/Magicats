import * as T from "three";

// A single dry-brush swatch shared by the roster. Mipmaps suppress shimmer
// when the arena camera pulls back. The brush follows the model as it turns.
function swatch() {
  const paper = document.createElement("canvas");
  paper.width = paper.height = 512;
  const ctx = paper.getContext("2d");
  let seed = 947;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6700; i++) {
    const x = roll() * 512,
      y = roll() * 512;
    const broad = i < 950,
      length = (broad ? 54 : 16) * (0.35 + roll()),
      width = (broad ? 9 : 0.85) * (0.25 + roll());
    const a = 0.68 + 0.36 * Math.sin(x * 0.05 + y * 0.029) + 0.6 * roll();
    ctx.fillStyle = roll() < 0.5 ? "#fff" : "#000";
    ctx.globalAlpha = broad ? 0.065 + roll() * 0.15 : 0.09 + roll() * 0.24;
    for (const ox of [0, x < 256 ? 512 : -512])
      for (const oy of [0, y < 256 ? 512 : -512]) {
        if (x + ox < -70 || x + ox > 582 || y + oy < -70 || y + oy > 582)
          continue;
        ctx.beginPath();
        ctx.ellipse(x + ox, y + oy, width, length, a, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  const tex = new T.CanvasTexture(paper);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
const grain = swatch();
export function gouache(shader) {
  shader.uniforms.brushPaper = { value: grain };
  shader.vertexShader =
    "varying vec3 vPaint;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvPaint=position;",
    );
  shader.fragmentShader =
    "uniform sampler2D brushPaper; varying vec3 vPaint;\n" +
    shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 vec2 posInk=vPaint.xy+vec2(.32,-.22)*vPaint.z;
 float dry=texture2D(brushPaper,posInk*.49).r-.5;
 float wash=texture2D(brushPaper,posInk*.19+vec2(.13,.73)).r-.5;
 float rimLight=max(normal.z,0.);
 float lightInk=dot(normal,normalize(vec3(-.46,.78,.56)))+.13*wash+.065*dry;
 vec3 shade=mix(vec3(.49,.42,.62),vec3(.87,.72,.81),smoothstep(-.46,-.09,lightInk));
 shade=mix(shade,vec3(1.13,1.01,.86),smoothstep(.06,.43,lightInk));
 vec3 paint=diffuseColor.rgb*shade*(1.+.31*dry+.23*wash);
 paint+=vec3(.034,.023,.055)*(1.-smoothstep(-.24,.54,lightInk));
 paint+=vec3(.105,.065,.032)*smoothstep(.68,1.02,lightInk);
 paint+=vec3(.12,.06,.026)*(1.-smoothstep(.12,.46,rimLight))*smoothstep(.04,.44,lightInk);
 outgoingLight=mix(paint,outgoingLight,.16);
 outgoingLight=mix(vec3(.084,.043,.068),outgoingLight,smoothstep(.02,.23,rimLight+.034*dry));
 #include <opaque_fragment>
 `,
    );
}

// Stitch closed rings so normals remain continuous across the back seam.
// Each section stores radius, height, sideways offset and local bend.
function sew(profile, fold) {
  const points = [],
    indices = [],
    sides = 72;
  profile.forEach(([r, y, x = 0, tilt = 0], j) => {
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides,
        [dr, dy] = fold(a, r, y);
      const u = (r + dr) * Math.sin(a);
      points.push(
        x + u * Math.cos(tilt),
        y + dy - u * Math.sin(tilt),
        (r + dr) * Math.cos(a),
      );
      if (j) {
        const v = (j - 1) * sides + i,
          w = (j - 1) * sides + ((i + 1) % sides);
        indices.push(v, w, v + sides, w, w + sides, v + sides);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
const folds = (a, r, y) => [
  (0.013 * Math.cos(8 * a) + 0.008 * Math.sin(5 * a)) * (1 - y),
  (0.014 * Math.sin(3 * a) + 0.009 * Math.cos(7 * a)) * (1 - y),
];
const brim = (a, r) => [
  0.013 * Math.sin(a * 3) * r,
  (0.047 * Math.cos(2 * a + 0.7) + 0.028 * Math.sin(a * 3)) * r * r,
];
export const tailoring = {
  robe: sew(
    [
      [0.48, 0.21],
      [0.56, 0.21],
      [0.55, 0.27],
      [0.5, 0.39],
      [0.425, 0.61],
      [0.39, 0.83],
      [0.31, 0.98],
    ],
    folds,
  ),
  hem: sew(
    [
      [0, 0.175],
      [0.54, 0.175],
      [0.57, 0.184],
      [0.57, 0.221],
      [0.55, 0.236],
      [0.51, 0.237],
    ],
    folds,
  ),
  piping: sew(
    [
      [0, -0.024],
      [0.91, -0.024],
      [0.95, -0.012],
      [0.96, 0.018],
      [0.94, 0.042],
      [0, 0.042],
    ],
    brim,
  ),
  brim: sew(
    [
      [0.87, 0.02],
      [0.95, 0.032],
      [0.95, 0.059],
      [0.92, 0.092],
      [0.72, 0.115],
      [0, 0.117],
    ],
    brim,
  ),
  crown: sew(
    [
      [0.67, 0.085],
      [0.645, 0.19],
      [0.55, 0.36],
      [0.47, 0.52, -0.015],
      [0.38, 0.67, -0.003, 0.17],
      [0.3, 0.8, 0.035, 0.34],
      [0.23, 0.91, 0.1, 0.54],
      [0.17, 1, 0.2, 0.85],
      [0.124, 1.05, 0.305, 1.23],
      [0.084, 1.065, 0.43, 1.58],
      [0.048, 1.045, 0.56, 1.8],
      [0.005, 1, 0.69, 2],
    ],
    folds,
  ),
};
