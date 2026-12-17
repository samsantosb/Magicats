import * as T from "three";
import { cityCover, cityRadius } from "./geometry.js";

// The centre of the painted compass is (627,604) on the 1254px square.
// Place that point under the relic, and keep the houses outside the ring.
export function buildPlaza(parent, breeze) {
  const map = new T.TextureLoader().load("/belaflora.webp");
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const stone = new T.MeshBasicMaterial({ map, color: 0xb2aaa3 });
  const ground = new T.Mesh(new T.PlaneGeometry(226, 218), stone);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = (218 * 23) / 1254;
  parent.add(ground);
  const dusk = { value: 0 };
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.drift = breeze;
    shader.uniforms.lantern = dusk;
    shader.fragmentShader =
      `
      uniform float drift,lantern;
      float grain(vec2 p){
        vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      #include <map_fragment>
      vec2 p=(vMapUv-vec2(.50,.51834))*vec2(226.,218.);
      float radius=length(p);
      float distanceToEdge=radius-60.;
      float cloud=sin(.19*p.x+.14*p.y+drift*.28)+.55*sin(.37*p.y-.28*p.x+drift*.33)+.38*cos(.61*p.y+.4*p.x);
      float sun=smoothstep(-1.4,1.7,cloud);
      vec3 paint=diffuseColor.rgb;
      paint*=mix(vec3(.77,.84,1.06),vec3(1.13,1.02,.91),sun);
      // Fine hand-laid stone joints, offset on successive rows.
      vec2 tile=p*vec2(.83,1.4);
      tile+=.028*vec2(sin(p.y*3.1),cos(p.x*3.2));
      tile.x+=.5*mod(floor(tile.y),2.);
      float stoneValue=grain(floor(tile));
      vec2 face=fract(tile);
      float joint=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
      float mortar=1.-smoothstep(.005,.048,joint);
      float paving=(1.-smoothstep(-2.,2.,distanceToEdge))*smoothstep(24.,30.,radius);
      float speck=grain(floor(p*27.));
      paint*=1.+(.12*(stoneValue-.5)-.18*mortar)*paving+.09*(speck-.5);
      paint+=vec3(.06,.044,.023)*paving*(1.-smoothstep(.01,.065,face.y));
      // Moving highlights on the canals and light in the ochre windows.
      vec3 pigment=texture2D(map,vMapUv).rgb;
      float water=smoothstep(.11,.34,pigment.g-pigment.r)*smoothstep(69.,79.,radius);
      float ripple=sin(6.*p.y+sin(p.x*1.35+drift)+drift*1.6)+sin(p.x*2.4+drift*.75);
      paint+=water*smoothstep(1.48,1.95,ripple)*vec3(.32,.54,.53);
      float gold=smoothstep(.51,.89,pigment.r)*smoothstep(.14,.5,pigment.g-pigment.b);
      paint+=lantern*gold*vec3(.68,.32,.063)*smoothstep(55.,73.,radius);
      paint*=1.-.27*smoothstep(-.5,2.,distanceToEdge);
      diffuseColor.rgb=paint;
      `,
      );
  };
  // Shared low-poly stone beds, glazed coping and flower heads. Group by
  // geometry so the whole square only adds a few opaque draw calls.
  const transform = new T.Object3D();
  let seed = 735;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function batch(geometry, points, lit = true) {
    const mesh = new T.InstancedMesh(
      geometry,
      lit
        ? new T.MeshStandardMaterial({ flatShading: true })
        : new T.MeshBasicMaterial(),
      points.length,
    );
    points.forEach(([x, y, z, w, h, d, color, angle = 0], i) => {
      transform.position.set(x, y, z);
      transform.rotation.set(0, angle, 0);
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    parent.add(mesh);
    return mesh;
  }
  const stones = [],
    leaves = [],
    sparks = [];
  const monuments = [];
  const models = { guardian: sculpt(true), pillar: sculpt(false) };
  for (const { x, y: z, size: r, monument } of cityCover) {
    const layer = (y, w, h, col) =>
      stones.push([x, y, z, w * r, h, w * r, col]);
    layer(0.072, 1.04, 0.14, "#776374");
    layer(0.2, 0.98, 0.2, "#f7d497");
    layer(0.36, 0.93, 0.18, "#ca8859");
    layer(0.49, 1, 0.11, "#fce8ba");
    if (monument) {
      const obj = new T.Mesh(
        models[monument],
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 }),
      );
      obj.position.set(x, 0, z);
      obj.scale.set(r, 1, r);
      obj.rotation.y = -Math.sign(x) * 0.38;
      parent.add(obj);
      monuments.push(obj);
      continue;
    }
    layer(0.55, 0.88, 0.11, "#315d54");
    for (let j = 0; j < 28; j++) {
      const a = j * 2.4,
        q = r * (0.31 + 0.53 * rand()),
        xx = x + Math.cos(a) * q,
        zz = z + Math.sin(a) * q;
      const h = 0.18 + 0.19 * rand();
      leaves.push([
        xx,
        0.53 + h * 0.52,
        zz,
        h,
        h,
        h,
        j % 3 ? "#49916b" : "#86bc65",
        a,
      ]);
      leaves.push([
        xx,
        0.56 + h * 1.4,
        zz,
        0.125,
        0.098,
        0.125,
        ["#f66874", "#ffb5ab", "#fff0da", "#ffbb38"][j % 4],
        a,
      ]);
    }
    // The broad outer islands alternate between garden trees and lamps.
    if (r === 1.8 || r === 1.25) {
      layer(1, 0.26, 0.9, "#52546a");
      layer(2, 0.08, 2, "#333e4a");
      layer(2.69, 0.2, 0.1, "#feb643");
      layer(3.45, 0.32, 0.16, "#294f61");
      layer(3.59, 0.18, 0.15, "#da8345");
      sparks.push([x, 3.08, z, 0.29, 0.43, 0.29, "#ffea84"]);
    }
  }
  batch(new T.CylinderGeometry(1, 1, 1, 12), stones);
  batch(new T.DodecahedronGeometry(1), leaves);
  batch(new T.OctahedronGeometry(1), sparks, false);
  const petals = batch(
    new T.OctahedronGeometry(1),
    Array.from({ length: 700 }, () => [
      0,
      0,
      0,
      1,
      1,
      1,
      rand() < 0.5 ? "#ffb0ae" : "#fff0da",
    ]),
    false,
  );
  petals.frustumCulled = false;
  const seeds = Array.from({ length: petals.count }, () => [
    rand() * 126,
    rand() * 126,
    rand() * 6,
    rand(),
  ]);
  const rim = new T.Mesh(
    new T.RingGeometry(cityRadius - 0.14, cityRadius + 0.06, 192),
    new T.MeshBasicMaterial({ color: 0xffeaa2 }),
  );
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.036;
  parent.add(rim);
  return (time, night, color, cats, blend) => {
    // At this camera angle each metre above ground projects .775 m north.
    for (const obj of monuments) {
      const mat = obj.material;
      let alpha = 1;
      for (const cat of cats) {
        if (!cat.hp) continue;
        const dz = obj.position.z - cat.y;
        if (dz < 0) continue;
        const gap = Math.max(
          Math.abs(cat.x - obj.position.x) - obj.scale.x - 0.35,
          dz - 4.7,
        );
        alpha = Math.min(
          alpha,
          0.055 + 0.945 * T.MathUtils.smoothstep(gap, 0, 1.35),
        );
      }
      mat.opacity = Math.min(alpha, mat.opacity + 0.12 * blend);
      mat.transparent = true;
      mat.depthWrite = mat.opacity === 1;
    }
    dusk.value = night;
    stone.color.copy(color).multiplyScalar(0.68);
    seeds.forEach(([x, z, h, k], i) => {
      transform.position.set(
        ((x + time * 0.8) % 126) - 63,
        0.1 + ((h + time * (0.32 + k * 0.18)) % 6),
        z - 63 + Math.sin(time + k * 20) * 0.8,
      );
      transform.rotation.set(time * 1.5 + h, time * 0.8 + z, time + k * 12);
      transform.scale.set(0.12, 0.024, 0.059);
      transform.updateMatrix();
      petals.setMatrixAt(i, transform.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  };
}

// Bake the carvings into one shared mesh per silhouette.
function sculpt(guardian) {
  const pos = [],
    norm = [],
    colors = [];
  const cream = 0xffe6b7,
    shade = 0xc69876,
    gold = 0xffb53c,
    jade = 0x208889,
    ink = 0x293750,
    pearl = 0xfff3d9;
  const orb = new T.SphereGeometry(1, 16, 10),
    shaft = new T.CylinderGeometry(1, 1, 1, 16),
    gem = new T.OctahedronGeometry(1),
    spike = new T.ConeGeometry(1, 1, 8);
  const piece = (geo, col, x, y, z, w, h, d, rz = 0, rx = 0) => {
    const shape = geo
      .clone()
      .scale(w, h, d)
      .rotateX(rx)
      .rotateZ(rz)
      .translate(x, y, z);
    const { position, normal } = shape.attributes,
      c = new T.Color(col);
    for (let i = 0; i < (shape.index?.count ?? position.count); i++) {
      const j = shape.index ? shape.index.getX(i) : i;
      pos.push(position.getX(j), position.getY(j), position.getZ(j));
      norm.push(normal.getX(j), normal.getY(j), normal.getZ(j));
      colors.push(c.r, c.g, c.b);
    }
    shape.dispose();
  };
  const disk = (y, r, h, col) => piece(shaft, col, 0, y, 0, r, h, r);
  disk(0.65, 0.84, 0.28, shade);
  disk(0.86, 0.8, 0.23, jade);
  disk(1, 0.87, 0.09, gold);
  disk(1.13, 0.91, 0.17, cream);
  if (guardian) {
    // A pair of folded wings, curled paws and a little sun diadem.
    piece(orb, cream, 0, 2.13, -0.1, 0.62, 1.2, 0.55);
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        piece(
          orb,
          j === 0 ? gold : pearl,
          sign * (0.65 + j * 0.11),
          2.48 - j * 0.19,
          -0.19,
          0.135,
          0.97 - j * 0.16,
          0.18,
          -sign * 0.62,
        );
      piece(orb, shade, sign * 0.43, 1.64, 0, 0.29, 0.45, 0.39);
      piece(orb, pearl, sign * 0.225, 1.96, 0.36, 0.175, 0.74, 0.195);
      piece(orb, cream, sign * 0.23, 1.38, 0.5, 0.21, 0.2, 0.235);
      piece(
        spike,
        cream,
        sign * 0.49,
        4.04,
        0.04,
        0.315,
        1.18,
        0.31,
        -sign * 0.31,
      );
      piece(
        spike,
        shade,
        sign * 0.5,
        4.11,
        0.165,
        0.195,
        0.76,
        0.19,
        -sign * 0.31,
      );
    }
    disk(2.64, 0.58, 0.29, jade);
    disk(2.52, 0.58, 0.08, gold);
    piece(gem, gold, 0, 2.53, 0.59, 0.22, 0.37, 0.14);
    piece(gem, 0x5fffdc, 0, 2.53, 0.665, 0.135, 0.25, 0.12);
    piece(orb, cream, 0, 3.45, 0.045, 0.753, 0.92, 0.635);
    for (const sign of [-1, 1]) {
      piece(
        orb,
        ink,
        sign * 0.313,
        3.63,
        0.612,
        0.055,
        0.164,
        0.038,
        -sign * 0.23,
      );
      piece(orb, pearl, sign * 0.122, 3.36, 0.64, 0.152, 0.146, 0.089);
    }
    piece(gem, ink, 0, 3.46, 0.743, 0.071, 0.06, 0.044);
    disk(4.21, 0.43, 0.105, gold);
    for (let k = -2; k <= 2; k++)
      piece(
        gem,
        gold,
        k * 0.152,
        4.39 - 0.07 * Math.abs(k),
        0.29 - 0.039 * k * k,
        0.115,
        0.425 - 0.074 * Math.abs(k),
        0.083,
        -k * 0.24,
      );
    piece(gem, jade, 0, 4.38, 0.35, 0.082, 0.174, 0.062);
  } else {
    disk(2.67, 0.5, 2.96, cream);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      piece(
        shaft,
        pearl,
        Math.cos(a) * 0.49,
        2.7,
        Math.sin(a) * 0.49,
        0.058,
        2.62,
        0.058,
      );
    }
    for (const y of [1.38, 4.01]) {
      disk(y, 0.6, 0.11, gold);
      disk(y + 0.12, 0.57, 0.14, jade);
    }
    disk(4.26, 0.67, 0.18, shade);
    disk(4.4, 0.78, 0.17, cream);
    disk(4.53, 0.64, 0.11, gold);
    disk(4.63, 0.48, 0.1, ink);
    piece(gem, 0x38cfbc, 0, 5.13, 0, 0.36, 0.73, 0.36);
    for (let j = 0; j < 4; j++)
      piece(
        spike,
        gold,
        Math.sin(j * 1.57) * 0.38,
        4.87,
        Math.cos(j * 1.57) * 0.38,
        0.105,
        0.59,
        0.105,
      );
  }
  const mesh = new T.BufferGeometry();
  for (const [key, data] of Object.entries({
    position: pos,
    normal: norm,
    color: colors,
  }))
    mesh.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  return mesh;
}
