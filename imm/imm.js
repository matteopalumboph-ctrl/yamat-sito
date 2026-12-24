/* Yamat · esperienza immersiva (prova). Tiene insieme:
   1 scena 3D a scorrimento (scena.js) · 2 loader con lo stoppino che si accende · 3 parallasse del film col mouse
   4 suoni (suono.js) · 5 particelle (scena.js) · 6 la fiammella che segue il mouse · 7 la scia di fumo (fumo.js)
   8 la luce della tua fiammella che illumina il bosco, e il fumo che prende il colore della candela in cui sei. */
import { fumo } from './fumo.js';
import { creaSuono } from './suono.js';
import { scena } from './scena.js';
import { cinema } from './cine.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const debug = /[?&]debug/.test(location.search);
const S = creaSuono(); if (debug) window.__S = S;

/* ---------- 7 · il fumo ---------- */
const cvF = document.createElement('canvas'); cvF.className = 'imm-fumo'; cvF.setAttribute('aria-hidden', 'true'); document.body.appendChild(cvF);
const F = reduce || /nofumo/.test(location.search) ? null : fumo(cvF, touch ? { sim: 64, dye: 256 } : { sim: 112, dye: 448 });

/* ---------- 6 · la fiammella che segue il mouse ---------- */
const fl = document.createElement('img'); fl.className = 'imm-fiamma'; fl.src = 'film/fiamma_dx.webp'; fl.alt = ''; fl.setAttribute('aria-hidden', 'true');
const luce = document.createElement('div'); luce.className = 'imm-luce'; luce.setAttribute('aria-hidden', 'true');
document.body.append(fl); document.getElementById('film')?.querySelector('.stage')?.appendChild(luce);
let mx = innerWidth / 2, my = innerHeight * .6, px = mx, py = my, vx = 0, vy = 0, fx = mx, fy = my, rot = 0, sopra = false, visibile = false, entrato = false, grande = 1, gT = 1;
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') { if (F && entrato && !(e.target.closest && e.target.closest('#sigillo'))) F.soffio(e.clientX, e.clientY, e.movementX || 0, e.movementY || 0, .22, .0007); return }
  mx = e.clientX; my = e.clientY; visibile = true;
}, { passive: true });
document.addEventListener('pointerleave', () => visibile = false);
/* sopra link e bottoni la fiamma si alza, con un tocco di legno */
document.addEventListener('pointerover', e => { const a = e.target.closest('a,button'); if (a && a !== sopra) { sopra = a; gT = 1.45; S.tocco() } else if (!a) { sopra = false; gT = 1 } });
/* clic: la fiamma sputa scintille */
addEventListener('pointerdown', e => { if (!entrato || e.pointerType === 'touch') return; S.scintille(); gT = 1.9; setTimeout(() => gT = sopra ? 1.45 : 1, 160);
  if (F) for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * .45; F.soffio(fx, fy - 30, Math.cos(a) * 9, Math.sin(a) * 9, .35, .0004) } });

/* ---------- 3 · parallasse del film, 8 · la luce della fiammella ---------- */
const film = document.getElementById('film'), fc = document.getElementById('fc'), hero = document.getElementById('hero'), chaps = [...document.querySelectorAll('.chap')];
let ox = 0, oy = 0, filmVisto = true, punta = null;
if (film) new IntersectionObserver(es => filmVisto = es[0].isIntersecting).observe(film);
/* il fumo prende il colore della candela in cui sei */
const TINTE = [[.78, .83, .78], [.80, .82, .86], [.86, .80, .84], [.88, .81, .82], [.88, .83, .76]];
let capitolo = -2;

/* ---------- 9 · la luce sul film (cine.js) ---------- */
let C = null, relF = -9;
if (!reduce && !/nocine/.test(location.search)) { try { C = cinema(fc, { touch, accendi: () => S.scintille() }) } catch (e) { console.warn(e) } if (debug) window.__C = C }

