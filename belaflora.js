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
  for (const { x, y: z, size: r } of cityCover) {
    const layer = (y, w, h, col) =>
      stones.push([x, y, z, w * r, h, w * r, col]);
    layer(0.072, 1.04, 0.14, "#776374");
    layer(0.2, 0.98, 0.2, "#f7d497");
    layer(0.36, 0.93, 0.18, "#ca8859");
    layer(0.49, 1, 0.11, "#fce8ba");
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
  return (time, night, color) => {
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
