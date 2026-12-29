// The stage: a small 3D world with toon light and black ink outlines, in which people stand as flat cards that always face
// the camera. One stage draws one canvas; draw(state) gives the same picture for the same state, in any order of frames.
import * as THREE from "three";
import { fxCloud } from "./effects.js";
import { cameraAt, actorCard } from "./framing.js";
import { effectCard } from "./effectCards.js";
import { LIGHTS, MOODS } from "./light.js";
import * as paint from "./paint.js";
import { Pen } from "./pen.js";
import { PLACES } from "./places/index.js";
import { createToolkit } from "./toolkit.js";

const rad = (a) => (a * Math.PI) / 180;
const CARD = { width: 1200, height: 2000, metres: 2.25 }; // 600 x 1000 units, drawn at twice the size

// normal and distance of everything, from which the ink lines are found; cards write no normal and get no line from the world
const depthMaterial = () =>
  new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
    side: THREE.DoubleSide,
  });
const cardDepthMaterial = (map) =>
  new THREE.ShaderMaterial({
    uniforms: { map: { value: map } },
    vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
    side: THREE.DoubleSide,
  });
const INK_SHADER = `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig; uniform vec3 lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;   // people are never outlined by the world's ink
      if (card) ds = 1e4;              // sky
      vec3 ns = s.rgb*2.-1.;
      vec4 s2 = texture2D(nd, uv-o); float d2 = s2.a; if (dot(s2.rgb,s2.rgb) < .01) d2 = d2 > 0. ? d : 1e4;
      e = max(e, smoothstep(.003, .01, 1. - .5*d*(1./ds + 1./d2)));                          // a jump in distance, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);     // a crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = mix(texture2D(col, vUv).rgb, vec3(.012,.01,.014), edgeAt(vUv, px));
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = (vUv-.5)*vec2(1.,.75); c *= 1. - vig*dot(q, q)*2.2;
    gl_FragColor = linearToOutputTexel(vec4(c,1.)); }`;