function ciclo(now) {
  requestAnimationFrame(ciclo);
  /* fiammella: una molla la tira verso il mouse; si piega contro il movimento come una fiamma vera */
  const tx = mx + 18, ty = my + 30;
  vx += (tx - fx) * .16; vy += (ty - fy) * .16; vx *= .62; vy *= .62; fx += vx; fy += vy;
  const v = Math.hypot(vx, vy);
  rot += ((Math.max(-38, Math.min(38, -vx * 2.2))) - rot) * .25;
  grande += (gT - grande) * .18;
  const t = now / 1000, trem = 1 + Math.sin(t * 9.1) * .05 + Math.sin(t * 15.7) * .04 + Math.sin(t * 3.3) * .04;
  const sy = trem * (1 + Math.min(.5, v * .025)), sxx = (2 - trem) * (1 - Math.min(.3, v * .012));
  fl.style.transform = `translate3d(${fx - 15}px,${fy - 39}px,0) rotate(${rot.toFixed(2)}deg) scale(${(sxx * grande).toFixed(3)},${(sy * grande).toFixed(3)})`;
  fl.style.opacity = entrato && visibile && !touch && !(sopra && sopra.classList.contains('premi')) ? 1 : 0;
  /* fumo: dalla punta, solo quando la fiamma si muove (come una candela vera) */
  /* un filo: tanti piccoli soffi lungo il tratto percorso dalla punta, non uno sbuffo per fotogramma (GIANNI §66.5) */
  { const a = rot * Math.PI / 180, h = 34 * grande, tx2 = fx + Math.sin(a) * h, ty2 = fy - Math.cos(a) * h;
    if (F && entrato && visibile && !touch && v > 2 && punta) { const d = Math.hypot(tx2 - punta[0], ty2 - punta[1]), n = Math.min(8, Math.ceil(d / 7));
      for (let i = 1; i <= n; i++) F.soffio(punta[0] + (tx2 - punta[0]) * i / n, punta[1] + (ty2 - punta[1]) * i / n, vx * .05, vy * .05 - .25, Math.min(.4, .1 + v * .01) / Math.sqrt(n), .00026) }
    punta = [tx2, ty2] }
  S.soffio(entrato && !touch ? Math.min(1, v / 40) : 0);

  /* parallasse: il bosco lontano si sposta poco, i testi vicini di più; un filo di rotazione dà la profondità */
  if (filmVisto && !touch && !reduce) {
    const nx = mx / innerWidth - .5, ny = my / innerHeight - .5;
    ox += (nx - ox) * .05; oy += (ny - oy) * .05;
    if (fc && !C) fc.style.transform = `perspective(1400px) rotateY(${(ox * 2.2).toFixed(3)}deg) rotateX(${(-oy * 1.6).toFixed(3)}deg) translate3d(${(-ox * 22).toFixed(2)}px,${(-oy * 14).toFixed(2)}px,0) scale(1.06)`;
    const testo = `translate3d(${(ox * 26).toFixed(2)}px,${(oy * 16).toFixed(2)}px,0)`;
    if (hero) hero.style.translate = `${(ox * 30).toFixed(1)}px ${(oy * 18).toFixed(1)}px`;
    chaps.forEach(c => c.style.translate = `${(ox * 26).toFixed(1)}px ${(oy * 16).toFixed(1)}px`);
    luce.style.transform = `translate3d(${fx}px,${fy - 20}px,0)`;
    luce.style.opacity = entrato && visibile ? 1 : 0;
  }
  /* capitolo del film: una nota e il colore del fumo */
  const on = chaps.findIndex(c => c.classList.contains('on'));
  if (C && filmVisto) { relF = film ? 1 - film.getBoundingClientRect().bottom / innerHeight : -9; C.giro(now, { on, entrato: avviato, rel: relF }) }
  if (on !== capitolo) { if (on >= 0 && capitolo !== -2) S.capitolo(on); if (on >= 0 && F) F.colore(TINTE[on]); capitolo = on }
}
requestAnimationFrame(ciclo);

/* ---------- 4 · il bottone del suono, ora guida tutti i suoni ---------- */
const snd = document.getElementById('sound');
const segna = () => { if (!snd) return; snd.setAttribute('aria-pressed', S.on); snd.classList.toggle('on', S.on); snd.setAttribute('aria-label', S.on ? 'Spegni il suono del bosco' : 'Accendi il suono del bosco'); snd.querySelector('span').textContent = S.on ? 'Silenzio' : 'Suono del bosco' };
snd?.addEventListener('click', () => { S.accendi(!S.on); segna() });

/* ---------- 2 · il loader: lo stoppino si scalda mentre il sito arriva, poi si accende ---------- */
const load = document.getElementById('load'), nEl = document.getElementById('loadN'), sc = document.querySelector('#load .scelta');
const stop = document.querySelector('#load .stoppino');
let perc = 0;
const leggi = () => { perc = Math.min(100, parseInt(nEl?.textContent) || 0); load?.style.setProperty('--p', (perc / 100).toFixed(2)) };
if (nEl) new MutationObserver(leggi).observe(nEl, { childList: true, characterData: true, subtree: true });
/* un filo di fumo dallo stoppino che si scalda */
(function filo() {
  if (entrato || !F || !stop) return; const r = stop.getBoundingClientRect();
  F.soffio(r.left + r.width / 2 + Math.sin(performance.now() / 400) * 1.5, r.top - 2, 0, -1.2, .05 + perc / 100 * .1, .00025);
  setTimeout(filo, 70);
})();
let pronto = false, avviato = false;
const radice = document.documentElement, blocca = e => e.preventDefault();
if (load) { radice.classList.add('chiuso'); load.addEventListener('touchmove', blocca, { passive: false }) }
const quandoPronto = () => { if (pronto) return; pronto = true; perc = 100; load?.style.setProperty('--p', 1); load?.classList.add('pronto');
  /* seconda visita nella stessa sessione, o arrivo diretto a una sezione: la fiamma si accende da sola (GIANNI §66.6) */
  const gia = sessionStorage.getItem('yamatEntrato');
  if ((debug && /[?&]entra/.test(location.search)) || gia !== null || location.hash) entra(false, true);
  if (gia === '1') { const riprendi = () => { S.accendi(true); segna(); removeEventListener('pointerdown', riprendi); removeEventListener('keydown', riprendi) };
    addEventListener('pointerdown', riprendi); addEventListener('keydown', riprendi) } };
