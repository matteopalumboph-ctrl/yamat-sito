/* Yamat · la candela in 3D, da girare tra le mani.
   Modello ricostruito dalla foto vera del prodotto (TRELLIS.2), poi corretto qui: cemento opaco, cera nel colore scelto,
   stoppino di legno con la fiamma che si accende, sigillo vero della foto proiettato sul coperchio.
   Serve la mappa degli import di three (vedi IMPORTMAP in fondo a prodotto.html).
   Uso: import {mount} from './v3d.js'; mount(sezione, 'kora')  — la sezione contiene <canvas> e i comandi. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

/* misure prese sul modello (vedi sito-prototipo/3d/LEGGIMI.md) */
/* mat: cemento | cera | carta.  vaso: cera dentro un vaso (centro, raggio interno, bordo, profondità della cera).
   stoppini: dove nasce la fiamma (legno a croce o cotone).  decal: immagini vere proiettate dalla direzione della foto
   (sigillo, etichetta).  cera: colori della cera tra cui scegliere (solo dentro un vaso). */
export const MODELLI = {
  kora: {
    glb: '3d/kora.glb', mat: 'cemento', bottom: -0.3548,
    /* Kora costruita qui, non dal modello automatico: 40 coste regolari, cemento con i pori veri, coperchio con la foto vera */
    kit: { R: 0.315, coste: 48, prof: 0.009, coperchio: { r: 0.30, sp: 0.068, tilt: 10 } },
    vaso: { c: [-0.1244, -0.0062], rIn: 0.262, top: 0.314, prof: 0.010 },
    stoppini: [{ tipo: 'legno' }],
    cera: { 'Avorio': '#e6d9c6', 'Caffè': '#5e4130', 'Grigio blu notte': '#3a4250' },
    az: [-55, 125], start: 20,
  },
};

const lerp = (a, b, t) => a + (b - a) * t;

