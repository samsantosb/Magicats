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
  const paving = new T.TextureLoader().load("/calcada.webp");
  paving.wrapS = paving.wrapT = T.MirroredRepeatWrapping;
  paving.colorSpace = T.SRGBColorSpace;
  const garden = new T.TextureLoader().load("/jardim.webp");
  garden.colorSpace = T.SRGBColorSpace;
  garden.anisotropy = 4;
  const dusk = { value: 0 };
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.drift = breeze;
    shader.uniforms.gardenAtlas = { value: garden };
    shader.uniforms.paving = { value: paving };
    shader.uniforms.lantern = dusk;
    shader.fragmentShader =
      `
      uniform float drift,lantern;uniform sampler2D paving,gardenAtlas;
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
      float fleck=sin(p.x*2.3+sin(3.1*p.y+drift))+sin(p.y*2.6+cos(2.7*p.x-drift*.65));
      float sun=smoothstep(-1.25,1.38,cloud+fleck*.27);
      vec3 paint=diffuseColor.rgb;
      // Inlaid radial stonework around the old compass and broad paved lanes.
      vec2 floorUV=p/vec2(20.,23.)+vec2(.32,.11);
      vec3 cobble=texture2D(paving,floorUV).rgb;
      float street=1.-smoothstep(3.55,4.45,min(abs(p.x),abs(p.y)));
      float garden=smoothstep(19.,29.,radius)*(1.-street);
      vec3 stoneInk=cobble*vec3(.75,.81,.88);
      float outdoors=(1.-smoothstep(59.,64.,radius));
      float weight=.16+.45*smoothstep(16.,30.,radius)+street*.13;
      paint=mix(paint,stoneInk*diffuse,weight*outdoors);
      // The inlaid sun is painted at a higher resolution than the skyline.
      vec2 disk=(vec2(939.,947.)+p*24.)/1254.;
      vec3 seal=texture2D(gardenAtlas,clamp(disk,vec2(.504),vec2(.998))).rgb;
      float stoneBand=smoothstep(10.,12.,radius)*(1.-smoothstep(14.,18.,radius));
      paint=mix(paint,stoneInk*diffuse,stoneBand*.79);
      paint=mix(paint,(seal*.81+stoneInk*.23)*diffuse,1.-smoothstep(11.33,11.47,radius));
      paint*=mix(vec3(.70,.81,1.03),vec3(1.18,1.075,.92),sun);
      paint+=vec3(.074,.058,.026)*smoothstep(1.75,2.11,cloud+fleck*.59)*(1.-lantern);
      paint*=1.+.095*(grain(floor(p*28.))-.5);
      float trim=abs(min(abs(p.x),abs(p.y))-4.);
      float edge=(1.-smoothstep(.03,.11,abs(trim-.19)))*smoothstep(22.,25.,radius)*outdoors;
      paint=mix(paint,diffuse*vec3(.39,.27,.18),.56*edge);
      paint*=1.-garden*.045;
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
  const townLife = streets(parent, breeze, dusk, garden);
  const transform = new T.Object3D();
  let seed = 735;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const petals = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    480,
  );
  for (let i = 0; i < petals.count; i++)
    petals.setColorAt(i, new T.Color(rand() < 0.5 ? "#ffadab" : "#fff2cb"));
  parent.add(petals);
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
    dusk.value = night;
    townLife(time, night, color, cats, blend);
    stone.color
      .copy(color)
      .lerp(new T.Color(1, 0.99, 0.97), 0.2 * (1 - night))
      .multiplyScalar(0.73);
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

// Hand-painted city atlas. Bounds in source pixels, width relative to the
// collision diameter, and the point where the base meets the pavement.
const frames = {
  pillar: [119, 1, 305, 401, 1.16, 0.113],
  fountain: [421, 4, 819, 404, 1.09, 0.19],
  guardian: [892, 7, 1174, 402, 1.16, 0.13],
  bench: [10, 405, 406, 793, 1.21, 0.15],
  fruit: [425, 420, 811, 790, 1.19, 0.15],
  flowers: [850, 411, 1240, 789, 1.26, 0.15],
  cherry: [1, 805, 405, 1240, 1.62, 0.111],
  bakery: [426, 800, 820, 1230, 1.21, 0.11],
  tower: [875, 794, 1222, 1235, 1.13, 0.1],
};
function streets(parent, breeze, dusk, garden) {
  const atlas = new T.TextureLoader().load("/praca.webp");
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  const displays = [],
    shadows = [],
    chimneys = [],
    wells = [];
  const plane = new T.PlaneGeometry(1, 1);
  const warm = new T.Color(1, 0.98, 0.95);
  function add(x, z, r, key) {
    const [l, t, right, b, m, heel] = frames[key];
    const width = 2 * r * m,
      height = (width * (b - t)) / (right - l);
    const flip = x > 0;
    const mat = new T.MeshBasicMaterial({
      map: atlas,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new T.Mesh(plane, mat);
    sprite.scale.set(width, height, 1);
    sprite.rotation.x = -Math.atan2(19.35, 15);
    const offset = (0.5 - heel) * height;
    // Move towards the camera along its optical axis so the toes of the
    // illustration clear the pavement without changing the projected pivot.
    const clearance = height * heel * 0.81 + 0.08;
    sprite.position.set(
      x,
      offset * 0.613 + clearance * 0.79,
      z - offset * 0.79 + clearance * 0.613,
    );
    const region = new T.Vector4(
      (flip ? right : l) / 1254,
      1 - b / 1254,
      ((flip ? -1 : 1) * (right - l)) / 1254,
      (b - t) / 1254,
    );
    const style = new T.Vector4(
      key === "fountain" ? 1 : 0,
      key === "cherry" ? 1 : 0,
      key === "pillar" ? 1 : 0,
      x * 7 + z,
    );
    const light = new T.Vector3(
      ...({
        bench: [0.41, 0.72, 1],
        fruit: [0.895, 0.54, 1],
        bakery: [0.3, 0.62, 1],
        tower: [0.51, 0.49, 1],
        pillar: [0.51, 0.861, 0.75],
        guardian: [0.38, 0.606, 0.42],
      }[key] || [0, 0, 0]),
    );
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        clock: breeze,
        darkness: dusk,
        region: { value: region },
        style: { value: style },
        lamp: { value: light },
      });
      shader.fragmentShader =
        "uniform float clock,darkness;uniform vec4 region,style;uniform vec3 lamp;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
        vec2 uv=vMapUv;
        float time=clock+style.w;
        uv.x+=style.y*.009*uv.y*uv.y*sin(time*1.3+uv.y*5.);
        vec4 tex=texture2D(map,region.xy+region.zw*uv);
        if(tex.a<.09)discard;
        diffuseColor*=tex;
        if(style.x>.5){
          // Three falling streams and ripples over the lily pool.
          float pool=smoothstep(.025,.23,tex.g-tex.r)*smoothstep(.02,.14,tex.b-tex.r);
          float d=length((uv-vec2(.5,.425))*vec2(1.,1.8));
          float ripple=sin(117.*d-clock*4.+sin(29.*uv.x+clock));
          float cascades=min(abs(uv.x-.501),abs(abs(uv.x-.501)-.204));
          float jet=(1.-smoothstep(.004,.016,cascades)) * smoothstep(.38,.47,uv.y)*(1.-smoothstep(.63,.69,uv.y));
          float bead=sin(uv.y*92.+clock*15.+sin(uv.x*41.));
          diffuseColor.rgb+=vec3(.14,.57,.69)*pool*(.24+.45*smoothstep(.68,1.,ripple));
          diffuseColor.rgb+=vec3(.77,.97,1.)*jet*(.52+.36*bead);
        }
        float lampD=length(uv-lamp.xy);
        float glow=exp(-12.*lampD)*lamp.z*(.87+.13*sin(3.1*time));
        float windowGlow=smoothstep(.46,.86,tex.r)*smoothstep(.27,.48,tex.g-tex.b);
        diffuseColor.rgb+=vec3(1.,.62,.17)*(glow*(.7+darkness*2.)+windowGlow*darkness*.77);
        diffuseColor.rgb+=vec3(.2,.88,1.)*style.z*glow*(.9+sin(time*2.));
      `,
        );
    };
    parent.add(sprite);
    displays.push({ x, z, sprite, width, height, heel, r, key });
    shadows.push([x - r * 0.16, z + r * 0.19, r * 3.33, r * 2.45]);
    if (key === "bakery")
      chimneys.push([x + (flip ? -1 : 1) * width * 0.19, z, height * 0.85]);
    if (key === "fountain") wells.push([x, z]);
  }
  for (const { x, y: z, size: r, monument: k } of cityCover) {
    add(
      x,
      z,
      r,
      k === "market"
        ? x * z < 0
          ? "fruit"
          : "flowers"
        : k === "shop"
          ? x * z > 0
            ? "bakery"
            : "tower"
          : k,
    );
  }
  // The outer neighbourhood sits beyond the combat boundary.
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18 + 0.052;
    const rad = 68 + 2 * Math.sin(i * 2);
    add(
      Math.cos(a) * rad,
      Math.sin(a) * rad,
      3.75 + (i % 3) * 0.45,
      ["bakery", "tower", "cherry", "bakery", "cherry", "tower"][i % 6],
    );
  }
  const sm = new T.MeshBasicMaterial({
    color: 0x251935,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  sm.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 pos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n pos=position.xy;",
      );
    shader.fragmentShader =
      "varying vec2 pos;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        "diffuseColor.a*=1.-smoothstep(.17,.5,length(pos));\n#include <opaque_fragment>",
      );
  };
  const sh = new T.InstancedMesh(plane, sm, shadows.length);
  const matrix = new T.Object3D();
  shadows.forEach(([x, z, w, h], i) => {
    matrix.position.set(x, 0.024, z);
    matrix.rotation.x = -Math.PI / 2;
    matrix.scale.set(w, h, 1);
    matrix.updateMatrix();
    sh.setMatrixAt(i, matrix.matrix);
  });
  sh.renderOrder = -3;
  parent.add(sh);
  const streamers = festival(parent, breeze, dusk);
  const gardens = plantGardens(parent, garden, displays);
  const animate = neighbours(parent, chimneys, wells);
  return (time, night, color, cats, blend) => {
    for (const { sprite, x, z, width, height, heel } of displays) {
      const mat = sprite.material;
      let alpha = 1;
      for (const cat of cats) {
        if (!cat.hp) continue;
        const dz = (z - cat.y) * 0.79;
        if (dz < -heel * height) continue;
        const gap = Math.max(
          Math.abs(cat.x - x) - width * 0.48,
          dz - height * (1 - heel),
        );
        alpha = Math.min(
          alpha,
          0.12 + 0.88 * T.MathUtils.smoothstep(gap, 0, 1.44),
        );
      }
      mat.opacity = Math.min(alpha, mat.opacity + 0.12 * blend);
      mat.color.copy(color).lerp(warm, 0.28 - 0.1 * night);
    }
    animate(time, night, cats);
    streamers(cats, blend);
    gardens(time, night, cats, color);
  };
}

