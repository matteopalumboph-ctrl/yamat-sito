/* Yamat · il sigillo (24/12). La scena è la foto VERA del coperchio dello Scrigno (nastro d'organza, carta telata, ceralacca con la Y).
   La cera che cola è la cera di quella foto; dopo il timbro resta la foto originale. Il programma aggiunge solo luce, colata e ombra.
   Strati creati da _prova_cinema/strati.py. */
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D F,A,B;   /* F coperchio vero senza sigillo · A la sua cera, liscia · B la sua cera, timbrata */
uniform vec2 res,C,L; uniform float t,cola,liq,impr,tz,ta,Z,polv,col,buio;
const vec2 DF=vec2(1536.,2500.), B0=vec2(300.,1210.), DB=vec2(880.,690.), CC=vec2(721.,1532.);
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float gra(vec2 f,float s){ uvec3 v=uvec3(uint(f.x),uint(f.y),uint(s*24.)); v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; return float(v.x>>8u)/16777216.; }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1+4.)*.3+vn(p*4.3+9.)*.2; }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
vec2 cresce(vec2 P){ vec2 d=P-CC; float a=atan(d.y,d.x),k=(1.-cola); vec2 q=vec2(cos(a),sin(a)); float g=max(cola*(1.+k*(.34*(vn(q*1.6+4.)-.5)+.12*(vn(q*4.+9.)-.5))),.001); return CC+d/g; }
vec4 cera(vec2 P,float l){ vec2 u=(cresce(P)-B0)/DB; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec4(0.); return textureLod(A,u,l); }
void main(){
  vec2 P=CC+(uv*res-C)/Z, lp=CC+(L-C)/Z; float m=min(res.x,res.y)/Z;      /* P: punto sulla foto, in pixel della foto */
  vec3 c=textureLod(F,P/DF,0.).rgb; c*=c; float base=lum(c);
  /* la cera cola: è quella della foto, che cresce dal centro e si muove finché è calda */
  if(cola>.01){ vec2 d=P-CC; float r=length(d*vec2(1.,1.35)); vec2 os=vec2(16.,30.)*cola; float s=cera(P-os,4.).a; c*=1.-.50*s*(1.-impr);
    vec2 w=normalize(d+.01)*sin(r*.075-t*11.)*3.2*liq*exp(-r/240.); vec4 k=cera(P+w,0.); vec3 a=k.rgb*k.rgb;
    float gx=cera(P+w+vec2(9.,0.),3.4).a-cera(P+w-vec2(9.,0.),3.4).a, gy=cera(P+w+vec2(0.,9.),3.4).a-cera(P+w-vec2(0.,9.),3.4).a;
    vec3 n=normalize(vec3(-gx*2.6+sin(r*.075-t*11.)*.10*liq+(fbm(P*.006+3.)-.5)*.22,-gy*2.6+(fbm(P*.006+8.)-.5)*.22,.8));
    vec3 l=normalize(vec3(lp-P,170.)),hv=normalize(l+vec3(0.,.35,1.)); float sp=pow(max(dot(n,hv),0.),mix(50.,130.,liq));
    vec3 fin=normalize(vec3(-.62,-.62,.55)); float s2=pow(max(dot(n,normalize(fin+vec3(0.,0.,1.))),0.),44.);
    float cal=liq*.55+(1.-cola)*.25; a=a*(1.+cal*vec3(.9,.45,.25))+vec3(.10,.012,.004)*cal; a+=vec3(1.,.74,.46)*(sp*.55+s2*.30);
    c=mix(c,a,k.a*(1.-impr)); }
  if(impr>0.){ vec2 u=(P-B0)/DB; vec2 q=min(u,1.-u); float f=smoothstep(0.,.045,min(q.x,q.y)); if(f>0.){ vec4 k=textureLod(B,u,0.); c=mix(c,k.rgb*k.rgb,f*impr); } }
  /* il filo di cera che scende */
  if(col>0.){ float y=(CC.y-P.y); float x=P.x-CC.x-sin(P.y*.012+t*2.)*3.-y*.05; float w=mix(15.,8.5,clamp(y/500.,0.,1.))*(1.+.12*sin(P.y*.03+t*9.)); float bl=2.5+y*.022; float a=(1.-smoothstep(w-bl,w+bl,abs(x)))*smoothstep(-14.,6.,y)*col;
    float e=x/w; vec3 k=vec3(.26,.030,.010)*(.55+.6*(1.-e*e))+vec3(1.,.72,.45)*exp(-pow((e+.42)*4.,2.))*.42; c=mix(c,k,a); }
  /* la luce: il sole della foto resta basso, la fiamma di chi visita accende la materia */
  float e=1.1; float gx=lum(textureLod(F,(P+vec2(e,0.))/DF,.3).rgb-textureLod(F,(P-vec2(e,0.))/DF,.3).rgb), gy=lum(textureLod(F,(P+vec2(0.,e))/DF,.3).rgb-textureLod(F,(P-vec2(0.,e))/DF,.3).rgb);
  vec2 dl=(lp-P)/m; float d2=dot(dl,dl); vec3 l=normalize(vec3(dl,.30)),N=normalize(vec3(-gx*2.2,-gy*2.2,.6));
  float tr=1.+.05*sin(t*9.1)+.04*sin(t*15.7)+.05*sin(t*3.3); float at=tr/(1.+d2*5.5);
  c*=.20+vec3(1.,.80,.56)*at*(.35+.75*max(dot(N,l),0.))*1.12;
  /* il timbro: fuori fuoco solo mentre scende e sale; fermo sulla cera è nitido: piastra d'ottone tornita, ghiera e manico di noce */
  if(ta>0.){ vec2 q=(P-vec2(748.,1492.)-vec2(430.,-1050.)*tz)/vec2(1.,.80); float r=length(q),R=212.+330.*tz,bl=1.6+222.*pow(tz,.7); float om=1.-smoothstep(R-bl*.3,R+90.+260.*tz,length(q-vec2(30.,60.)*(1.+tz*4.))); c*=1.-om*.62*ta;
    float al=(1.-smoothstep(R-bl,R+bl,r))*ta; float an=atan(q.y,q.x); float gir=max(0.,.5+.5*cos(an+2.3)),gi2=max(0.,.5+.5*cos(an-.7)); float orlo=exp(-pow((r-R*.90)/(9.+bl*.55),2.)),f2=exp(-pow((r-R*.52)/(16.+bl*.6),2.));
    float sp=.72+.56*fbm(vec2(r*.16,dot(q/max(r,1.),vec2(.6,.8))*1.4)); vec3 k=vec3(.20,.088,.018)*(.16+.95*pow(gir,1.6))*sp*(1.-.35*smoothstep(.93,1.,r/R))+vec3(.80,.38,.09)*orlo*(.07+pow(gir,5.)*.95+pow(gi2,14.)*.22)+vec3(.55,.25,.06)*f2*(.03+pow(gir,7.)*.38); c=mix(c,k*(.55+.6*at),al);
    float sc=1.+1.55*tz; vec2 b=(P-vec2(748.,1492.)-vec2(430.,-1050.)*tz)/sc; float h=dot(b,vec2(.36,-.933)),w=dot(b,vec2(.933,.36)),bb=bl/sc*.8+1.2;
    float gh=1.-smoothstep(96.,100.,h), wr=mix(44.+46.*smoothstep(120.,400.,h),76.-8.*smoothstep(20.,90.,h),gh); wr*=sqrt(max(0.,1.-pow(max(0.,(h-470.)/95.),2.)))*sqrt(max(0.,1.-pow(max(0.,-h/42.),2.)));
    float am=(1.-smoothstep(wr-bb,wr+bb,abs(w)))*step(-44.,h)*step(h,566.)*ta, n=clamp(w/max(wr,1.),-1.,1.);
    c*=1.-(1.-smoothstep(wr,wr+46.,abs(w+34.)))*smoothstep(-70.,90.,h)*(1.-smoothstep(150.,260.,h))*al*.45;
    float dif=max(0.,.25+.75*sqrt(max(0.,1.-n*n))*.8+n*.35), luc=exp(-pow((n-.42)/.13,2.)), lu2=exp(-pow((n+.62)/.10,2.));
    vec3 leg=vec3(.115,.040,.014)*dif*(.6+.8*fbm(vec2(w*.11,h*.012+4.)))+vec3(.55,.34,.18)*luc*.26+vec3(.3,.14,.06)*lu2*.10;
    vec3 ott=vec3(.30,.135,.028)*dif*(.8+.25*sin(h*.55))+vec3(1.,.66,.28)*luc*.62+vec3(.7,.36,.12)*lu2*.22; c=mix(c,mix(leg,ott,gh)*(.6+.6*at),am); }
  if(polv>0.){ for(int k=0;k<2;k++){ float z=9.+float(k)*7.; vec2 g=(P-CC)/m*z+vec2(0.,-t*.25); vec2 id=floor(g),f=fract(g)-.5; float n=h1(id+float(k)*13.); vec2 of=(vec2(h1(id+3.),h1(id+8.))-.5)*.6; float d=length(f-of); c+=vec3(1.,.70,.32)*smoothstep(.045*n,.0,d)*step(.6,n)*polv*(.5+.5*sin(t*4.*n+n*40.))*exp(-length((P-CC)/m)*2.6)*.8; } }
  /* il buio attorno: il testo si legge, la foto non mostra mai il suo bordo */
  vec2 vg=(uv*res-C)/min(res.x,res.y); c*=1.-smoothstep(.34,1.02,length(vg*vec2(.95,1.)))*.90;
  float bx=smoothstep(0.,buio,P.x)*(1.-smoothstep(1536.-buio*.12,1536.,P.x))*(1.-smoothstep(2200.,2490.,P.y))*smoothstep(0.,120.,P.y);
  c=c*(1.+c*.05)/(1.+c*.16); vec3 k=sqrt(max(c,0.)); k=mix(vec3(.027,.043,.035),k,bx); k+=(gra(gl_FragCoord.xy,t)+gra(gl_FragCoord.xy+vec2(311.,97.),t)-1.)*.022; o=vec4(k,1.);
}`;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };

export function sigillo(root, S, { touch, reduce }) {
  const cv = root.querySelector('canvas'), btn = root.querySelector('.premi'), sc = btn.querySelector('span'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) { root.remove(); return null }
  const comp = (tp, s) => { const x = gl.createShader(tp); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x };
  const pr = gl.createProgram(); try { gl.attachShader(pr, comp(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, comp(gl.FRAGMENT_SHADER, FS)) } catch (e) { console.warn('sigillo', e); root.remove(); return null }
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); const U = n => gl.getUniformLocation(pr, n), u = {}; ['res', 'C', 'L', 't', 'cola', 'liq', 'impr', 'tz', 'ta', 'Z', 'polv', 'col', 'buio', 'F', 'A', 'B'].forEach(n => u[n] = U(n));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  let pronte = 0; ['coperchio', 'cera_liscia', 'cera_y'].forEach((n, i) => { const x = gl.createTexture(), im = new Image(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    im.onload = () => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); pronte++ };
    im.src = new URL(`./${n}.webp`, import.meta.url).href; gl.uniform1i(u[['F', 'A', 'B'][i]], i) });

  /* fase: 0 si cola · 1 cera pronta, si aspetta il timbro · 2 il timbro scende e resta giù finché si tiene · 3 si alza · 4 fatto */
  let fase = 0, tiene = false, cola = 0, liq = 0, impr = 0, tz = 1, ta = 0, polv = 0, giu = 0, Z = 0, vivo = false, prima = 0, scala = 1, lento = 0, lx = .7, ly = .3, tx = .7, ty = .3, mano = -1e9, scossa = 0, goccia = 0;
  const testo = (a, l) => { sc.innerHTML = a; btn.setAttribute('aria-label', l) }; testo('Tieni<br>premuto', 'Tieni premuto per far colare la ceralacca');
  const via = e => { if (tiene) return; tiene = true; root.classList.add('tiene'); if (fase === 1) { fase = 2; giu = 0; tz = 1 } };
  const lascia = () => { tiene = false; root.classList.remove('tiene') };
  let torna = false, y0 = 0; btn.addEventListener('pointermove', e => { if (tiene && e.pointerType === 'touch' && Math.abs(e.clientY - y0) > 10) { lascia(); if (fase === 0) torna = true; else if (fase === 2 && giu < .5) { fase = 1; ta = 0; tz = 1 } } });
  btn.addEventListener('pointerdown', e => { y0 = e.clientY; torna = false; try { btn.setPointerCapture(e.pointerId) } catch (x) {} via(e) }); btn.addEventListener('pointerup', lascia); btn.addEventListener('pointercancel', () => { lascia(); if (fase === 0) torna = true }); btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) via(e) } }); btn.addEventListener('keyup', lascia); btn.addEventListener('blur', lascia);
  root.querySelector('.rifai').addEventListener('click', () => { fase = 0; cola = liq = impr = ta = polv = 0; tz = 1; btn.style.setProperty('--v', 0); testo('Tieni<br>premuto', 'Tieni premuto per far colare la ceralacca'); root.classList.remove('fatto'); btn.focus({ preventScroll: true }) });
  root.addEventListener('pointermove', e => { const r = root.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; mano = performance.now() }, { passive: true });
  new IntersectionObserver(es => { vivo = es[0].isIntersecting; if (vivo) { prima = performance.now(); requestAnimationFrame(giro) } else lascia() }).observe(root);

  function giro(now) {
    if (!vivo) return; requestAnimationFrame(giro); const dt = Math.min(.05, (now - prima) / 1000); prima = now; const t = now / 1000, passo = (v, a, k) => v + (a - v) * (1 - Math.exp(-dt * k));
    if (dt > .024) { if (++lento > 14 && scala > .5) { scala -= .15; lento = 0 } } else lento = Math.max(0, lento - .5);
    const d = Math.min(devicePixelRatio || 1, touch ? 2 : 1.5) * scala, w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; Z = 0 } if (pronte < 3) return;
    if (torna && !tiene && fase === 0) { cola = Math.max(0, cola - dt * 1.4); if (!cola) torna = false }
    if (fase === 0) { if (tiene) { cola = Math.min(1, cola + dt / 2.4); S.versa && S.versa(true) } else S.versa && S.versa(false); btn.style.setProperty('--v', cola.toFixed(3)); if (cola >= 1) { fase = 1; S.versa && S.versa(false); testo('Premi il<br>sigillo', 'Premi il sigillo nella ceralacca') } }
    liq = passo(liq, fase === 0 && tiene ? 1 : 0, tiene ? 5 : 1.1); goccia = passo(goccia, fase === 0 && tiene && cola < .97 ? 1 : 0, 9);
    if (fase === 1) { ta = passo(ta, .0, 6) }
    if (fase === 2) { ta = 1; const a = giu; giu += dt; tz = giu < .62 ? 1 - Math.pow(giu / .62, 2.6) : 0; if (a < .62 && giu >= .62) { impr = 1; scossa = 1; S.timbro && S.timbro(); navigator.vibrate && navigator.vibrate([18, 30, 40]) } if (giu > 1.35 && (!tiene || giu > 2.4)) { fase = 3; giu = 0 } }
    if (fase === 3) { giu += dt; tz = Math.pow(Math.min(1, giu / 1.15), 1.7); ta = 1; polv = sm(.1, .5, giu); if (giu > .75 && !root.classList.contains('fatto')) { root.classList.add('fatto'); S.brilla && S.brilla() } if (giu > 1.2) { fase = 4; ta = 0 } }
    if (fase === 4) polv = passo(polv, .16, .7);
    scossa = Math.max(0, scossa - dt * 3.2);
    const alto = innerWidth <= 800 || innerWidth / innerHeight < .8, m = Math.min(w, h); let cx = alto ? w * .5 : w * .685, cy = h * .52;
    /* la cera sta sempre sotto la barra del menu, con aria attorno */
    const barra = (document.querySelector('header, .nav')?.offsetHeight || 72) * d, q = alto ? Math.min(w * .00094, h * .255 / 463, (h * .52 - barra) / 520) : Math.max(w * .40 / 815, h * .60 / 1000); if (alto) cy = Math.max(barra + 14 * d + 236 * q * 1.05, h * .355); cx += Math.sin(t * 90) * scossa * scossa * m * .006; cy += Math.cos(t * 77) * scossa * scossa * m * .008;
    const Zt = q * (fase >= 3 ? 1.05 : 1 + cola * .03); Z = Z ? passo(Z, Zt, 1.5) : Zt;
    const libera = now - mano > (touch ? 900 : 5000) || tiene || (touch && fase === 4); lx = passo(lx, libera ? cx / w + Math.sin(t * .55) * (alto ? .36 : .17) : tx, libera ? 1.6 : 8); ly = passo(ly, libera ? cy / h - (alto ? .10 : .2) + Math.sin(t * .8) * .07 : ty, libera ? 1.6 : 8);
    gl.viewport(0, 0, w, h); gl.uniform2f(u.res, w, h); gl.uniform2f(u.C, cx, cy); gl.uniform2f(u.L, lx * w, ly * h);
    for (const [n, v] of [['t', t % 600], ['cola', cola ? .12 + .88 * Math.pow(cola, .6) : 0], ['liq', liq], ['impr', impr], ['tz', tz], ['ta', ta], ['Z', Z], ['polv', polv], ['col', goccia], ['buio', alto ? 1 : 620]]) gl.uniform1f(u[n], v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { get stato() { return { fase, cola, impr, tz, ta, scala, w: cv.width, h: cv.height } } };
}
