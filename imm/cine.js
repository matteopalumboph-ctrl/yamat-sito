/* Yamat · «Porta la luce» (24/12). Il film del bosco passa da qui prima di arrivare allo schermo.
   Ogni fotogramma viene riilluminato: il rilievo di muschio, corteccia e cemento si ricava dalla luminosità dell'immagine e
   risponde alla fiamma di chi visita. Nei passaggi il bosco è al buio; quando si arriva a una candela è lei a svelare la scena.
   In più, come su pellicola: foschia illuminata, aria calda che trema sopra le fiamme, alone, fuoco che si sposta, grana.
   Se WebGL2 manca o qualcosa va storto resta il film di prima, intatto. */
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
/* le luci vere: solo il chiaro caldo, per l'alone */
const FS_LUCI = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D F;
void main(){ vec3 c=textureLod(F,uv,2.).rgb; c*=c; float l=max(c.r,max(c.g,c.b)); float k=smoothstep(.34,.95,l)*smoothstep(-.05,.3,c.r-c.b*.8); o=vec4(c*k,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D F,B; uniform vec2 res,L,par,fc; uniform vec4 fl[3];
uniform vec4 et[2]; uniform vec3 spe; uniform vec4 guida; uniform float t,ar,brz,acceso,Li,buio,raggio,sosta,fuoco,entra,qual,vel,nebbia,riga;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float gra(vec2 f,float s){ uvec3 v=uvec3(uint(f.x),uint(f.y),uint(s*24.)); v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; return float(v.x>>8u)/16777216.; }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.55+vn(p*2.07+3.1)*.28+vn(p*4.3+7.7)*.17; }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
vec3 mor(sampler2D s,vec2 u,float l){ /* quattro campioni sfalsati: gli aloni larghi restano morbidi */
  vec2 d=exp2(l)*.6/vec2(textureSize(s,0)); return (textureLod(s,u+d*vec2(.5,1.),l).rgb+textureLod(s,u+d*vec2(-1.,.5),l).rgb+textureLod(s,u+d*vec2(1.,-.5),l).rgb+textureLod(s,u+d*vec2(-.5,-1.),l).rgb)*.25; }
void main(){
  vec2 A=vec2(ar,1.), u=uv;
  /* l'immagine respira appena, come il fotogramma nel proiettore, e si sposta con lo sguardo */
  u=(u-.5)*.982+.5+par+vec2(vn(vec2(t*1.7,1.)),vn(vec2(t*1.9,5.)))*.0009;
  /* aria calda sopra ogni fiamma */
  vec2 q=vec2(0.);
  for(int i=0;i<3;i++){ vec4 f=fl[i]; if(f.w<=0.) continue; vec2 d=(uv-f.xy)*A; float s=f.z, su=-d.y/s;
    float w=smoothstep(.2,1.2,su)*(1.-smoothstep(2.,6.5,su))*exp(-pow(d.x/(s*(.5+su*.22)),2.)); q+=vec2(vn(vec2(d.x/s*3.,d.y/s*2.2+t*3.4))-.5,vn(vec2(d.x/s*3.+9.,d.y/s*2.2+t*3.))-.5)*w*s*.13*f.w; }
  { vec2 d=(uv-L)*A; float su=-d.y/.05,w=smoothstep(.1,1.,su)*(1.-smoothstep(1.5,4.5,su))*exp(-pow(d.x/(.035+su*.006),2.))*min(Li,1.); q+=(vec2(vn(vec2(d.x*50.,d.y*34.+t*3.6)),vn(vec2(d.x*50.+9.,d.y*34.+t*3.2)))-.5)*w*.006; }
  u+=q/A;
  /* le etichette: qui dentro la carta resta carta, com'è nel film */
  float eti=0.; for(int i=0;i<2;i++){ vec4 e=et[i]; if(e.z<=0.) continue; vec2 d=abs(uv-e.xy)/e.zw; eti=max(eti,(1.-smoothstep(1.,1.6,d.x))*(1.-smoothstep(1.,1.5,d.y))); }
  /* fuoco: nitido sulla candela, il resto cede piano */
  float dp=length((uv-fc)*A*vec2(1.,.9)), coc=fuoco*smoothstep(.34,1.05,dp)*(1.-eti);
  vec3 c;
  if(coc>.02&&qual>.5){ vec3 s=vec3(0.); float n=0.; float rr=coc*.0085; float ld=log2(max(1.,rr*res.y*.42));
    for(int i=0;i<10;i++){ float a=float(i)*2.39996,r=sqrt((float(i)+.5)/10.)*rr; vec3 k=textureLod(F,u+vec2(cos(a),sin(a))*r/A,ld).rgb; float w=1.+lum(k)*lum(k)*5.; s+=k*w; n+=w; } c=s/n; }
  else c=textureLod(F,u,0.).rgb;
  /* fiamma bassa: è la fiamma vera del film, rimpicciolita dalla base; attorno si ricostruisce il bosco dei suoi lati.
     spe 1 = bassa, 0 = com'è nel film, sotto zero = guizzo quando la si tocca */
  float via=0.; for(int i=0;i<3;i++){ vec4 f=fl[i]; if(f.w<=0.||abs(spe[i])<.004) continue; vec2 d=(uv-f.xy)*A/f.z; float y=d.y-brz;
    float m=smoothstep(0.,.12,abs(spe[i]))*exp(-pow(abs(d.x)/.52,4.))*smoothstep(-2.2,-1.6,y)*(1.-smoothstep(-.10,.02,y)); if(m<=.002) continue;
    float lato=.72, k=smoothstep(-lato,lato,d.x); vec2 g=vec2(f.z/ar,0.);
    vec3 sx=textureLod(F,u+g*(-lato-d.x),3.5).rgb*.35+textureLod(F,u+g*(-lato-.45-d.x*.5),4.5).rgb*.65, dx=textureLod(F,u+g*(lato-d.x),3.5).rgb*.35+textureLod(F,u+g*(lato+.45-d.x*.5),4.5).rgb*.65;
    float ls=lum(sx),ld2=lum(dx); k=mix(k,smoothstep(-.10,.10,ls-ld2),smoothstep(.06,.16,abs(ls-ld2))); vec3 sf=min(mix(sx,dx,k),vec3(.46,.40,.34));
    float ky=1.-.46*spe[i],kx=1.-.30*spe[i]; vec2 e=vec2(d.x/kx,y/ky); vec3 fi=textureLod(F,u+(e-vec2(d.x,y))*f.z/A,0.).rgb;
    float w=exp(-pow(abs(e.x)/.40,4.))*smoothstep(-2.1,-1.5,e.y); c=mix(c,mix(sf,fi,w),m); via=max(via,m); }
  /* rilievo: due scale, la corteccia e la grana fine della materia */
  vec2 px=1./res; float e1=1.6,e2=7.;
  vec3 W=vec3(.3,.59,.11);
  #define S(d,l) dot(textureLod(F,u+(d)*px,l).rgb,W)
  float gx=(S(vec2(e1,0.),.6)-S(vec2(-e1,0.),.6))*2.3+(S(vec2(e2,0.),2.6)-S(vec2(-e2,0.),2.6))*1.25;
  float gy=(S(vec2(0.,e1),.6)-S(vec2(0.,-e1),.6))*2.3+(S(vec2(0.,e2),2.6)-S(vec2(0.,-e2),2.6))*1.25;
  vec3 N=normalize(vec3(-gx*(1.-eti)*(1.-via),-gy*(1.-eti)*(1.-via),.42));
  vec3 a=c*c; float la=lum(a);                       /* in luce lineare */
  float vivo=smoothstep(.16,.62,lum(mor(F,u,3.5)*mor(F,u,3.5)))*(1.-eti)*(1.-via)*acceso;   /* il chiaro che c'è già resta */
  /* la candela svela la scena: un'onda di luce che parte dalla fiamma */
  float dc=length((uv-fc)*A)+(fbm(uv*A*3.+t*.05)-.5)*.16;
  float svela=1.-smoothstep(raggio-.42,raggio,dc);
  float fronte=smoothstep(raggio-.5,raggio-.12,dc)*(1.-smoothstep(raggio-.12,raggio+.05,dc))*(1.-sosta);
  float amb=mix(1.-buio,1.,svela); amb=mix(amb,1.,vivo*.75);
  float notte=(1.-amb);
  float lit=0.; for(int i=0;i<3;i++){ vec4 f=fl[i]; if(f.w<=0.) continue; vec2 d=(uv-f.xy)*A; lit=max(lit,(1.-spe[i]*.62)*f.w*exp(-dot(d,d)*30.)); }
  amb=max(amb,min(1.,lit*.95)); notte=1.-amb;
  vec3 r=a*amb; r+=a*vec3(1.,.74,.45)*lit*(1.-svela)*.35; r=mix(r,vec3(lum(r))*vec3(.62,.86,1.08),notte*.42);
  /* la tua fiamma */
  vec2 dl=(L-uv)*A; float d2=dot(dl,dl); vec3 l=normalize(vec3(dl,.20));
  float tr=1.+.06*sin(t*9.1)+.05*sin(t*15.7)+.05*sin(t*3.3);
  float att=tr*Li/(1.+d2*17.)*smoothstep(1.05,.1,sqrt(d2));
  float dif=max(dot(N,l),0.); dif=mix(dif,dif*dif,.35);
  vec3 cal=vec3(1.,.60,.27);
  float spazio=mix(1.,.24,svela)*(1.-smoothstep(.12,.55,la)*.9); spazio=mix(spazio,mix(.62,.2,svela),eti);   /* etichette, fiori e cera chiara non si bruciano mai */
  r+=(a*2.9+a*la*2.)*cal*dif*att*spazio;
  vec3 hv=normalize(l+vec3(0.,0.,1.)); float sp=pow(max(dot(N,hv),0.),46.);
  r+=cal*sp*att*(.02+la*1.5)*spazio*1.1*(1.-eti);
  
  r+=a*vec3(1.,.72,.4)*fronte*1.1;
  /* foschia: si vede solo dove c'è luce */
  float fb=fbm(uv*A*vec2(2.1,3.4)+vec2(t*.035+par.x*8.,-t*.012)), fg=smoothstep(.34,.86,fb)*(.35+.65*smoothstep(0.,.75,uv.y));
  r+=vec3(1.,.55,.24)*fg*att*.05*nebbia; r+=vec3(.05,.075,.085)*fg*.18*(1.-svela*.8)*(1.-buio*.5)*nebbia;
  /* alone delle fiamme vere: largo e caldo, col bordo rosso della pellicola */
  vec2 ub=vec2(u.x,1.-u.y); vec3 b1=mor(B,ub,1.),b2=mor(B,ub,2.6),b3=mor(B,ub,4.2);
  r+=(b1*.10+b2*vec3(1.,.72,.45)*.24+b3*vec3(1.,.42,.17)*.44)*acceso*(1.-eti*.75);
  /* la luce che chiama: una fiamma lontana lungo il sentiero, nei passaggi */
  if(guida.z>0.){ vec2 d=(uv-guida.xy)*A; float q=dot(d,d),p=guida.z*(.82+.12*sin(t*7.3)+.06*sin(t*13.7)); r+=vec3(1.,.70,.36)*p*(exp(-q*52000.)*1.6+.0011/(q*9.+.0016)*.55)+a*vec3(1.,.66,.34)*p*3.2*exp(-q*15.); }
  for(int i=0;i<3;i++){ vec4 f=fl[i]; if(f.w<=0.) continue; vec2 d=(uv-f.xy)*A; float g=(1.-spe[i]*.62)*f.w*(.93+.07*sin(t*(7.+float(i)*2.3))+.05*sin(t*13.1+float(i)));
    r+=vec3(1.,.55,.22)*g*(.020/(1.+dot(d,d)*70.))*(1.+fg*2.2);
    r+=vec3(1.,.62,.34)*g*riga*exp(-abs(d.y)*230.)*exp(-abs(d.x)*4.6); }          /* riflesso anamorfico, sottile */
  /* pulviscolo: brilla quando passa nella luce */
  if(qual>.25) for(int k=0;k<3;k++){ float z=1.+float(k)*.8; vec2 g=uv*A*vec2(7.)*z+vec2(t*.05*z+par.x*30.*z,-t*.10/z-vel*z); vec2 id=floor(g),f=fract(g)-.5; float n=h1(id+float(k)*17.);
    vec2 of=(vec2(h1(id+3.),h1(id+9.))-.5)*.6; of+=.12*vec2(sin(t*.9+n*30.),cos(t*.7+n*20.)); float rr=mix(.05,.012,float(k)*.5)*(.6+n*.8); float d=length(f-of);
    float m=smoothstep(rr,rr*.25,d)*step(.62,n)*(.55+.45*sin(t*(1.+n*2.)+n*40.)); r+=cal*m*(att*.55*mix(.35,1.,float(k)*.5)+svela*.030); }
  /* apertura: dal nero, la prima fiamma */
  float dA=length((uv-vec2(.5,.56))*A); r*=smoothstep(0.,1.,clamp((entra*2.1-dA)*1.5,0.,1.));
  vec2 vg=(uv-.5)*vec2(1.,1.08); r*=1.-smoothstep(.30,.86,length(vg))*.42;
  r=max(r,0.); r=r*(1.+r*.10)/(1.+r*.16);                  /* spalla morbida: le fiamme non bruciano */
  vec3 k=sqrt(r);
  float gr=gra(gl_FragCoord.xy,t)+gra(gl_FragCoord.xy+vec2(311.,97.),t)-1.; k+=gr*.026*(1.-.6*lum(k));
  o=vec4(k,1.);
}`;

/* le fiamme del film, seguite a mano: [fotogramma, x, y] sul fotogramma intero 480x270 */
const FIAMME = [
  { i: 0, da: 150, a: 318, k: [[[150, 101, 130], [174, 99, 127], [232, 94, 122], [290, 75, 80], [318, 60, 40]]], alt: [.045, .15] },
  { i: 1, da: 440, a: 606, k: [[[440, 387, 122], [464, 387, 121], [522, 385, 120], [580, 381, 120], [606, 372, 118]]], alt: [.04, .05] },
  { i: 2, da: 676, a: 892, k: [[[676, 97, 111], [696, 96, 109], [754, 95, 111], [812, 102, 111], [870, 119, 105], [892, 124, 100]], [[676, 130, 121], [754, 130, 119], [812, 140, 119], [870, 177, 119], [892, 186, 116]], [[676, 73, 130], [754, 77, 129], [812, 83, 129], [870, 89, 135], [892, 91, 136]]], alt: [.04, .06] },
  { i: 3, da: 1008, a: 1136, k: [[[1008, 268, 156], [1044, 267, 155], [1102, 254, 154], [1136, 246, 153]]], alt: [.05, .06] },
  { i: 4, da: 1246, a: 1392, k: [[[1246, 227, 104], [1276, 225, 98], [1334, 222, 94], [1392, 221, 94]], [[1246, 254, 104], [1276, 257, 98], [1334, 260, 94], [1392, 262, 94]]], alt: [.075, .08] },
];
/* le etichette, seguite da _prova_cinema/etichette.py: [fotogramma, x0, y0, x1, y1] su 480x270 */
const ETICHETTE = [[[436,330.9,126.4,363.2,160.4],[448,319.5,127.3,348.5,157.8],[460,317.3,127.4,346.2,157.9],[472,314.9,127.6,343.9,158.3],[484,314.4,127.7,343.5,158.4],[496,314.1,127.7,343.4,158.6],[508,313.8,127.7,343.2,158.7],[520,313.5,127.8,342.9,158.9],[532,313.1,127.9,342.7,159.1],[544,312.8,127.9,342.4,159.3],[556,312.3,127.9,342.2,159.5],[568,311.8,127.9,341.9,159.7],[580,306.3,128.9,338.0,162.3],[592,307.9,128.8,339.7,162.4],[604,313.3,128.7,345.1,162.3],[616,323.8,129.0,355.4,162.3],[620,330.9,117.4,365.0,153.3]],[[436,384.0,128.1,419.8,168.3],[448,367.2,128.8,399.2,164.9],[460,365.0,129.0,397.1,165.2],[472,362.6,129.2,394.8,165.5],[484,362.3,129.3,394.6,165.6],[496,362.1,129.3,394.6,165.8],[508,362.0,129.4,394.6,166.1],[520,361.9,129.5,394.6,166.3],[532,361.7,129.5,394.6,166.5],[544,361.6,129.6,394.6,166.8],[556,361.3,129.7,394.5,167.0],[568,361.0,129.7,394.5,167.5],[580,357.5,130.8,393.6,171.3],[592,359.3,130.8,395.5,171.3],[604,365.2,130.7,401.3,171.2],[616,376.8,130.9,412.8,171.4],[620,388.2,119.4,427.2,163.2]],[[990,314.5,149.7,342.3,172.5],[1002,309.9,149.3,334.8,169.5],[1014,308.6,149.1,333.5,169.4],[1026,308.2,149.2,333.1,169.5],[1038,307.3,150.1,332.6,170.6],[1050,306.8,151.2,332.3,171.8],[1062,305.6,152.2,331.6,173.2],[1074,304.6,153.2,331.1,174.6],[1086,303.5,154.3,330.4,176.0],[1098,302.5,155.3,329.9,177.5],[1110,301.2,156.5,329.1,179.0],[1122,282.8,165.8,314.3,191.2],[1134,283.4,166.6,315.4,192.5],[1146,289.1,155.7,327.9,187.3]],[[1230,232.5,132.4,251.0,151.3],[1242,230.4,130.3,253.0,153.5],[1254,227.8,127.7,255.9,156.5],[1266,224.8,124.6,259.4,160.1],[1278,221.8,121.9,263.1,164.3],[1290,219.7,120.3,265.6,167.3],[1302,219.3,120.1,266.2,168.1],[1314,218.9,119.5,267.7,169.5],[1326,218.5,119.6,268.2,170.6],[1338,218.4,119.8,268.8,171.5],[1350,218.2,119.9,269.4,172.4],[1362,217.8,120.0,269.9,173.3],[1374,217.6,120.0,270.5,174.2],[1386,217.4,120.0,271.2,175.2],[1392,217.2,120.0,271.4,175.6]]];
const SCINTILLA = { 0: 1, 2: 1, 4: 1 };   /* le tappe dove la candela la accende chi visita */
const lin = (k, f) => { if (f <= k[0][0]) return [k[0][1], k[0][2]]; for (let i = 1; i < k.length; i++) if (f <= k[i][0]) { const u = (f - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return [k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u, k[i - 1][2] + (k[i][2] - k[i - 1][2]) * u] } const e = k[k.length - 1]; return [e[1], e[2]] };
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };

export function cinema(fc, opz = {}) {
  const M = window.__film; if (!M || !fc) return null;
  const cv = document.createElement('canvas'); cv.id = 'cine'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const touch = opz.touch;
  const comp = (tp, s) => { const x = gl.createShader(tp); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x };
  const prog = s => { const p = gl.createProgram(); gl.attachShader(p, comp(gl.VERTEX_SHADER, VS)); gl.attachShader(p, comp(gl.FRAGMENT_SHADER, s)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n) } return { p, u } };
  let P, PL; try { P = prog(FS); PL = prog(FS_LUCI) } catch (e) { console.warn('cine', e); return null }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x };
  const TF = tex(), TB = tex(), FB = gl.createFramebuffer(); let bw = 0, bh = 0;
  fc.after(cv); document.documentElement.classList.add('cine');
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); morto = true; document.documentElement.classList.remove('cine') });

  let morto = false, visto = -1, scala = 1, lento = 0, buoni = 0, prima = 0, entra = 0, sosta = 0, raggio = 0, buio = .3, fuoco = 0, Li = 0, vel = 0, curP = 0, nebbia = 0;
  const acc = FIAMME.map(q => q.k.map(() => SCINTILLA[q.i] ? 0 : 1)), tenuta = FIAMME.map(q => q.k.map(() => !SCINTILLA[q.i])); const guizzo = FIAMME.map(() => [0, 0, 0]), ultimoG = [-1e9, -1e9, -1e9], toccata = {}; let ultime = [], velP = 0, attesa = 0, guida = 0, acceso = 1;
  const invito = document.createElement('div'); invito.className = 'invito'; invito.setAttribute('aria-hidden', 'true'); cv.after(invito);
  let lx = .5, ly = .56, tx = .5, ty = .56, tocco = -1e9, mosso = -1e9, pxo = 0, pyo = 0, vis = 1, cap = -1, fx = .5, fy = .5, tw = 0, th = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth; ty = e.clientY / innerHeight; mosso = performance.now() }, { passive: true });
  const dito = e => { const d = e.touches[0]; if (!d) return; tx = d.clientX / innerWidth; ty = d.clientY / innerHeight - .05; tocco = performance.now() };
  addEventListener('touchstart', dito, { passive: true }); addEventListener('touchmove', dito, { passive: true });

  function suSchermo(x, y, f) { /* da coordinate del film (480x270) a frazione dello schermo */
    const v = M.view, W = fc.width, H = fc.height; let off = 0, FW = 1920;
    if (M.set === 'm') { FW = 608; const c = M.F.fx ? M.F.fx[Math.min(M.F.n - 1, Math.max(0, Math.round(f)))] : .5; off = Math.min(Math.max(c * 1920 - 304, 0), 1312) }
    const k = v.iw * v.s / FW; const a = (v.ox + (x * 4 - off) * k) / W, b = (v.oy + y / 270 * v.ih * v.s) / H; return [(a - .5 - pxo * vis) / .982 + .5, (b - .5 - pyo * vis) / .982 + .5] }

  function giro(now, st) {
    if (morto || !M.F || !M.ready) return;
    const dt = Math.min(.05, (now - prima) / 1000 || .016); prima = now; const t = now / 1000;
    /* se il dispositivo fatica si abbassa la risoluzione, mai la fluidità */
    if (dt > .024) { if (++lento > 60 && scala <= .5) { morto = true; document.documentElement.classList.remove('cine'); return }   /* dispositivo troppo lento: resta il film di sempre */
      if (lento > 14 && scala > .5) { scala = Math.max(.5, scala - .14); lento = 0; buoni = 0 } } else { lento = Math.max(0, lento - .5); if (++buoni > 900 && scala < 1) { scala = Math.min(1, scala + .1); buoni = 0 } }
    const mx = touch ? .92 : 1, w = Math.max(2, Math.round(fc.width * mx * scala)), h = Math.max(2, Math.round(fc.height * mx * scala)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    /* il fotogramma nuovo sale sulla scheda grafica solo quando cambia */
    if (visto !== M.n) { visto = M.n; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TF);
      if (tw !== fc.width || th !== fc.height) { tw = fc.width; th = fc.height; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fc) } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, fc);
      gl.generateMipmap(gl.TEXTURE_2D);
      const nw = Math.max(2, fc.width >> 2), nh = Math.max(2, fc.height >> 2); gl.bindFramebuffer(gl.FRAMEBUFFER, FB); gl.bindTexture(gl.TEXTURE_2D, TB);
      if (nw !== bw || nh !== bh) { bw = nw; bh = nh; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, TB, 0) }
      gl.bindTexture(gl.TEXTURE_2D, TF); gl.viewport(0, 0, bw, bh); gl.useProgram(PL.p); gl.uniform1i(PL.u.F, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, TB); gl.generateMipmap(gl.TEXTURE_2D) }

    const f = M.cur, ar = cv.width / cv.height, passo = (v, a, k) => v + (a - v) * (1 - Math.exp(-dt * k));
    vel += (f - curP) * .004; curP = f;
    /* quale candela, e quanto ci si è vicini */
    const Q = FIAMME.find(q => f >= q.da && f <= q.a), luci = [];
    if (Q) { const s = M.set === 'm' ? 1 : 1, v = sm(Q.da, Q.da + 22, f) * (Q.i === 4 ? 1 : 1 - sm(Q.a - 16, Q.a, f)), al = Q.alt[0] + (Q.alt[1] - Q.alt[0]) * sm(Q.da + 80, Q.a - 26, f);
      Q.k.forEach(k => { const [x, y] = lin(k, f), p = suSchermo(x, y, f); luci.push([p[0], p[1], al * s * (M.view.ih * M.view.s / fc.height), v]) }); ultime = luci;
      const cx = luci.reduce((s, q) => s + q[0], 0) / luci.length, cy = luci.reduce((s, q) => s + q[1], 0) / luci.length; fx = cx; fy = cy + .06 }
    const intro0 = f < 110;
    /* arrivati: la candela svela il bosco. Ripartiti: torna la notte */
    const qui = !!Q && st.on >= 0; if (qui && cap !== Q.i) { cap = Q.i; raggio = 0 } if (!Q) cap = -1;
    /* la fiamma parte bassa e cresce da sola appena si arriva; chi la tocca, o ci passa sopra, la fa guizzare */
    let tutte = true; if (Q) { const T = tenuta[Q.i], N = acc[Q.i], G = guizzo[Q.i], vicino = touch ? .15 : .085; attesa = st.entrato && (qui || f > Q.da + 45) ? attesa + dt * (Math.abs(vel - velP) > 0 ? 1.8 : 1) : 0; velP = vel;
      const punta = (touch ? now - tocco < 500 : now - mosso < 4000) && qui; let prima = -1, chi = -1;
      luci.forEach((q, i) => { const d = Math.hypot((tx - q[0]) * ar, ty + (touch ? .05 : 0) - q[1]); if (punta && d < vicino && (prima < 0 || d < prima)) { prima = d; chi = i } if (attesa > .35 + i * .18) T[i] = true });
      if (chi >= 0 && now - ultimoG[chi] > (touch ? 520 : 1600)) { T[chi] = true; G[chi] = 1; ultimoG[chi] = now; toccata[Q.i] = true; opz.accendi && opz.accendi() }
      luci.forEach((q, i) => { N[i] = T[i] ? Math.min(1, N[i] + dt * 1.7) : 0; G[i] = Math.max(0, G[i] - dt * 1.1); q[3] *= 1 + G[i] * .9; if (N[i] < .25) tutte = false });
      const mostra = qui && SCINTILLA[Q.i] && !toccata[Q.i] && attesa > .9 && attesa < 9 && f < Q.a - 34; invito.classList.toggle('su', mostra);
      if (mostra) { const k = luci.length, testo = touch ? (k > 1 ? 'Tocca le fiamme' : 'Tocca la fiamma') : 'Avvicina la tua fiamma'; if (invito.textContent !== testo) invito.textContent = testo;
        const x = luci.reduce((s, q) => s + q[0], 0) / k, y = Math.min(...luci.map(q => q[1])); invito.style.transform = `translate(-50%,-100%) translate(${(Math.min(.74, Math.max(.26, x)) * innerWidth).toFixed(1)}px,${(Math.max(.14, y - .09) * cv.clientHeight).toFixed(1)}px)` }
    } else { attesa = 0; invito.classList.remove('su') }
    acceso = passo(acceso, tutte ? 1 : 0, tutte ? 3 : 9); guida = passo(guida, !Q && !intro0 && st.entrato ? 1 : 0, 1.6);
    raggio = qui && !tutte ? 0 : qui ? Math.min(2.7, raggio + dt * (.55 + raggio * .75)) : passo(raggio, 0, 1.7); sosta = qui ? sm(1.5, 2.6, raggio) : 0;
    const intro = intro0; buio = passo(buio, intro ? .34 : f > 1375 ? .3 : Q ? (tutte ? .36 : .66) : M.set === 'm' ? .5 : .62, 1.6); fuoco = passo(fuoco, qui ? .85 : Q ? .4 : .12, 1.6);
    nebbia = passo(nebbia, intro ? 0 : 1, 1.4);
    entra = st.entrato ? Math.min(1, entra + dt / 2.8) : 0;
    /* la tua luce: il mouse, il dito; se non c'è nessuno cammina da sola lungo il sentiero */
    const mano = touch ? now - tocco < 1400 : now - mosso < 6000, ax = Q ? fx + Math.sin(t * .5) * .2 : .5 + Math.sin(t * .43) * .24, ay = Q ? fy + .12 + Math.sin(t * .7) * .06 : .56 + Math.sin(t * .61) * .10;
    lx = passo(lx, mano ? tx : ax, mano ? 9 : 1.6); ly = passo(ly, mano ? ty : ay, mano ? 9 : 1.6);
    Li = passo(Li, st.entrato ? (intro ? .55 : mano ? 1.12 : .86) : 0, 1.4);
    if (!touch) { pxo = passo(pxo, (tx - .5) * -.013, 3); pyo = passo(pyo, (ty - .5) * -.008, 3) } const via = 1 - sm(-.1, .02, st.rel); vis = via;

    gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(P.p); const u = P.u; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TB); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TF);
    gl.uniform1i(u.F, 0); gl.uniform1i(u.B, 1); gl.uniform2f(u.res, cv.width, cv.height); gl.uniform2f(u.L, lx, ly); gl.uniform2f(u.par, pxo * via, pyo * via); gl.uniform2f(u.fc, fx, fy);
    const v = new Float32Array(12); luci.forEach((q, i) => v.set(q, i * 4)); gl.uniform4fv(u.fl, v); { const N = Q ? acc[Q.i] : [1, 1, 1], G = Q ? guizzo[Q.i] : [0, 0, 0], v = i => { const n = N[i] ?? 1; return 1 - n * n * (3 - 2 * n) - .55 * G[i] * G[i] }; gl.uniform3f(u.spe, v(0), v(1), v(2)) }
    const ev = new Float32Array(8); let ne = 0; for (const k of ETICHETTE) { if (ne > 1 || f < k[0][0] || f > k[k.length - 1][0]) continue; let i = 1; while (i < k.length - 1 && k[i][0] < f) i++; const a = k[i - 1], b = k[i], z = (f - a[0]) / (b[0] - a[0] || 1), n = j => a[j] + (b[j] - a[j]) * z, p0 = suSchermo(n(1), n(2), f), p1 = suSchermo(n(3), n(4) + (n(4) - n(2)) * .10, f);
      ev.set([(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p1[0] - p0[0]) * .56, (p1[1] - p0[1]) * .55], ne++ * 4) } gl.uniform4fv(u.et, ev);
    gl.uniform4f(u.guida, .5 + Math.sin(t * .31) * .07 + Math.sin(t * .83) * .015, (touch ? .36 : .47) + Math.sin(t * .47) * .03, guida, 0);
    for (const [n, x] of [['t', t % 600], ['ar', ar], ['Li', Li], ['acceso', .5 + .5 * acceso], ['brz', Q && Q.i === 2 ? .05 : Q && Q.i === 4 ? .42 : .3], ['buio', buio], ['raggio', raggio], ['sosta', sosta], ['fuoco', fuoco * via], ['entra', entra], ['qual', scala], ['vel', vel % 100], ['nebbia', nebbia], ['riga', .085 / Math.max(1, luci.length * .9)]]) gl.uniform1f(u[n], x);
    gl.drawArrays(gl.TRIANGLES, 0, 3); cv.style.opacity = fc.style.opacity;
  }
  return { giro, get stato() { return { scala, lx, ly, raggio, buio, fuoco, Li, acc, attesa, cap, entra, w: cv.width, h: cv.height } }, luce: () => [lx, ly], punti: () => ultime };
}
