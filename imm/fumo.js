/* Yamat · il fumo della fiammella.
   Simulazione di fluido (stable fluids, Stam) in WebGL2 a bassa risoluzione: il fumo nasce dalla punta della fiamma quando
   si muove, sale per galleggiamento, si arriccia (vorticità) e svanisce. Si ferma da solo quando non c'è più fumo. */
export function fumo(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  gl.getExtension('OES_texture_float_linear');
  const SIM = opt.sim || 128, DYE = opt.dye || 512;

  const vs = `#version 300 es
  in vec2 p; out vec2 uv; out vec2 L; out vec2 R; out vec2 T; out vec2 B; uniform vec2 tx;
  void main(){ uv=p*.5+.5; L=uv-vec2(tx.x,0.); R=uv+vec2(tx.x,0.); T=uv+vec2(0.,tx.y); B=uv-vec2(0.,tx.y); gl_Position=vec4(p,0.,1.); }`;
  const head = `#version 300 es
  precision highp float; precision highp sampler2D; in vec2 uv; in vec2 L; in vec2 R; in vec2 T; in vec2 B; out vec4 o;`;
  const FS = {
    /* fino a 12 soffi in un solo passaggio: il filo di fumo non costa più passaggi grafici */
    splat: head + `uniform sampler2D u; uniform float ar; uniform vec3 c[12]; uniform vec2 pt[12]; uniform float r; uniform int n;
      void main(){ vec3 s=vec3(0.); for(int i=0;i<12;i++){ if(i>=n) break; vec2 d=uv-pt[i]; d.x*=ar; s+=exp(-dot(d,d)/r)*c[i]; } o=vec4(texture(u,uv).xyz+s,1.); }`,
    adv: head + `uniform sampler2D v; uniform sampler2D s; uniform vec2 dtx; uniform float dt; uniform float dis;
      void main(){ vec2 c=uv-dt*texture(v,uv).xy*dtx; o=dis*texture(s,c); o.a=1.; }`,
    buoy: head + `uniform sampler2D v; uniform sampler2D d; uniform float k; uniform float t;
      void main(){ vec2 vel=texture(v,uv).xy; float den=dot(texture(d,uv).rgb,vec3(.33));
        float w=sin(uv.y*9.+t*1.3)*.5+sin(uv.y*23.-t*2.1)*.25;   /* aria della stanza: il fumo ondeggia */
        o=vec4(vel+vec2(w*.35,1.)*k*den,0.,1.); }`,
    curl: head + `uniform sampler2D v; void main(){ o=vec4(.5*(texture(v,R).y-texture(v,L).y-texture(v,T).x+texture(v,B).x),0.,0.,1.); }`,
    vort: head + `uniform sampler2D v; uniform sampler2D c; uniform float k; uniform float dt;
      void main(){ float l=texture(c,L).x,r=texture(c,R).x,t=texture(c,T).x,b=texture(c,B).x,m=texture(c,uv).x;
        vec2 f=.5*vec2(abs(t)-abs(b),abs(r)-abs(l)); f/=length(f)+1e-4; f*=k*m; f.y*=-1.;
        o=vec4(texture(v,uv).xy+f*dt,0.,1.); }`,
    div: head + `uniform sampler2D v; void main(){ o=vec4(.5*(texture(v,R).x-texture(v,L).x+texture(v,T).y-texture(v,B).y),0.,0.,1.); }`,
    pres: head + `uniform sampler2D p; uniform sampler2D d;
      void main(){ o=vec4((texture(p,L).x+texture(p,R).x+texture(p,B).x+texture(p,T).x-texture(d,uv).x)*.25,0.,0.,1.); }`,
    grad: head + `uniform sampler2D p; uniform sampler2D v;
      void main(){ o=vec4(texture(v,uv).xy-vec2(texture(p,R).x-texture(p,L).x,texture(p,T).x-texture(p,B).x),0.,1.); }`,
    clr: head + `uniform sampler2D u; uniform float k; void main(){ o=k*texture(u,uv); }`,
    show: head + `uniform sampler2D d; uniform vec3 tint;
      void main(){ vec3 c=texture(d,uv).rgb; float d=max(0.,max(c.r,max(c.g,c.b))-.035); float a=min(.3,d*1.6);   /* lineare e con un tetto basso: il bordo non è mai più chiaro del centro, niente bolle */ o=vec4(tint*a,a); }`,
  };
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(x); return x };
  const V = sh(gl.VERTEX_SHADER, vs);
  const P = {}; for (const k in FS) { const p = gl.createProgram(); gl.attachShader(p, V); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS[k])); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a) } P[k] = { p, u } }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);

  const fbo = (w, h, ifmt, fmt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, gl.HALF_FLOAT, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h } };
  const doppio = (w, h, i, f) => { let a = fbo(w, h, i, f), b = fbo(w, h, i, f); return { get r() { return a }, get w() { return b }, swap() { [a, b] = [b, a] }, w_: w, h_: h } };
  let vel, dye, div, curl, pres, sw, sh2, dw, dh;
  function alloc() {
    const ar = canvas.width / canvas.height;
    sw = ar >= 1 ? Math.round(SIM * ar) : SIM; sh2 = ar >= 1 ? SIM : Math.round(SIM / ar);
    dw = ar >= 1 ? Math.round(DYE * ar) : DYE; dh = ar >= 1 ? DYE : Math.round(DYE / ar);
    vel = doppio(sw, sh2, gl.RG16F, gl.RG); dye = doppio(dw, dh, gl.RGBA16F, gl.RGBA); pres = doppio(sw, sh2, gl.R16F, gl.RED);
    div = fbo(sw, sh2, gl.R16F, gl.RED); curl = fbo(sw, sh2, gl.R16F, gl.RED);
  }
  const usa = (k, w, h) => { const p = P[k]; gl.useProgram(p.p); gl.uniform2f(p.u.tx, 1 / w, 1 / h); return p.u };
  let unit = 0; const tex = (loc, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit++) };
  const blit = (target) => { unit = 0; if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.w, target.h) } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height) } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) };

  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  function size() { const w = Math.round(canvas.clientWidth * dpr * .6), h = Math.round(canvas.clientHeight * dpr * .6);
    if (w && h && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; alloc() } }
  size(); addEventListener('resize', size);

  const coda = []; let energia = 0, raf = 0, last = performance.now(), t = 0, tint = [0.80, 0.82, 0.86];
  function passo(dt) {
    t += dt;
    let u;
    /* galleggiamento: dove c'è fumo l'aria sale */
    u = usa('buoy', sw, sh2); unit = 0; tex(u.v, vel.r.t); tex(u.d, dye.r.t); gl.uniform1f(u.k, 2.4 * dt); gl.uniform1f(u.t, t); unit = 2; blit2(vel.w); vel.swap();
    u = usa('curl', sw, sh2); unit = 0; tex(u.v, vel.r.t); blit2(curl);
    u = usa('vort', sw, sh2); unit = 0; tex(u.v, vel.r.t); tex(u.c, curl.t); gl.uniform1f(u.k, 14); gl.uniform1f(u.dt, dt); blit2(vel.w); vel.swap();
    u = usa('div', sw, sh2); unit = 0; tex(u.v, vel.r.t); blit2(div);
    u = usa('clr', sw, sh2); unit = 0; tex(u.u, pres.r.t); gl.uniform1f(u.k, .8); blit2(pres.w); pres.swap();
    for (let i = 0; i < 14; i++) { u = usa('pres', sw, sh2); unit = 0; tex(u.p, pres.r.t); tex(u.d, div.t); blit2(pres.w); pres.swap() }
    u = usa('grad', sw, sh2); unit = 0; tex(u.p, pres.r.t); tex(u.v, vel.r.t); blit2(vel.w); vel.swap();
    u = usa('adv', sw, sh2); unit = 0; tex(u.v, vel.r.t); tex(u.s, vel.r.t); gl.uniform2f(u.dtx, 1 / sw, 1 / sh2); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dis, Math.pow(.08, dt)); blit2(vel.w); vel.swap();
    u = usa('adv', dw, dh); unit = 0; tex(u.v, vel.r.t); tex(u.s, dye.r.t); gl.uniform2f(u.dtx, 1 / sw, 1 / sh2); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dis, Math.pow(opt.svanisce || .5, dt)); blit2(dye.w); dye.swap();
  }
  /* come blit, ma senza azzerare le texture già legate */
  function blit2(target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.w, target.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
  /* un gruppo di soffi con lo stesso raggio, in due passaggi (velocità e fumo) */
  function splat(gr) {
    const ar = canvas.width / canvas.height, rr = (gr[0][5] || .00045) * (ar < 1 ? 1.6 : 1), n = gr.length;
    const P = new Float32Array(24), CV = new Float32Array(36), CD = new Float32Array(36);
    gr.forEach((g, i) => { P[i * 2] = g[0]; P[i * 2 + 1] = g[1]; CV[i * 3] = g[2]; CV[i * 3 + 1] = g[3]; CD[i * 3] = CD[i * 3 + 1] = CD[i * 3 + 2] = g[4] });
    let u = usa('splat', sw, sh2); unit = 0; tex(u.u, vel.r.t); gl.uniform1f(u.ar, ar); gl.uniform2fv(u['pt[0]'], P); gl.uniform3fv(u['c[0]'], CV); gl.uniform1i(u.n, n); gl.uniform1f(u.r, rr); blit2(vel.w); vel.swap();
    u = usa('splat', dw, dh); unit = 0; tex(u.u, dye.r.t); gl.uniform1f(u.ar, ar); gl.uniform2fv(u['pt[0]'], P); gl.uniform3fv(u['c[0]'], CD); gl.uniform1i(u.n, n); gl.uniform1f(u.r, rr * .14); blit2(dye.w); dye.swap();
  }
  function frame(now) {
    raf = 0; const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
    if (document.hidden) return;
    /* raggruppa per raggio, 12 alla volta */
    while (coda.length) { const r = coda[0][5], gr = []; for (let i = 0; i < coda.length && gr.length < 12;) { if (coda[i][5] === r) gr.push(coda.splice(i, 1)[0]); else i++ } splat(gr) }
    passo(dt);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    const u = usa('show', dw, dh); unit = 0; tex(u.d, dye.r.t); gl.uniform3f(u.tint, ...tint); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    energia *= Math.pow(.5, dt);   /* dopo ~6 s senza fumo nuovo la simulazione si ferma */
    if (energia > .004) raf = requestAnimationFrame(frame);
    else { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); for (const d of [dye.r, dye.w, vel.r, vel.w]) { gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT) } }
  }
  const sveglia = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } };
  return {
    /* x,y in pixel dello schermo; dx,dy velocità in px/frame; k densità */
    soffio(x, y, dx, dy, k = .5, r) {
      const W = canvas.clientWidth, H = canvas.clientHeight;
      coda.push([x / W, 1 - y / H, dx * 6, -dy * 6, k, r]); if (coda.length > 48) coda.shift();
      energia = Math.min(1, energia + k * .6 + .05); sveglia();
    },
    colore(c) { tint = c },
    attivo: () => !!raf,
  };
}
