/* Yamat · «Dentro la luce»: scena 3D guidata dallo scorrimento.
   La Kora vera in 3D (stesso modello della sua pagina) gira mentre si scorre e guarda verso il mouse; poi si scioglie in
   polvere di cera calda che si ricompone, una dopo l'altra, nelle sagome vere di Trilogy, Bloom, .02D e Scrigno.
   Il mouse sposta la prospettiva (le particelle hanno profondità) e spinge via la polvere. Alla fine tutto sale come brace. */
import * as THREE from 'three';
import { mount } from './v3d.js';

const TAPPE = [
  { id: 'kora' },
  { id: 'trilogy', img: 'imm/p_trilogy.png', alt: .9 },
  { id: 'bloom', img: 'imm/p_bloom.png', alt: .72 },
  { id: 'c02d', img: 'imm/p_c02d.png', alt: 1 },
  { id: 'scrigno', img: 'imm/p_scrigno.png', alt: .82 },
  { id: 'brace' },
];
/* sull'asse dello scorrimento: [inizio sosta, fine sosta] per ogni tappa; tra una sosta e l'altra la metamorfosi */
/* ogni metamorfosi dura al massimo un quarto del tratto del prodotto (GIANNI §66.2) */
const SOSTE = [[0, .15], [.2, .35], [.4, .55], [.6, .75], [.8, .93], [.985, 1]];

