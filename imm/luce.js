/* Yamat · la luce radente sulle foto vere delle altre pagine (24/12). Aperture di pagina e prima foto del prodotto.
   Aggiunge solo luce (fusione «schermo»): la foto sotto non cambia mai. Il rilievo viene dalla foto stessa, così passando la
   fiamma si vedono i pori del cemento, le pieghe del nastro, la corteccia. */
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D F; uniform vec2 res,L,cov,pos; uniform float t,Li,polv,forza,ril;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 A=vec2(res.x/res.y,1.); vec2 u=uv*cov+(1.-cov)*pos, px=cov/res; vec3 W=vec3(.3,.59,.11);
  #define S(d,l) dot(textureLod(F,u+(d)*px,l).rgb,W)
  float gx=(S(vec2(1.5,0.),.4)-S(vec2(-1.5,0.),.4))*3.4+(S(vec2(6.,0.),2.4)-S(vec2(-6.,0.),2.4))*1.3;
  float gy=(S(vec2(0.,1.5),.4)-S(vec2(0.,-1.5),.4))*3.4+(S(vec2(0.,6.),2.4)-S(vec2(0.,-6.),2.4))*1.3;
  vec3 N=normalize(vec3(-gx*ril,-gy*ril,.42)); vec3 c=textureLod(F,u,0.).rgb; c*=c; float la=dot(c,W);
  vec2 d=(L-uv)*A; float r=length(d); vec3 l=normalize(vec3(d,.18)); float at=Li*(1.+.06*sin(t*9.1)+.05*sin(t*15.7)+.04*sin(t*3.3))/(1.+r*r*20.)*smoothstep(.95,.05,r);
  float f=max(dot(N,l),0.); f=mix(f,f*f*f,.6); float sp=pow(max(dot(N,normalize(l+vec3(0.,0.,1.))),0.),40.);
  vec3 cal=vec3(1.,.62,.30); vec3 k=c*cal*f*at*1.5*forza*(1.-smoothstep(.22,.75,la)*.92)+cal*sp*at*(.004+la*.5)*forza*(1.-smoothstep(.3,.8,la)*.8);
  if(polv>0.) for(int i=0;i<2;i++){ float z=8.+float(i)*6.; vec2 g=uv*A*z+vec2(t*.07,-t*.13); vec2 id=floor(g),q=fract(g)-.5; float n=h1(id+float(i)*17.); vec2 of=(vec2(h1(id+3.),h1(id+9.))-.5)*.6; float e=length(q-of); k+=cal*smoothstep(.05*n,.0,e)*step(.62,n)*at*.5*polv*(.6+.4*sin(t*2.*n+n*40.)); }
  o=vec4(sqrt(max(k,0.)),1.); }`;
export function posa(img, { polv = 0, forza = 1, ril = 1 } = {}) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'luce-viva';
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false }); if (!gl) return;
  const comp = (tp, s) => { const x = gl.createShader(tp); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x };
  const p = gl.createProgram(); try { gl.attachShader(p, comp(gl.VERTEX_SHADER, VS)); gl.attachShader(p, comp(gl.FRAGMENT_SHADER, FS)) } catch (e) { console.warn('luce', e); return }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p); const u = n => gl.getUniformLocation(p, n), U = { res: u('res'), L: u('L'), cov: u('cov'), pos: u('pos'), t: u('t'), Li: u('Li'), polv: u('polv'), forza: u('forza'), ril: u('ril') };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  let ok = false; const carica = () => { if (!img.naturalWidth) return; try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); ok = true } catch (e) { ok = false } };
  img.addEventListener('load', carica); if (img.complete) carica(); img.after(cv);
  const touch = matchMedia('(hover:none)').matches; let vivo = false, prima = 0, lx = .7, ly = .4, tx = .7, ty = .4, mano = -1e9, Li = 0, lento = 0, morto = false;
  const su = e => { const c = e.touches ? e.touches[0] : e; if (!c || (e.pointerType === 'touch')) return; const r = cv.getBoundingClientRect(); tx = (c.clientX - r.left) / r.width; ty = (c.clientY - r.top) / r.height; if (tx > -.2 && tx < 1.2 && ty > -.2 && ty < 1.2) mano = performance.now() };
  addEventListener('pointermove', su, { passive: true }); addEventListener('touchmove', su, { passive: true });
  new IntersectionObserver(es => { const v = es[es.length - 1].isIntersecting; if (v && !vivo && !morto) { vivo = true; prima = performance.now(); requestAnimationFrame(giro) } vivo = v && !morto }).observe(img);
  function giro(now) { if (!vivo) return; requestAnimationFrame(giro); if (!ok) return; const dt = Math.min(.05, (now - prima) / 1000); prima = now;
    if (dt > .03) { if (++lento > 60) { morto = true; vivo = false; cv.remove(); return } } else lento = Math.max(0, lento - 1);
    const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(img.clientWidth * d), h = Math.round(img.clientHeight * d); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h) }
    const st = getComputedStyle(img); cv.style.transform = st.transform; const op = st.objectPosition.split(' ').map(v => /%/.test(v) ? parseFloat(v) / 100 : .5); const t = now / 1000, qui = now - mano < (touch ? 1200 : 5000), a = v => 1 - Math.exp(-dt * v);
    const ax = .5 + Math.sin(t * .42) * .34, ay = .44 + Math.sin(t * .63 + 1) * .2; lx += ((qui ? tx : ax) - lx) * a(qui ? 9 : 1.5); ly += ((qui ? ty : ay) - ly) * a(qui ? 9 : 1.5); Li += (1 - Li) * a(1);
    const ri = img.naturalWidth / img.naturalHeight, rb = w / h; gl.uniform2f(U.cov, ri > rb ? rb / ri : 1, ri > rb ? 1 : ri / rb); gl.uniform2f(U.pos, op[0], op[1] ?? .5); gl.uniform2f(U.res, w, h); gl.uniform2f(U.L, lx, ly); gl.uniform1f(U.t, t % 600); gl.uniform1f(U.Li, Li); gl.uniform1f(U.polv, polv); gl.uniform1f(U.forza, forza); gl.uniform1f(U.ril, ril);
    gl.drawArrays(gl.TRIANGLES, 0, 3); }
}
const h = document.querySelector('.phead .bg img'); if (h) posa(h, { polv: 1, forza: 1 });
const g = document.querySelector('.gal > figure:first-child img'); if (g) posa(g, { polv: 0, forza: .8 });
