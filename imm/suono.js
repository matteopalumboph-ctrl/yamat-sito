/* Yamat · i suoni del sito, generati nel browser (niente file).
   Registro SUONO v3: niente batteria, pochi suoni veri e vicini (il fiammifero, il legno che crepita, la cera),
   una celesta lontana nei passaggi. Tutto basso, sotto la soglia del fastidio. */
export function creaSuono(opz = {}) {
  let ac = null, master, lim, riverbero, bosco, soffioG, on = false;
  const SCALA = [62, 66, 69, 74, 78, 81, 86];   /* re maggiore pentatonico, note MIDI */
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function avvia() {
    if (ac) return;
    ac = opz.ctx || new (window.AudioContext || window.webkitAudioContext)();
    /* limitatore prima dell'uscita: nessun picco oltre −1 dBFS anche se più suoni si sommano (GIANNI §66.7) */
    lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .2;
    const tetto = ac.createGain(); tetto.gain.value = .79; lim.connect(tetto); tetto.connect(ac.destination);
    master = ac.createGain(); master.gain.value = 0; master.connect(lim);
    if (!opz.ctx) document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (on) ac.resume() });
    /* riverbero sintetico: una stanza di legno, coda di 2,4 s */
    riverbero = ac.createConvolver(); const n = ac.sampleRate * 2.4, ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) }
    riverbero.buffer = ir; const rg = ac.createGain(); rg.gain.value = .32; riverbero.connect(rg); rg.connect(master);

    /* il bosco: aria filtrata che respira + crepitio dello stoppino in legno */
    bosco = ac.createGain(); bosco.gain.value = 0; bosco.connect(master);
    const len = ac.sampleRate * 4, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let l = 0; for (let i = 0; i < len; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2 } }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .07; lg.gain.value = 260; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    src.connect(lp); lp.connect(bosco); src.start();
    (function crepita() { if (!ac) return; if (on) { const g = rumore(.03, 6), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
      const v = ac.createGain(); v.gain.value = .05 + Math.random() * .08; g.connect(hp); hp.connect(v); v.connect(bosco); g.start() }
      setTimeout(crepita, 140 + Math.random() * (Math.random() < .2 ? 90 : 900)) })();

    /* il soffio della fiamma che si muove: rumore morbido, il volume segue la velocità del mouse */
    const sb = ac.createBufferSource(); sb.buffer = buf; sb.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = .7;
    soffioG = ac.createGain(); soffioG.gain.value = 0; sb.connect(bp); bp.connect(soffioG); soffioG.connect(master); sb.start();
  }
  function rumore(sec, curva = 4) {
    const b = ac.createBuffer(1, Math.max(1, ac.sampleRate * sec | 0), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, curva);
    const s = ac.createBufferSource(); s.buffer = b; return s;
  }
  /* celesta: due sinusoidi in rapporto quasi armonico, attacco secco, coda lunga nel riverbero */
  function celesta(m, quando = 0, vol = .07) {
    const t = ac.currentTime + quando, f = hz(m), g = ac.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + 2.2);
    for (const [r, a] of [[1, 1], [4.01, .22], [2.76, .08]]) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = f * r; og.gain.value = a;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + 2.3) }
    g.connect(master); g.connect(riverbero);
  }
  const S = {
    get on() { return on },
    /* da chiamare dentro un clic (i browser aprono l'audio solo dopo un gesto) */
    accendi(v = true) { avvia(); if (ac.state === 'suspended' && ac.resume) ac.resume().catch(() => {}); on = v; master.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .4); bosco.gain.setTargetAtTime(v ? .5 : 0, ac.currentTime, 1.2) },
    /* il fiammifero: sfregamento, scatto, poi il respiro della fiamma che prende */
    fiammifero() { if (!on) return; const t = ac.currentTime;
      const s1 = rumore(.12, 1.5), b1 = ac.createBiquadFilter(); b1.type = 'bandpass'; b1.frequency.value = 3200; b1.Q.value = 1.4; const g1 = ac.createGain(); g1.gain.value = .35;
      s1.connect(b1); b1.connect(g1); g1.connect(master); s1.start(t);
      const s2 = rumore(.9, 2), l2 = ac.createBiquadFilter(); l2.type = 'lowpass'; l2.frequency.setValueAtTime(180, t + .1); l2.frequency.exponentialRampToValueAtTime(2200, t + .45); l2.frequency.exponentialRampToValueAtTime(400, t + 1);
      const g2 = ac.createGain(); g2.gain.setValueAtTime(0, t + .08); g2.gain.linearRampToValueAtTime(.5, t + .3); g2.gain.exponentialRampToValueAtTime(.001, t + 1.1);
      s2.connect(l2); l2.connect(g2); g2.connect(master); g2.connect(riverbero); s2.start(t + .08);
      celesta(74, .55, .05); celesta(81, .75, .035) },
    /* passaggio di capitolo nel film: una nota sola, diversa per ogni candela */
    capitolo(i) { if (!on) return; celesta(SCALA[(i * 2) % SCALA.length], 0, .06); celesta(SCALA[(i * 2 + 2) % SCALA.length] - 12, .02, .03) },
    /* la ceralacca che cola: un suono basso e denso, finché si tiene premuto */
    versa(v) { if (!ac || !on) return; if (!S._v) { if (!v) return; const b = ac.createBufferSource(), n = rumore(2, 0); b.buffer = n.buffer; b.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240; f.Q.value = 5; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.3; lg.gain.value = 90; l.connect(lg); lg.connect(f.frequency); l.start(); const g = ac.createGain(); g.gain.value = 0; b.connect(f); f.connect(g); g.connect(master); b.start(); S._v = g }
      if (S._vs !== v) { S._vs = v; S._v.gain.setTargetAtTime(v ? .16 : 0, ac.currentTime, .15) } },
    /* il timbro: ottone e legno sulla cera, un colpo sordo */
    timbro() { if (!on) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + .16); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .34); o.connect(g); g.connect(master); o.start(t); o.stop(t + .36);
      const n = rumore(.09, 3), f = ac.createBiquadFilter(), k = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 900; k.gain.value = .4; n.connect(f); f.connect(k); k.connect(master); k.connect(riverbero); n.start(t) },
    brilla() { if (!on) return; [0, 2, 4, 5].forEach((i, k) => celesta(SCALA[i], k * .13, .045)) },
    /* legno: tocco breve sui bottoni e sui link */
    tocco() { if (!on) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(380, t + .08);
      g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .12); o.connect(g); g.connect(master); o.start(t); o.stop(t + .13) },
    /* le particelle si sciolgono e si ricompongono: un'onda d'aria e tre note che salgono */
    sciogli() { if (!on) return; const t = ac.currentTime, s = rumore(1.6, 1), b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 2;
      b.frequency.setValueAtTime(300, t); b.frequency.exponentialRampToValueAtTime(3800, t + 1.3); const g = ac.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .5); g.gain.exponentialRampToValueAtTime(.001, t + 1.6);
      s.connect(b); b.connect(g); g.connect(master); g.connect(riverbero); s.start(t);
      const r = Math.floor(Math.random() * 3); [0, 1, 2].forEach(k => celesta(SCALA[r + k * 2], .35 + k * .16, .045)) },
    /* scintille al clic */
    scintille() { if (!on) return; for (let k = 0; k < 5; k++) { const s = rumore(.02, 8), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500 + Math.random() * 2000;
      const g = ac.createGain(); g.gain.value = .12 * Math.random() + .04; s.connect(hp); hp.connect(g); g.connect(master); s.start(ac.currentTime + k * .03 + Math.random() * .04) } },
    /* velocità del mouse 0..1 */
    soffio(v) { if (!on) return; soffioG.gain.setTargetAtTime(Math.min(.09, v * .09), ac.currentTime, .08) },
  };
  return S;
}