// Flight and chimney smoke only affect the scenery, never rollback state.
function neighbours(parent, chimneys, wells) {
  const puff = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0xfff3dd,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
    chimneys.length * 5,
  );
  const birds = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 5),
    new T.MeshBasicMaterial(),
    wells.length * 3 * 5,
  );
  const transform = new T.Object3D();
  for (const mesh of [puff, birds]) {
    parent.add(mesh);
    mesh.frustumCulled = false;
  }
  function put(mesh, i, x, y, z, w, h, d, tilt = 0, turn = 0) {
    transform.position.set(x, y, z);
    transform.rotation.set(0, turn, tilt, "YXZ");
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
  }
  const flock = wells.flatMap(([x, z]) =>
    [0, 1, 2].map((j) => ({ x, z, j, flee: 0 })),
  );
  for (let i = 0; i < birds.count; i++)
    birds.setColorAt(
      i,
      new T.Color([0xccc8cd, 0x5c6379, 0xff994d, 0xfffcef, 0xfffcef][i % 5]),
    );
  return (t, night, cats) => {
    chimneys.forEach(([x, z, h], i) => {
      for (let j = 0; j < 5; j++) {
        const a = (t * 0.28 + j * 0.2 + i * 0.31) % 1,
          r = 0.38 * Math.sin(a * Math.PI);
        put(
          puff,
          i * 5 + j,
          x + 2.2 * a * a + 0.2 * Math.sin(7 * a + i),
          h * 0.613 + a * 3,
          z - h * 0.79 - a,
          r * 1.6,
          r,
          r,
        );
      }
    });
    puff.instanceMatrix.needsUpdate = true;
    flock.forEach((bird, i) => {
      const { x, z, j } = bird;
      const a = i * 2.41 + t * 0.15 + 0.18 * Math.sin(t + i);
      const bx = x + (3.45 + j * 0.46) * Math.cos(a),
        bz = z + (3.45 + j * 0.46) * Math.sin(a);
      const close = cats.some(
        (c) => c.hp && Math.hypot(c.x - bx, c.y - bz) < 4,
      );
      if (close && bird.flee < t) bird.flee = t + 4.5;
      const f = Math.max(0, 1 - (bird.flee - t) / 4.5);
      const flight = Math.sin(Math.PI * Math.min(1, f)),
        heading = -a;
      const px = bx + flight * 5 * Math.sin(heading + f * 3),
        pz = bz + flight * 5 * Math.cos(heading + f * 3);
      const y = 0.19 + flight * 4 + 0.045 * Math.abs(Math.sin(t * 6 + i));
      put(birds, i * 5, px, y, pz, 0.146, 0.14, 0.265, 0, heading);
      for (let k = 1; k <= 2; k++) {
        const d = k === 1 ? 0.18 : 0.32,
          r = k === 1 ? 0.114 : 0.053;
        put(
          birds,
          i * 5 + k,
          px + d * Math.sin(heading),
          y + 0.105,
          pz + d * Math.cos(heading),
          r,
          r,
          r,
          0,
          heading,
        );
      }
      for (const side of [-1, 1]) {
        const flap = flight > 0.04 ? Math.sin(t * 18 + i) * 0.91 : 0.1;
        const w = flight > 0.04 ? 0.287 : 0.093,
          d = side * (0.083 + w * Math.cos(flap));
        put(
          birds,
          i * 5 + (side > 0 ? 3 : 4),
          px + d * Math.cos(heading),
          y + w * Math.sin(flap),
          pz - d * Math.sin(heading),
          w,
          0.052,
          0.127,
          side * flap,
          heading,
        );
      }
    });
    birds.instanceMatrix.needsUpdate = true;
    birds.material.color.setScalar(1 - night * 0.58);
  };
}