export function mount(root, id, opts = {}) {
  const M = MODELLI[id]; if (!M) return null;
  const cv = root.querySelector('canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.shot });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75));
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; S.environmentIntensity = 0.32;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.05, 50);

  /* luci: una chiave calda da sinistra, un controluce freddo, il bagliore della fiamma */
  const key = new THREE.DirectionalLight(0xffe2c4, 1.5); key.position.set(-2.2, 3.2, 2.4); key.castShadow = true;
  key.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); key.shadow.camera.left = key.shadow.camera.bottom = -1.2; key.shadow.camera.right = key.shadow.camera.top = 1.2; key.shadow.radius = 6; key.shadow.bias = -0.0004;
  S.add(key);
  const rimL = new THREE.DirectionalLight(0x9fb4c8, 0.9); rimL.position.set(2.5, 1.5, -3); S.add(rimL);
  const fire = new THREE.PointLight(0xffa04a, 0, 1.6, 2); fire.castShadow = false; S.add(fire);

  /* pavimento che prende solo l'ombra */
  const fade = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.55, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c) })();
  const table = new THREE.Mesh(new THREE.CircleGeometry(2.4, 96), new THREE.MeshStandardMaterial({ color: 0x090d0b, roughness: 1, metalness: 0, transparent: true, alphaMap: fade }));
  table.rotation.x = -Math.PI / 2; table.position.y = M.bottom + 0.028; table.receiveShadow = true; S.add(table);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.4, 96), new THREE.ShadowMaterial({ opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = M.bottom + 0.029; floor.receiveShadow = true; S.add(floor);

  /* granulosità del cemento: rugosità e rilievo da rumore */
  const noiseTex = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = 128 + (Math.random() - 0.5) * 70; d.data[i * 4] = v; d.data[i * 4 + 1] = v; d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = 255 }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t })();

  /* la proiezione del sigillo scorre ogni triangolo del modello: le si danno solo quelli vicini (molto più veloce,
     niente blocco mentre si scorre la pagina) */
  const vicino = (mesh, p, r) => {
    const g = mesh.geometry, pos = g.attributes.position, uv = g.attributes.uv, nr = g.attributes.normal, ix = g.index;
    const c = new THREE.Vector3(...p).applyMatrix4(new THREE.Matrix4().copy(mesh.matrixWorld).invert()), v = new THREE.Vector3(), keep = [];
    const n = ix ? ix.count : pos.count, r2 = r * r;
    for (let i = 0; i < n; i += 3) {
      let near = false;
      for (let k = 0; k < 3 && !near; k++) { v.fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k); if (v.distanceToSquared(c) < r2) near = true }
      if (near) keep.push(i)
    }
    const out = new THREE.BufferGeometry(), cp = (a, sz) => { const arr = new Float32Array(keep.length * 3 * sz); keep.forEach((i, t) => { for (let k = 0; k < 3; k++) { const j = ix ? ix.getX(i + k) : i + k; for (let q = 0; q < sz; q++) arr[(t * 3 + k) * sz + q] = a.getComponent(j, q) } }); return new THREE.BufferAttribute(arr, sz) };
    out.setAttribute('position', cp(pos, 3)); if (nr) out.setAttribute('normal', cp(nr, 3)); if (uv) out.setAttribute('uv', cp(uv, 2)); if (!nr) out.computeVertexNormals();
    const m = new THREE.Mesh(out); mesh.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.updateMatrixWorld(true); return m;
  };
  const group = new THREE.Group(); S.add(group);

  /* ---- Kora fatta a mano: vaso a coste, bordo, parete interna, coperchio con la foto vera ---- */
  function kit(K, V, yb) {
    const tl = new THREE.TextureLoader(), tex = (u, rep, srgb = true) => { const t = tl.load(u, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t };
    const cem = new THREE.MeshStandardMaterial({ map: tex('imm/kora_cemento.jpg', [1.4, 0.47]), bumpMap: tex('imm/kora_cemento_h.jpg', [1.4, 0.47], false), bumpScale: 0.6, roughness: 0.57, metalness: 0, envMapIntensity: 0.85 });
    const cemIn = cem.clone(); cemIn.vertexColors = false; cemIn.side = THREE.BackSide; cemIn.color = new THREE.Color(0.8, 0.78, 0.75);
    const R = K.R, N = K.coste, d = K.prof, rIn = V.rIn, top = V.top, H = top - yb, cx = V.c[0], cz = V.c[1];
    const rib = th => R - d + d * Math.pow(Math.abs(Math.sin(N * th / 2)), 0.6);   // onda morbida: dorso largo, solco stretto e poco profondo (circa 1/5 della costa)
    const piede = 0.03, A = N * 20, ys = [0, 0.012, 0.03, 0.5, 0.97, 0.99, 1];      // file in altezza: base e bordo arrotondati
    const sh = [0.955, 0.985, 1, 1, 1, 0.992, 0.975];
    const pos = [], uv = [], idx = [], col = [];
    for (let j = 0; j < ys.length; j++) for (let i = 0; i <= A; i++) { const th = i / A * Math.PI * 2, r = rib(th) * sh[j];
      pos.push(Math.cos(th) * r, yb + piede + ys[j] * (H - piede), Math.sin(th) * r); uv.push(i / A, ys[j] * H / (2 * Math.PI * R) * 3);
      const k = (rib(th) - (R - d)) / d; const ao = 0.8 + 0.2 * Math.pow(k, 1.5); col.push(ao, ao, ao) }
    const row = A + 1; for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < A; i++) { const a = j * row + i, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1) }
    /* bordo superiore: dalla costa al cerchio interno */
    const o = pos.length / 3; for (let i = 0; i <= A; i++) { const th = i / A * Math.PI * 2, r = rib(th) * sh[6], k = (r - rIn) / R;
      pos.push(Math.cos(th) * rIn, top, Math.sin(th) * rIn); uv.push(i / A, 0.3 + k); col.push(1, 1, 1) }
    const ot = (ys.length - 1) * row; for (let i = 0; i < A; i++) idx.push(ot + i, o + i, ot + i + 1, ot + i + 1, o + i, o + i + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const cemV = cem.clone(); cemV.vertexColors = true; const vaso = new THREE.Mesh(g, cemV); vaso.position.set(cx, 0, cz); vaso.castShadow = vaso.receiveShadow = true; group.add(vaso);
    const cemP = cem.clone(); cemP.color = new THREE.Color(0.62, 0.6, 0.57);
    const pied = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.86, R * 0.86, piede + 0.004, 128), cemP); pied.position.set(cx, yb + piede / 2, cz); pied.castShadow = pied.receiveShadow = true; group.add(pied);
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(R * 0.955, 96), cemP); fondo.rotation.x = Math.PI / 2; fondo.position.set(cx, yb + piede + 0.001, cz); group.add(fondo);
    const parete = new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, 0.06, 128, 1, true), cemIn); parete.position.set(cx, top - 0.03, cz); parete.receiveShadow = true; group.add(parete);
    /* coperchio appoggiato al vaso: faccia con la foto vera (sigillo compreso), bordo con la fascia vera del suo cemento */
    const C = K.coperchio, rl = C.r, sp = C.sp, ta = THREE.MathUtils.degToRad(C.tilt), phi = Math.atan2(0.204, 0.408);
    const h = new THREE.Vector3(Math.cos(phi), 0, Math.sin(phi)), n = h.clone().multiplyScalar(Math.cos(ta)).setY(Math.sin(ta)).normalize();
    const s = R + 0.008 + rl * Math.sin(ta) + sp / 2 * Math.cos(ta), cy = yb + rl * Math.cos(ta) + sp / 2 * Math.sin(ta);
    const lid = new THREE.Group(); lid.position.set(cx + h.x * s, cy, cz + h.z * s); lid.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    const bordo = tex('imm/kora_bordo.jpg', [3, 0.2]);
    const lato = new THREE.MeshStandardMaterial({ map: bordo, color: new THREE.Color(1.3, 1.35, 1.35), roughness: 0.88, metalness: 0.05, bumpMap: tex('imm/kora_cemento_h.jpg', [4, 0.25], false), bumpScale: 0.8 });
    const facciaTx = tex('imm/kora_coperchio.jpg', null); facciaTx.wrapS = facciaTx.wrapT = THREE.ClampToEdgeWrapping;
    const faccia = new THREE.MeshStandardMaterial({ map: facciaTx, bumpMap: facciaTx, bumpScale: 2.2, roughness: 0.78, metalness: 0.06 });
    const smusso = 0.012;
    const side = new THREE.Mesh(new THREE.CylinderGeometry(rl, rl, sp - 2 * smusso, 160, 1, true), lato);
    const bev1 = new THREE.Mesh(new THREE.CylinderGeometry(rl - smusso, rl, smusso, 160, 1, true), lato); bev1.position.y = sp / 2 - smusso / 2;
    const bev2 = new THREE.Mesh(new THREE.CylinderGeometry(rl, rl - smusso, smusso, 160, 1, true), lato); bev2.position.y = -sp / 2 + smusso / 2;
    const cap = new THREE.CircleGeometry(rl - smusso, 128); { const u = cap.attributes.uv, p = cap.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + p.getX(i) / (rl - smusso) * 0.485, 0.5 + p.getY(i) / (rl - smusso) * 0.485) }
    const su = new THREE.Mesh(cap, faccia); su.rotation.x = -Math.PI / 2; su.rotation.z = Math.PI * 0.62; su.position.y = sp / 2;
    const giu = new THREE.Mesh(new THREE.CircleGeometry(rl - smusso, 96), lato); giu.rotation.x = Math.PI / 2; giu.position.y = -sp / 2;
    [side, bev1, bev2, su, giu].forEach(m => { m.castShadow = m.receiveShadow = true; lid.add(m) }); group.add(lid);
    return vaso;
  }
  let waxMat, flameMat, haloMat, bodyMat, lit = false, litK = 0; const flames = [], halos = [];

  const ready = new Promise((res, rej) => {
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    L.load(M.glb, g => {
      let mesh; g.scene.traverse(o => { if (o.isMesh) mesh = o });
      const old = mesh.material;
      bodyMat = M.mat === 'cera'
        ? new THREE.MeshPhysicalMaterial({ map: old.map, roughness: 0.58, metalness: 0, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xfff1dc), clearcoat: 0.12, clearcoatRoughness: 0.6 })
        : new THREE.MeshStandardMaterial({ map: old.map, roughness: M.mat === 'carta' ? 0.82 : 0.92, metalness: 0, normalMap: noiseTex, normalScale: new THREE.Vector2(M.mat === 'carta' ? 0.06 : 0.18, M.mat === 'carta' ? 0.06 : 0.18), envMapIntensity: 0.9 });
      mesh.material = bodyMat; mesh.castShadow = true; mesh.receiveShadow = true;
      if (M.kit) { g.scene.updateMatrixWorld(true); kit(M.kit, M.vaso, M.bottom + 0.029) } else { group.add(g.scene); g.scene.updateMatrixWorld(true) }

      /* cera dentro il vaso */
      let waxY = null;
      if (M.vaso) { const V = M.vaso, r = M.kit ? V.rIn + 0.002 : V.rIn * 0.985; waxY = V.top - V.prof;
        waxMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(M.cera ? Object.values(M.cera)[0] : '#efe6d2'), roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5, sheen: 0.4, sheenRoughness: 0.6 });
        if (M.kit) { /* cera avorio opaca: il calore solo in un alone vicino alla fiamma, piccola pozza fusa lucida attorno allo stoppino */
          const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d'), gg = gx.createRadialGradient(128, 128, 0, 128, 128, 128);
          gg.addColorStop(0, '#fff'); gg.addColorStop(0.22, '#a0a0a0'); gg.addColorStop(0.5, '#202020'); gg.addColorStop(1, '#000'); gx.fillStyle = gg; gx.fillRect(0, 0, 256, 256);
          const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
          const gr = new THREE.TextureLoader().load('imm/kora_cemento_h.jpg', draw); gr.wrapS = gr.wrapT = THREE.RepeatWrapping; gr.repeat.set(2, 2);
          waxMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(Object.values(M.cera)[0]), roughness: 0.74, metalness: 0, emissiveMap: gt, emissive: new THREE.Color(0, 0, 0), bumpMap: gr, bumpScale: 0.25 });
        }
        const wh = M.kit ? waxY - (M.bottom + 0.05) : 0.03, wax = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wh, 128), waxMat); wax.position.set(V.c[0], waxY - wh / 2, V.c[1]); if (M.kit) { const pool = new THREE.Mesh(new THREE.CircleGeometry(0.062, 64), new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#d8c6aa'), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.9 })); pool.rotation.x = -Math.PI / 2; pool.position.set(V.c[0], waxY + 0.0008, V.c[1]); group.add(pool) } wax.receiveShadow = true; group.add(wax) }

      /* stoppini e fiamme */
      const wood = new THREE.MeshStandardMaterial({ color: M.kit ? 0xcaa77a : 0x7a5a3c, roughness: 0.85 }), burnt = new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 1 }),
        cotton = new THREE.MeshStandardMaterial({ color: 0xe9e2d4, roughness: 0.9 });
      flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } },
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform float t,k;varying vec2 vUv;
          void main(){float y=vUv.y;float x=vUv.x-.5;
            x+=sin(t*6.1+y*4.)*.03*y*y+sin(t*11.3+1.7)*.012*y;          // la punta ondeggia, la base resta ferma
            float hgt=.92+.06*sin(t*8.7)+.04*sin(t*17.3);
            float yy=y/hgt;
            float w=.30*pow(clamp(yy*4.,0.,1.),.5)*pow(clamp(1.-yy,0.,1.),1.15);   // goccia: larga in basso, a punta in alto
            float shape=smoothstep(w,w*.25,abs(x))*step(yy,1.);
            float core=smoothstep(w*.55,0.,abs(x))*smoothstep(.04,.16,yy)*smoothstep(.62,.25,yy);
            vec3 c=mix(vec3(1.,.42,.06),vec3(1.,.78,.38),smoothstep(.0,.7,shape))+core*vec3(.9,.85,.7);
            float blue=smoothstep(.12,.0,yy)*smoothstep(w*1.3,0.,abs(x));c=mix(c,vec3(.25,.4,1.),blue*.75);
            float a=shape*(1.-.55*blue);
            gl_FragColor=vec4(c*a,a*k);}` });
      haloMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } },
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform float k;varying vec2 vUv;void main(){float d=length(vUv-.5)*2.;float a=pow(max(0.,1.-d),2.6)*.35*k;gl_FragColor=vec4(vec3(1.,.62,.25)*a,a);}' });
      const fp = new THREE.Vector3();
      (M.stoppini || []).forEach(W => {
        const x = W.x ?? M.vaso.c[0], z = W.z ?? M.vaso.c[1], y = W.y ?? waxY, k = W.scala || 1;
        const wick = new THREE.Group();
        if (W.tipo === 'legno') { /* stoppino di legno sottile, quasi tutto dentro la cera: ne esce solo la punta bruciata (GIANNI §66.4) */
          const L = M.kit ? 0.04 : 0.034, Hh = M.kit ? 0.06 : 0.03, T = M.kit ? 0.0018 : 0.0035;   /* Kora: lamelle in piedi, 4 cm dentro la cera e 3,5 sopra */
          const w1 = new THREE.Mesh(new THREE.BoxGeometry(L, Hh, T), wood), w2 = w1.clone(); w2.rotation.y = Math.PI / 2;
          const tip = new THREE.Mesh(new THREE.BoxGeometry(L + 0.0006, 0.005, T + 0.0006), burnt); tip.position.y = Hh / 2 - 0.0025; const tip2 = tip.clone(); tip2.rotation.y = Math.PI / 2; wick.add(w1, w2, tip, tip2); wick.position.set(x, y + Hh / 2 - (M.kit ? 0.038 : 0.012), z); if (M.kit) wick.rotation.y = Math.PI / 4 }
        else { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.05, 8), cotton), tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.012, 8), burnt); tip.position.y = 0.025; c.add(tip); c.rotation.z = 0.12; wick.add(c); wick.position.set(x, y + 0.025, z) }
        wick.scale.setScalar(k); wick.traverse(o => { if (o.isMesh) o.castShadow = true }); if (!W.nascosto) group.add(wick);
        const fy = y + (W.tipo === 'legno' ? (M.kit ? 0.016 : 0.026) : 0.05) * k + 0.1 * k;
        const f = new THREE.Mesh(new THREE.PlaneGeometry(0.13 * k, 0.2 * k), flameMat); f.position.set(x, fy, z); group.add(f); flames.push(f);
        const h = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * k, 0.7 * k), haloMat); h.position.set(x, fy - 0.02 * k, z); group.add(h); halos.push(h);
        fp.add(new THREE.Vector3(x, fy, z)) });
      if (flames.length) { fp.divideScalar(flames.length); fire.position.copy(fp) }

      /* immagini vere (sigillo, etichetta) proiettate dalla stessa direzione della foto */
      (M.decal || []).forEach(D => new THREE.TextureLoader().load(D.img, tx => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
        const dm = new THREE.MeshStandardMaterial({ map: tx, color: 0xffe9d2, transparent: true, roughness: D.lucido ? 0.55 : 0.8, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
        const sz = Array.isArray(D.size) ? new THREE.Vector3(...D.size) : new THREE.Vector3(D.size, D.size, 0.22);
        const dg = new DecalGeometry(vicino(mesh, D.pos, sz.length()), new THREE.Vector3(...D.pos), new THREE.Euler(0, 0, D.rot || 0), sz);
        const d = new THREE.Mesh(dg, dm); d.receiveShadow = true; group.add(d); draw() }));
      (R.compileAsync ? R.compileAsync(S, cam).catch(() => {}) : Promise.resolve()).then(() => { res(); draw() });
    }, undefined, rej);
  });

  /* camera: lo scorrimento gira la candela, il dito o il mouse la girano ancora */
  let lookX = 0, lookY = 0, prog = 0, drag = 0, dragT = 0, az = M.start, el = 14, dist = 2.6, raf = 0, running = false, t0 = performance.now();
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h;
    /* distanza: la candela (con coperchio e fiamma) deve stare tutta nello schermo, sia in altezza sia in larghezza */
    const th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    dist = Math.max((cam.aspect < 0.8 && M.kit ? (h < 600 ? 1.2 : 1.02) : 0.74) / th, (cam.aspect < 0.8 ? (M.kit ? 0.7 : 0.6) : 0.62) / (th * cam.aspect));
    /* sul computer la candela sta a destra del testo; sul telefono sale nella metà alta */
    if (cam.aspect > 1.1) cam.setViewOffset(w, h, -w * 0.16, 0, w, h); else if (cam.aspect < 0.8) cam.setViewOffset(w, h, 0, h * (M.kit && h < 600 ? 0.14 : 0.17), w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix(); draw() };
  const place = () => { const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
    cam.position.set(Math.sin(a) * Math.cos(e) * dist, Math.sin(e) * dist + 0.02, Math.cos(a) * Math.cos(e) * dist); cam.lookAt(0, -0.02, 0) };
  function frame(now) {
    const t = (now - t0) / 1000;
    const tgtAz = THREE.MathUtils.clamp(lerp(M.az[0] + 40, M.az[1] - 20, prog) + dragT + lookX * 28, M.az[0], M.az[1]);
    az = lerp(az, tgtAz, reduce ? 1 : 0.075); el = lerp(el, lerp(15, 28, prog) + lookY * 10, 0.06);
    litK = lerp(litK, lit ? 1 : 0, 0.06);
    if (flames.length) { flameMat.uniforms.t.value = t; flameMat.uniforms.k.value = litK; haloMat.uniforms.k.value = litK;
      flames.forEach(f => { f.visible = litK > 0.01; f.quaternion.copy(cam.quaternion) }); halos.forEach(h => { h.visible = litK > 0.01; h.quaternion.copy(cam.quaternion) }); // la fiamma guarda sempre chi la guarda
      const fl = 1 + Math.sin(t * 9.1) * 0.07 + Math.sin(t * 15.7) * 0.05 + Math.sin(t * 3.3) * 0.05;
      fire.intensity = litK * 0.75 * fl * Math.sqrt(flames.length);
      if (waxMat) waxMat.emissive.setRGB(1, 0.55, 0.22).multiplyScalar(litK * (M.kit ? 0.2 : 0.1) * fl);
      if (M.mat === 'cera') bodyMat.emissive.setRGB(0.5, 0.26, 0.08).multiplyScalar(litK * 0.06 * fl);
      R.toneMappingExposure = 1 - litK * 0.08 }
    place(); R.render(S, cam);
    const moving = Math.abs(az - tgtAz) > 0.02 || litK > 0.005 && litK < 0.995 || lit;
    if (running && (moving || !reduce && lit)) raf = requestAnimationFrame(frame); else raf = 0;
  }
  const draw = () => { if (!raf) raf = requestAnimationFrame(frame) };
  addEventListener('resize', size); size();

  /* trascinare per girarla (in orizzontale: lo scorrimento della pagina resta libero) */
  let sx = null;
  cv.addEventListener('pointerdown', e => { sx = e.clientX; cv.setPointerCapture(e.pointerId); root.classList.add('grab') });
  cv.addEventListener('pointermove', e => { if (sx === null) return; dragT += (e.clientX - sx) * -0.35; sx = e.clientX; dragT = THREE.MathUtils.clamp(dragT, -120, 120); draw() });
  const up = () => { sx = null; root.classList.remove('grab') }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  const api = {
    ready,
    setProgress(p) { prog = THREE.MathUtils.clamp(p, 0, 1); draw() },
    setLook(x, y) { lookX = x; lookY = y; draw() },
    canvas: cv,
    setLit(v) { lit = v; draw() },
    setWax(name) { if (waxMat && M.cera && M.cera[name]) { waxMat.color.set(M.cera[name]); draw() } },
    hasFire: () => !!(M.stoppini && M.stoppini.length),
    setRunning(v) { running = v; if (v) draw() },
    view(a, e, l) { az = a; el = e; dragT = 0; prog = 0; M.az = [a, a]; if (l !== undefined) { lit = l; litK = l ? 1 : 0 } frame(performance.now()) },
    renderer: R,
  };
  return api;
}