addEventListener('yamat:pronto', quandoPronto); if (window.__yamatPronto) quandoPronto();
/* chi è già entrato in questa sessione non riaspetta: la fiamma si accende subito */
try { if (sessionStorage.getItem('yamatEntrato') !== null || location.hash) quandoPronto() } catch (e) {}
function entra(conSuono, veloce) {
  if (avviato) return; avviato = true; radice.classList.remove('chiuso'); load.removeEventListener('touchmove', blocca);
  try { if (!veloce) sessionStorage.setItem('yamatEntrato', conSuono ? '1' : '0') } catch (e) {}
  if (conSuono) { S.accendi(true); segna(); S.fiammifero() }
  load.classList.add('acceso');
  const r = stop?.getBoundingClientRect(); if (r) { fx = r.left + r.width / 2; fy = r.top; if (!visibile) { mx = fx - 18; my = fy - 30 } }
  setTimeout(() => { load.classList.add('done'); entrato = true }, veloce ? 450 : 1100);
}
sc?.querySelectorAll('button').forEach(b => b.addEventListener('click', () => entra(b.dataset.s === '1')));

/* ---------- 1 · 5 · la scena 3D con le particelle ---------- */
const luce3d = document.getElementById('luce3d');
if (luce3d && !/noscena/.test(location.search)) {
  /* la scena si prepara (modello 3D, shader) solo a film finito e quando non si sta scorrendo: preparata mentre il film
     scorre rubava la scheda grafica al film e lo faceva scattare */
  let fermo = 0, vicino = false, fatto = false;
  addEventListener('scroll', () => { fermo = performance.now() }, { passive: true });
  const prova = () => { if (fatto) return; if (vicino && performance.now() - fermo > 350) { fatto = true; (window.requestIdleCallback || setTimeout)(() => scena(luce3d, S), { timeout: 600 }) } else setTimeout(prova, 150) };
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); vicino = true; prova() } }, { rootMargin: '220% 0px' }).observe(luce3d);
}

/* ---------- 10 · il sigillo (sigillo.js): si carica solo quando ci si avvicina ---------- */
const sig = document.getElementById('sigillo');
if (sig) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); import('./sigillo.js').then(m => { const x = m.sigillo(sig, S, { touch, reduce }); if (debug) window.__G = x }) } }, { rootMargin: '120% 0px' }).observe(sig);

/* ---------- 11 · da vicino: dalla scena alla materia, con le foto vere delle candele ---------- */
const VICINO = [['kora', 'Il coperchio, chiuso con la ceralacca.', '66% 50%'], ['c01', 'Lo stoppino a croce, nella cera di soia.', '51% 46%'], ['trilogy', 'La spirale, modellata nella cera.', '72% 60%'], ['fioritura', 'Un fiore, petalo per petalo.', '50% 45%'], ['ovale', 'Due stoppini in un solo vaso.', '49% 50%']];
const palco = film && film.querySelector('.stage');
if (palco && !reduce) { let aperto = null, chi = null, y0 = 0;
  const chiudi = () => { if (!aperto) return; const a = aperto; aperto = null; a.classList.remove('su'); a.setAttribute('aria-hidden', 'true'); a.inert = true; chi && chi.focus({ preventScroll: true }) };
  addEventListener('scroll', () => { if (aperto && Math.abs(scrollY - y0) > 70) chiudi() }, { passive: true }); addEventListener('keydown', e => { if (e.key === 'Escape') chiudi() });
  chaps.forEach((c, i) => { const [n, frase, pos] = VICINO[i], b = document.createElement('button'); b.type = 'button'; b.className = 'vicino'; b.textContent = 'Da vicino'; b.setAttribute('aria-label', 'Guarda da vicino: ' + frase); c.querySelector('.row').append(b); let m = null;
    b.addEventListener('click', e => { if (!m) { m = document.createElement('div'); m.className = 'macro'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', frase); m.innerHTML = `<img alt="" src="${new URL(`./m_${n}.webp`, import.meta.url).href}" style="object-position:${pos}"><div class="testo"><p>${frase}</p><button type="button" class="via">Torna al bosco</button></div>`; m.querySelector('.via').addEventListener('click', chiudi); palco.append(m);
        import('./luce.js').then(l => l.posa(m.querySelector('img'), { polv: 1, forza: 1, ril: touch ? .45 : .8 })).catch(() => {}) }
      const r = b.getBoundingClientRect(), p = palco.getBoundingClientRect(); m.style.setProperty('--mx', r.left + r.width / 2 + 'px'); m.style.setProperty('--my', r.top - p.top + r.height / 2 + 'px'); m.inert = false; m.removeAttribute('aria-hidden');
      const img = m.querySelector('img'), apri = () => requestAnimationFrame(() => requestAnimationFrame(() => { m.classList.add('su'); aperto = m; chi = b; y0 = scrollY; S.tocco(); m.querySelector('.via').focus({ preventScroll: true }) })); img.complete ? apri() : (img.onload = apri) }) });
}