function plantGardens(parent, atlas, displays) {
  function tile(x, y, width, height) {
    const shape = new T.PlaneGeometry(1, 1);
    const uv = shape.attributes.uv;
    for (let i = 0; i < 4; i++)
      uv.setXY(
        i,
        (x + width * uv.getX(i)) / 1254,
        1 - (y + height * (1 - uv.getY(i))) / 1254,
      );
    return shape;
  }
  const mat = new T.MeshBasicMaterial({
    map: atlas,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.56,
  });
  const lawns = new T.InstancedMesh(
    tile(3, 4, 617, 595),
    mat,
    displays.length * 2,
  );
  let n = 0;
  const p = new T.Object3D();
  const visitors = [];
  const kitten = tile(627, 642, 619, 591),
    baker = tile(7, 647, 598, 550);
  const gold = new T.Color(1, 0.95, 0.85);
  const lampSpots = [];
  for (const { x, z, r, key, sprite } of displays) {
    const lush = key === "cherry" || key === "tower" || key === "bakery";
    const size =
      r *
      (lush
        ? 4.55
        : key === "fountain"
          ? 2.44
          : key === "pillar"
            ? 2.85
            : 3.35);
    p.position.set(x, 0.018, z);
    p.rotation.set(-Math.PI / 2, 0, x + z);
    p.scale.set(size, size * 0.92, 1);
    p.updateMatrix();
    lawns.setMatrixAt(n++, p.matrix);
    if (lush) {
      p.position.set(x - 1.3 * r, 0.019, z + 0.28 * r);
      p.scale.set(size * 0.55, size * 0.44, 1);
      p.updateMatrix();
      lawns.setMatrixAt(n++, p.matrix);
    }
    if (
      key === "bench" ||
      key === "fruit" ||
      key === "bakery" ||
      key === "tower"
    )
      lampSpots.push([x, z, r]);
    const nap = key === "bench";
    if (!nap && key !== "fruit" && key !== "flowers") continue;
    if (nap && x * z < 0) continue;
    const cat = new T.Mesh(
      nap ? kitten : baker,
      new T.MeshBasicMaterial({
        map: atlas,
        transparent: true,
        alphaTest: 0.42,
        depthWrite: false,
      }),
    );
    cat.rotation.x = -Math.atan2(19.35, 15);
    cat.renderOrder = 1;
    parent.add(cat);
    visitors.push({ cat, x, z, r, nap, sprite });
  }
  lawns.count = n;
  lawns.renderOrder = -5;
  parent.add(lawns);
  const light = new T.MeshBasicMaterial({
    color: 0xff942f,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  light.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 spot;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n spot=position.xy;",
      );
    shader.fragmentShader =
      "varying vec2 spot;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        "diffuseColor.a*=pow(max(0.,1.-length(spot)*2.),2.);\n#include <opaque_fragment>",
      );
  };
  const pools = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    light,
    lampSpots.length,
  );
  lampSpots.forEach(([x, z, r], i) => {
    p.position.set(x, 0.028, z + r * 0.55);
    p.rotation.set(-Math.PI / 2, 0, 0);
    p.scale.set(7 * r, 6 * r, 1);
    p.updateMatrix();
    pools.setMatrixAt(i, p.matrix);
  });
  pools.renderOrder = -2;
  parent.add(pools);
  return (t, night, cats, color) => {
    light.opacity = 0.08 + night * 0.69;
    mat.color.copy(color).lerp(gold, 0.22).multiplyScalar(0.74);
    visitors.forEach(({ cat, x, z, r, nap, sprite }) => {
      const a = t * 0.62 + x,
        walk = Math.sin(a);
      const px = nap ? x - 0.64 * Math.sign(x) : x + walk * 2.9;
      const pz = nap ? z + 0.92 : z + r + 0.58;
      cat.position.set(
        px,
        nap ? 0.52 : 0.65 + 0.064 * Math.abs(Math.sin(t * 8)),
        pz,
      );
      cat.scale.set(
        nap ? 1.26 : Math.cos(a) > 0 ? 1.52 : -1.52,
        nap ? 1.17 + 0.032 * Math.sin(t * 3) : 1.37,
        1,
      );
      cat.material.color.copy(sprite.material.color);
      cat.material.opacity = cats.some(
        (c) => c.hp && Math.hypot(c.x - px, c.y - pz) < 2.5,
      )
        ? 0.14
        : sprite.material.opacity;
    });
  };
}