export function scena(root, S) {
  const touch = matchMedia('(hover: none)').matches;
  const N = touch ? 14000 : 26000;
  const palco = root.querySelector('.palco'), cvK = root.querySelector('canvas.kora'), cvP = root.querySelector('canvas.part');
  const testi = [...root.querySelectorAll('.didas')];

  /* --- la Kora in 3D --- */
  const K = mount(palco.querySelector('.kora-box'), 'kora', { shot: true });
  K.setLit(true); K.setRunning(false); if (/[?&]debug/.test(location.search)) { window.__K = K; K.ready.then(() => window.__Kt = performance.now()) }

  /* --- le particelle --- */
  const R = new THREE.WebGLRenderer({ canvas: cvP, antialias: false, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75)); R.setClearColor(0x000000, 0);
  const SC = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 50);
  const g = new THREE.BufferGeometry();
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), CA = new Float32Array(N * 3), CB = new Float32Array(N * 3), RN = new Float32Array(N);
  for (let i = 0; i < N; i++) RN[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('b', new THREE.BufferAttribute(B, 3));
  g.setAttribute('ca', new THREE.BufferAttribute(CA, 3)); g.setAttribute('cb', new THREE.BufferAttribute(CB, 3)); g.setAttribute('rn', new THREE.BufferAttribute(RN, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, tempo: { value: 0 }, mouse: { value: new THREE.Vector2(99, 99) }, forza: { value: 0 }, px: { value: 1 }, vis: { value: 0 } },
    vertexShader: `attribute vec3 b; attribute vec3 ca; attribute vec3 cb; attribute float rn;
      uniform float t, tempo, forza, px; uniform vec2 mouse; varying vec3 col; varying float al;
      void main(){
        float d=rn*.38, tt=clamp((t-d)/.62,0.,1.); tt=tt*tt*(3.-2.*tt);
        float bell=sin(3.14159*tt);
        vec3 p=mix(position,b,tt);
        /* durante la metamorfosi la polvere si solleva e si arriccia come fumo caldo */
        p+=vec3(sin(tempo*.7+rn*40.+p.y*3.),cos(tempo*.6+rn*31.+p.x*2.5),sin(tempo*.5+rn*17.))*bell*.42;
        p.y+=bell*(.25+rn*.5);
        p+=vec3(sin(tempo*1.1+rn*90.),cos(tempo*1.4+rn*53.),sin(tempo*.9+rn*21.))*.006;
        /* il mouse spinge via la polvere e la porta verso di sé in profondità */
        vec2 dm=p.xy-mouse; float dd=length(dm), k=smoothstep(.34,0.,dd)*forza;
        p.xy+=normalize(dm+1e-5)*k*.22; p.z+=k*.4;
        col=mix(ca,cb,tt)+vec3(1.,.55,.2)*(bell*.55+k*.35);
        al=1.;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_PointSize=px*(1.+bell*1.6+k*.8)*(6./-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `uniform float vis; varying vec3 col; varying float al;
      void main(){ vec2 c=gl_PointCoord-.5; float r=dot(c,c); if(r>.25) discard; gl_FragColor=vec4(col,(1.-r*3.2)*vis*al); }`,
  });
  SC.add(new THREE.Points(g, mat));

  /* --- campionare le sagome: da un'immagine con trasparenza a N punti con colore e profondità --- */
  const vista = () => { const h = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 6; return { h, w: h * cam.aspect } };
  /* dove sta il prodotto: come la Kora del visualizzatore, a destra sul computer, in alto sul telefono */
  const posto = () => { const v = vista(); return cam.aspect > 1.1 ? { x: v.w * .16, y: 0, h: v.h * .56 } : cam.aspect < .8 ? { x: 0, y: v.h * .16, h: v.h * .3, w: v.w * .84 } : { x: 0, y: 0, h: v.h * .5 } };
  function daPixel(data, w, h, map, out, col) {
    const cand = []; for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] > 140) cand.push(i);
    if (!cand.length) return false;
    for (let n = 0; n < N; n++) {
      const i = cand[(Math.random() * cand.length) | 0], x = i % w, y = (i / w) | 0;
      const r = data[i * 4] / 255, gg = data[i * 4 + 1] / 255, bb = data[i * 4 + 2] / 255, lum = .3 * r + .59 * gg + .11 * bb;
      const [X, Y, Z] = map(x + Math.random(), y + Math.random(), lum);
      out[n * 3] = X; out[n * 3 + 1] = Y; out[n * 3 + 2] = Z;
      col[n * 3] = Math.pow(r, 1.08); col[n * 3 + 1] = Math.pow(gg, 1.08); col[n * 3 + 2] = Math.pow(bb, 1.08);
    }
    return true;
  }
  const imgs = {};
  TAPPE.forEach(T => { if (T.img) { const im = new Image(); im.onload = () => piazzaFoto(); im.src = T.img; imgs[T.id] = im } });   /* in rete le immagini arrivano tardi: ognuna si piazza appena c'è */
  /* a riposo il prodotto è la sua foto vera, nitida, con un'ombra di contatto: le particelle servono solo per il viaggio (GIANNI §66.1) */
  const foto = TAPPE.map(T => { if (!T.img) return null; const f = document.createElement('div'); f.className = 'foto-vera';
    const im = new Image(); im.src = T.img.replace('/p_', '/f_').replace('.png', '.webp'); im.alt = ''; im.decoding = 'async'; f.appendChild(im); palco.insertBefore(f, cvP.nextSibling); return f });
  function piazzaFoto() { const v = vista(), P = posto(), W = cvP.clientWidth, Hs = cvP.clientHeight;
    TAPPE.forEach((T, i) => { const f = foto[i], im = imgs[T.id]; if (!f || !im || !im.naturalWidth) return;
      const s = Math.min(P.h * T.alt / im.naturalHeight, (P.w || 1e9) / im.naturalWidth), w = im.naturalWidth * s, h = im.naturalHeight * s;
      const cx = (P.x / v.w + .5) * W, cy = (.5 - P.y / v.h) * Hs, pw = w / v.w * W, ph = h / v.h * Hs;
      f.style.cssText = `left:${cx - pw / 2}px;top:${cy - ph / 2}px;width:${pw}px;height:${ph}px` }) }
  function bersaglio(k, out, col) {
    const T = TAPPE[k], P = posto();
    if (T.id === 'brace') {   /* la fine: brace che sale e si spegne */
      for (let n = 0; n < N; n++) { const a = Math.random() * 6.283, r = Math.pow(Math.random(), .6) * P.h * .5;
        out[n * 3] = P.x + Math.cos(a) * r * 1.4; out[n * 3 + 1] = P.y + P.h * (.4 + Math.random() * 1.2); out[n * 3 + 2] = Math.sin(a) * r;
        const c = Math.random(); col[n * 3] = .9 + c * .1; col[n * 3 + 1] = .45 + c * .3; col[n * 3 + 2] = .15 + c * .1 }
      return true;
    }
    if (T.id === 'kora') {   /* fotografia della Kora così com'è ora nel 3D: la polvere parte esattamente da lì */
      const w = 200, h = Math.round(200 * cvK.height / Math.max(1, cvK.width)), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(cvK, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data;
      const v = vista();
      return daPixel(d, w, h, (px, py, l) => [(px / w - .5) * v.w, (.5 - py / h) * v.h, (l - .5) * .35], out, col);
    }
    const im = imgs[T.id]; if (!im || !im.complete || !im.naturalWidth) return false;
    const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h).data;
    const s = Math.min(P.h * T.alt / h, (P.w || 1e9) / w);
    return daPixel(d, w, h, (px, py, l) => [P.x + (px - w / 2) * s, P.y + (h / 2 - py) * s, (l - .5) * .5 + (Math.random() - .5) * .04], out, col);
  }
  let coppia = -1;
  function prepara(k) {   /* metamorfosi dalla tappa k alla k+1 */
    if (k === coppia) return;
    /* la sagoma già composta resta quella (stessi punti): si ricalcola solo l'altra, così non sfarfalla */
    if (coppia === k - 1 && k > 0) { A.set(B); CA.set(CB); if (!bersaglio(k + 1, B, CB)) return }
    else if (coppia === k + 1) { B.set(A); CB.set(CA); if (!bersaglio(k, A, CA)) return }
    else if (!bersaglio(k, A, CA) || !bersaglio(k + 1, B, CB)) return;
    coppia = k;
    for (const n of ['position', 'b', 'ca', 'cb']) g.attributes[n].needsUpdate = true;
  }

  /* --- misure --- */
  function size() { const w = cvP.clientWidth, h = cvP.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); piazzaFoto();
    mat.uniforms.px.value = (touch ? 2.1 : 2.6) * R.getPixelRatio() * Math.sqrt(w * h / (1440 * 900)) * (touch ? 1.35 : 1); coppia = -1 }
  addEventListener('resize', size);

  /* --- mouse --- */
  let mx = 0, my = 0, sx = 0, sy = 0, dentro = false;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = -(e.clientY / innerHeight * 2 - 1); dentro = true }, { passive: true });
  document.addEventListener('pointerleave', () => dentro = false);

  /* --- ciclo, solo quando la scena è sullo schermo --- */
  let attivo = false, raf = 0, t0 = performance.now(), ultimaTappa = -1, ultimoMorph = -1;
  new IntersectionObserver(es => { attivo = es[0].isIntersecting; K.setRunning(attivo); if (attivo) { size(); if (!raf) raf = requestAnimationFrame(frame) } }, { rootMargin: '10% 0px' }).observe(root);
  const ray = new THREE.Raycaster(), piano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), pt = new THREE.Vector3();
  function frame(now) {
    raf = 0; if (!attivo) return;
    const r = root.getBoundingClientRect(), p = THREE.MathUtils.clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    sx += (mx - sx) * .06; sy += (my - sy) * .06;
    /* dove siamo: sosta su una tappa o metamorfosi tra due */
    let k = 0, t = 0;
    for (let i = 0; i < SOSTE.length; i++) { if (p >= SOSTE[i][0]) { k = i; t = 0 } if (i < SOSTE.length - 1 && p > SOSTE[i][1] && p < SOSTE[i + 1][0]) { k = i; t = (p - SOSTE[i][1]) / (SOSTE[i + 1][0] - SOSTE[i][1]) } }
    if (k === SOSTE.length - 1) { k = SOSTE.length - 2; t = 1 }
    const inKora = k === 0 && t === 0;
    /* la Kora: gira con lo scorrimento, guarda il mouse */
    K.setProgress(Math.min(1, p / SOSTE[0][1])); K.setLook(sx, sy);
    cvK.style.opacity = inKora ? 1 : k === 0 ? Math.max(0, 1 - t * 6).toFixed(3) : 0;
    if (!inKora || p > SOSTE[0][1] * .85) prepara(k);
    const morph = t > 0 && t < 1 ? k : -1;
    if (morph !== ultimoMorph) { if (morph >= 0) S.sciogli(); ultimoMorph = morph }
    /* sosta su un prodotto: in mezzo secondo la nuvola lascia il posto alla foto vera; appena si riparte la foto si scioglie */
    const fermo = !inKora && (t === 0 || t === 1) ? (t === 1 ? k + 1 : k) : -1;
    const dt = Math.min(.05, (now - (frame.ult || now)) / 1000); frame.ult = now;
    foto.forEach((f, i) => { if (!f) return; const o = +f.dataset.o || 0, tgt = i === fermo ? 1 : 0, n = tgt > o ? Math.min(1, o + dt / .5) : Math.max(0, o - dt / .15);
      if (n !== o) { f.dataset.o = n; f.style.opacity = n.toFixed(3); f.style.transform = `scale(${(.985 + n * .015).toFixed(4)})` } });
    const fo = fermo >= 0 && foto[fermo] ? +foto[fermo].dataset.o || 0 : 0;
    mat.uniforms.vis.value = (inKora ? 0 : k === 0 ? Math.min(1, t * 6) : k === SOSTE.length - 2 ? Math.max(0, 1 - t * 1.1) : 1) * Math.max(0, 1 - fo * 1.6);
    if (foto.some((f, i) => f && !f.style.left && imgs[TAPPE[i].id] && imgs[TAPPE[i].id].naturalWidth)) piazzaFoto();
    mat.uniforms.t.value = t; mat.uniforms.tempo.value = (now - t0) / 1000;
    /* la prospettiva segue il mouse (non durante il passaggio dal 3D, così la polvere parte proprio dalla Kora) */
    const pa = k === 0 ? t : 1;
    cam.position.set(sx * .55 * pa, sy * .35 * pa, 6); cam.lookAt(0, 0, 0);
    ray.setFromCamera({ x: sx, y: sy }, cam); ray.ray.intersectPlane(piano, pt);
    mat.uniforms.mouse.value.set(pt.x, pt.y); mat.uniforms.forza.value += ((dentro && !touch ? 1 : 0) - mat.uniforms.forza.value) * .08;
    /* i testi: uno per tappa, solo durante la sosta */
    const tap = t === 0 || t === 1 ? (t === 1 ? k + 1 : k) : -1;
    if (tap !== ultimaTappa) { testi.forEach((el, i) => el.classList.toggle('on', i === tap)); ultimaTappa = tap }
    cvP.style.visibility = inKora ? 'hidden' : '';
    if (!inKora) R.render(SC, cam);
    raf = requestAnimationFrame(frame);
  }
  K.ready && K.ready.then && K.ready.then(() => { root.classList.add('pronta') });
}