/** canvas, size in pixels, the names of the places the film uses, words for the signs, and people by name */
export const createStage = ({ canvas, width, height, places, signs, people }) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.08, 1500);

  // ----- materials and helpers the places are built with -----
  const steps = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]), 2, 1);
  steps.minFilter = steps.magFilter = THREE.NearestFilter;
  steps.needsUpdate = true;
  const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: steps, ...o });
  const texM = (c, u = 1, v = 1, color = "#ffffff") => toon({ map: paint.tex(c, u, v), color });
  const materials = { roof: texM(paint.roof(9), 2, 2), trunk: toon({ color: "#6a4a32" }), cypress: toon({ color: "#3f6b36" }), pine: toon({ color: "#5c8a3c" }), bush: toon({ color: "#6c9a42" }) };
  const add = (geometry, material, x = 0, y = 0, z = 0, parent = scene, o = {}) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = o.cast ?? true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const canvasTex = (w, h, fn) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    fn(g, c);
    const t = paint.tex(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.userData = { g, c };
    return t;
  };
  const flat = (map, o = {}) => toon({ map, ...o });

  // ----- sky, light, land -----
  const skyValues = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1200, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyValues,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 top, low, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
        void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(low, top, pow(h, .55)); if(vP.y<0.) c = low;
          float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
          gl_FragColor = vec4(c,1.); }`,
    }),
  );
  sky.userData.noInk = true;
  scene.add(sky);
  const skyLight = new THREE.HemisphereLight("#ffffff", "#ffffff", 1);
  const sun = new THREE.DirectionalLight("#ffffff", 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2;
  scene.add(skyLight, sun, sun.target);
  scene.fog = new THREE.Fog("#ffffff", 40, 600);

  const land = new THREE.Group();
  scene.add(land);
  const quiet = { cast: false };
  add(new THREE.PlaneGeometry(2400, 2400), texM(paint.grass(6), 500, 500), 0, -0.01, 0, land, quiet).rotation.x = -Math.PI / 2;
  const r = paint.rng(44);
  const hills = [toon({ color: "#7aa64c" }), toon({ color: "#86ad60" })];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + r() * 0.2;
    const d = 170 + r() * 150;
    add(new THREE.SphereGeometry(40 + r() * 40, 20, 10), hills[i % 2], Math.cos(a) * d, -12, Math.sin(a) * d, land, quiet).scale.y = 0.5 + r() * 0.3;
  }
  const [rock, snow] = [toon({ color: "#8fa7b8" }), toon({ color: "#f4f6fa" })];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + r() * 0.2;
    const d = 520 + r() * 200;
    const h = 120 + r() * 120;
    const w = 110 + r() * 70;
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    add(new THREE.ConeGeometry(w, h, 7), rock, x, h / 2 - 5, z, land, quiet);
    add(new THREE.ConeGeometry(w * 0.3, h * 0.3, 7), snow, x, h * 0.86 - 5, z, land, quiet);
  }
  const clouds = new THREE.Group();
  scene.add(clouds);
  const rc = paint.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement("canvas");
    c.width = 600;
    c.height = 400;
    const pen = new Pen(c.getContext("2d"));
    pen.ol = 0;
    pen.g.translate(300, 200);
    pen.g.scale(1.4, 1.2);
    pen.g.translate(-300, -200);
    fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: paint.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = rc() * Math.PI * 2;
    const d = 650 + rc() * 250;
    m.position.set(Math.cos(a) * d, 120 + rc() * 160, Math.sin(a) * d);
    m.scale.setScalar(160 + rc() * 140);
    m.userData.noInk = true;
    m.renderOrder = -1;
    clouds.add(m);
  }

  // ----- places -----
  const kit = createToolkit({ add, toon, flat, canvasTex, texM, materials, signs });
  const built = {};
  for (const name of new Set(places)) {
    const group = new THREE.Group();
    const animations = [];
    scene.add(group);
    PLACES[name].build(kit, group, (fn) => animations.push(fn));
    built[name] = { group, animations, ...PLACES[name] };
  }
  const showPlace = (shot, f) => {
    for (const name in built) built[name].group.visible = name === shot.place;
    const p = built[shot.place];
    land.visible = p.outdoors && !p.ownGround;
    clouds.visible = p.outdoors && !(shot.night > 0.5);
    for (const [m, day, night] of kit.dayNights) m.color.copy(day).lerp(night, shot.night);
    for (const fn of p.animations) fn(shot, f);
  };

  // ----- cards -----
  const cardGeometry = new THREE.PlaneGeometry(CARD.metres * 0.6, CARD.metres);
  cardGeometry.translate(0, CARD.metres / 2 - CARD.metres * 0.025, 0);
  const spot = paint.tex(paint.radial("20,14,30", 0.6));
  const newCard = () => {
    const c = document.createElement("canvas");
    c.width = CARD.width;
    c.height = CARD.height;
    const g = c.getContext("2d");
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const mesh = new THREE.Mesh(cardGeometry, new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide }));
    mesh.userData.depth = cardDepthMaterial(texture);
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texture, alphaTest: 0.5 });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2;
    blob.userData.noInk = true;
    blob.renderOrder = 1;
    scene.add(mesh, blob);
    let drawn = "";
    const draw = (key, fn) => {
      if (key === drawn) return;
      drawn = key;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, CARD.width, CARD.height);
      g.setTransform(CARD.width / 600, 0, 0, CARD.height / 1000, 0, 0);
      fn(new Pen(g));
      texture.needsUpdate = true;
    };
    return { mesh, blob, draw };
  };
  const cards = [];
  const showCards = (list, tint) => {
    for (const c of cards) c.mesh.visible = c.blob.visible = false;
    list.forEach((a, i) => {
      const c = (cards[i] ??= newCard());
      c.draw(a.key, a.draw);
      const s = a.scale ?? 1;
      c.mesh.visible = true;
      c.mesh.position.set(a.x, a.y, a.z);
      c.mesh.scale.setScalar(s);
      c.mesh.rotation.set(0, Math.atan2(camera.position.x - a.x, camera.position.z - a.z), 0);
      c.mesh.material.color.set(a.effect ? "#ffffff" : tint);
      c.mesh.castShadow = !a.effect;
      c.mesh.renderOrder = a.effect ? 3 : 2;
      c.blob.visible = !a.effect;
      c.blob.position.set(a.x, 0.02, a.z);
      c.blob.scale.set(0.95 * s, 0.6 * s, 1);
    });
  };

  // ----- the two passes and the ink -----
  const colour = new THREE.WebGLRenderTarget(width, height, { samples: 4, type: THREE.HalfFloatType });
  const depth = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const worldDepth = depthMaterial();
  const ink = {
    col: { value: colour.texture },
    nd: { value: depth.texture },
    res: { value: new THREE.Vector2(width, height) },
    px: { value: (2.5 * Math.min(width, height)) / 1080 },
    sat: { value: 1 },
    vig: { value: 0 },
    lift: { value: new THREE.Color() },
    gain: { value: new THREE.Color() },
  };
  const inkScene = new THREE.Scene();
  inkScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: ink, toneMapped: false, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: INK_SHADER })));
  const inkCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const withDepthMaterials = (fn) => {
    const undo = [];
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const { material, visible } = o;
      undo.push(() => Object.assign(o, { material, visible }));
      if (o.userData.noInk) o.visible = false;
      else o.material = o.userData.depth ?? worldDepth;
    });
    fn();
    for (const u of undo) u();
  };

  const setLight = (L, look) => {
    skyLight.color.set(L.sky);
    skyLight.groundColor.set(L.ground);
    skyLight.intensity = L.skyLight;
    sun.color.set(L.sun);
    sun.intensity = L.sunLight;
    Object.assign(scene.fog, { near: L.fogNear, far: L.fogFar }).color.set(L.fog);
    skyValues.top.value.set(L.skyTop);
    skyValues.low.value.set(L.skyLow);
    skyValues.sunCol.value.set(L.sunDisc ?? "#000000");
    skyValues.sunSize.value = L.sunSize ?? 0;
    ink.sat.value = L.saturation;
    ink.vig.value = L.vignette;
    ink.gain.value.set(L.gain ?? "#ffffff");
    ink.lift.value.set(L.lift ?? "#000000");
    const [az, el] = [rad(L.azimuth), rad(L.elevation)];
    const dir = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    skyValues.sunDir.value.copy(dir);
    sun.target.position.set(...look);
    sun.position.set(...look).addScaledVector(dir, 80);
    const s = L.shadowSize;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 200 }).updateProjectionMatrix();
  };

  const specOf = (who) => {
    if (!people[who]) throw new Error(`nobody is called "${who}"; there are: ${Object.keys(people).join(", ")}`);
    return people[who];
  };

  return {
    /** shot: from the template, with from and to in frames; mouthOf(actor): the letter of the sound, or undefined */
    draw: (shot, f, mouthOf) => {
      const light = shot.light ?? (built[shot.place].outdoors ? (shot.night > 0.5 ? "night" : "day") : shot.night > 0.5 ? "inside-night" : "inside");
      const L = { ...LIGHTS[light], ...(shot.mood ? MOODS[shot.mood] : {}) };
      const c = cameraAt(shot, f, width / height, specOf);
      camera.position.set(...c.pos);
      camera.up.set(0, 1, 0);
      camera.lookAt(...c.look);
      camera.rotateZ(rad(c.roll));
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      setLight(L, c.look);
      showPlace(shot, f);
      showCards([...shot.actors.map((a) => actorCard(a, shot, f, specOf(a.who), mouthOf(a))), ...shot.effects.map((e) => effectCard(e, shot, f)).filter(Boolean)], L.card);
      sky.position.copy(camera.position);
      for (const m of clouds.children) m.quaternion.copy(camera.quaternion);

      renderer.setRenderTarget(colour);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(scene, camera);
      const { fog } = scene;
      scene.fog = null;
      renderer.shadowMap.enabled = false;
      withDepthMaterials(() => {
        renderer.setRenderTarget(depth);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(scene, camera);
      });
      scene.fog = fog;
      renderer.shadowMap.enabled = true;
      renderer.setRenderTarget(null);
      renderer.render(inkScene, inkCamera);
    },
    dispose: () => {
      scene.traverse((o) => o.geometry?.dispose());
      colour.dispose();
      depth.dispose();
      renderer.dispose();
    },
  };
};