// Festival cords are decorative. Each hangs between two solid landmarks.
function festival(parent, clock, dusk) {
  const strings = [];
  const pattern = new T.CanvasTexture(document.createElement("canvas"));
  const sheet = pattern.image;
  sheet.width = 1024;
  sheet.height = 192;
  const g = sheet.getContext("2d");
  g.fillStyle = "#623e32";
  g.fillRect(0, 12, 1024, 7);
  g.fillStyle = "#ffd38a";
  g.fillRect(0, 12, 1024, 2);
  for (let j = 0; j < 8; j++) {
    const x = 64 + j * 128;
    if (j % 2) {
      g.fillStyle = "#82472d";
      g.fillRect(x - 7, 15, 14, 29);
      g.fillStyle = "#f4a24f";
      g.beginPath();
      g.ellipse(x, 68, 27, 33, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#fff5b6";
      g.beginPath();
      g.ellipse(x, 66, 21, 29, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#ab4b2a";
      g.fillRect(x - 12, 97, 24, 6);
      g.fillStyle = "#ffaf4c";
      g.fillRect(x - 4, 102, 8, 14);
    } else {
      g.beginPath();
      g.moveTo(x - 52, 18);
      g.lineTo(x + 52, 18);
      g.lineTo(x, 152);
      g.closePath();
      g.fillStyle = ["#cb4b48", "#198982", "#f0a646", "#6079a1"][j / 2];
      g.fill();
      g.strokeStyle = "#ffdb94";
      g.lineWidth = 5;
      g.stroke();
      g.fillStyle = "#fff0bf";
      g.beginPath();
      g.moveTo(x, 35);
      g.lineTo(x + 13, 60);
      g.lineTo(x, 88);
      g.lineTo(x - 13, 60);
      g.fill();
    }
  }
  pattern.colorSpace = T.SRGBColorSpace;
  const ribbon = new T.PlaneGeometry(1, 1, 48, 3);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      for (const [ax, az, h, bx, bz, k] of [
        [31, 26, 5.6, 43, 23, 3.6],
        [6, 29, 3.2, 14, 26, 3],
        [35, 5, 3.6, 40, 9, 4.9],
        [18, 5, 3, 22, 13, 3.2],
      ]) {
        const span = new T.Vector3((bx - ax) * sx, k - h, (bz - az) * sz);
        const m = new T.MeshBasicMaterial({
          map: pattern,
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        });
        m.forceSinglePass = true;
        m.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, {
            span: { value: span },
            clock,
            dusk,
          });
          shader.vertexShader =
            "uniform vec3 span;uniform float clock;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              `
          vec3 transformed=span*position.x;
          float sag=1.-4.*position.x*position.x;
          float flutter=sin(position.x*15.+clock*2.8+span.z);
          transformed.y-=sag*(.76+.06*flutter);
          transformed+=vec3(.13*flutter,-.86,.74+.19*flutter)*(.5-position.y);
        `,
            );
          shader.fragmentShader =
            "uniform float dusk;\n" +
            shader.fragmentShader.replace(
              "#include <map_fragment>",
              `#include <map_fragment>
          vec3 ink=diffuseColor.rgb;
          diffuseColor.rgb=mix(ink,ink*vec3(.54,.58,.79),dusk)+smoothstep(.67,.92,ink.g)*dusk*vec3(1.55,.95,.22);`,
            );
        };
        const cord = new T.Mesh(ribbon, m);
        cord.position.set(
          (sx * (ax + bx)) / 2,
          (h + k) / 2,
          (sz * (az + bz)) / 2,
        );
        cord.frustumCulled = false;
        parent.add(cord);
        strings.push({ cord, span });
      }
    }
  return (cats, blend) => {
    for (const { cord, span } of strings) {
      const pos = cord.position,
        mat = cord.material;
      const near = cats.some(
        (c) =>
          c.hp &&
          Math.abs(c.x - pos.x) < Math.abs(span.x) / 2 + 1 &&
          Math.abs(c.y - pos.z + (pos.y - 2) * 0.775) <
            Math.abs(span.z) / 2 + 1.9,
      );
      mat.opacity = near ? 0.085 : Math.min(1, mat.opacity + 0.11 * blend);
    }
  };
}
