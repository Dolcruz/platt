// Ein Material für die ganze Knetwelt: Mond oder Sonne mit Schatten, Feuerschein, Lampenkegel, Fingerabdrücke, Holz, Garn.
import * as THREE from 'three';
const V3 = (...a) => new THREE.Vector3(...a);
export const LAMPEN = 4, FELD = 24;
export const U = {
  uZeit: { value: 0 }, uTick: { value: 0 }, uBoil: { value: new THREE.Vector2() }, tStoff: { value: null }, uKeyD: { value: V3(0, 1, 0) }, uKeyC: { value: V3(1, 1, 1) }, uHimmel: { value: V3() }, uBoden: { value: V3() }, uTag: { value: 0 },
  uFeuerP: { value: V3(0, 1.1, 0) }, uFeuerC: { value: V3() }, uGlut: { value: 1 }, uDunst: { value: V3() }, tSchatten: { value: null }, uSchattenM: { value: new THREE.Matrix4() }, tFeuer: { value: null },
  uLampP: { value: Array.from({ length: LAMPEN }, () => new THREE.Vector4()) }, uLampD: { value: Array.from({ length: LAMPEN }, () => new THREE.Vector4()) }, uLampen: { value: 0 }
};
const VERT = /* glsl */`
attribute vec4 aux;
#ifdef FX
attribute vec4 iFx,iD0,iD1,iD2,iSt;
// Knete gibt nach: eine Delle drückt nach innen, der Rand quillt auf, und der Abdruck bleibt
void delle(inout vec3 p,inout vec3 n,inout float ao,vec4 D,vec3 c,float R){
  vec3 d=p-D.xyz,u=normalize(c-D.xyz);float q=dot(d,d)/(R*R),f=D.w*exp(-q*1.6),w=D.w*.3*exp(-(q-1.7)*(q-1.7)*1.5);
  n=normalize(n+d*(2.56*f-2.1*w*(q-1.7))/R*dot(u,n));p+=u*(f*R*.8-w*R*.35);ao*=1.-.42*f;
}
#endif
uniform float uTick;uniform vec4 uFx;
varying vec3 vW,vN,vO,vG,vC;varying vec2 vU;varying vec4 vA,vF;
void main(){
  vec3 p=position,n=normal;vO=p;vG=n;vU=uv;vA=aux;vC=color.rgb*color.rgb;vF=uFx;
  int m=int(aux.z*15.9375+.5);
  if(m==3)p+=aux.w*vec3(.05*sin(uTick*.9+p.y*4.),.075*sin(uTick*.7+p.x*3.+p.z*2.),.11*sin(uTick*.8-p.x*3.4));
  #ifdef FX
  vec3 mi=vec3(0.,iFx.z*.5,0.);float dr=.2+iFx.z*.085;
  if(iD0.w>0.)delle(p,n,vA.x,iD0,mi,dr);if(iD1.w>0.)delle(p,n,vA.x,iD1,mi,dr);if(iD2.w>0.)delle(p,n,vA.x,iD2,mi,dr);
  if(iSt.w!=0.){vec3 a=iSt.xyz,q=p-mi;float l=1.+iSt.w,b=inversesqrt(l),t=dot(q,a);q=q*b+a*t*(l-b);p=q+mi;float o=dot(n,a);n=normalize(n/b+a*o*(1./l-1./b));p.y=max(p.y,position.y*min(1.,l));}
  #endif
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  if(m!=5)vC*=instanceColor;
  #endif
  #ifdef FX
  vF=iFx;
  #endif
  vec4 w=M*vec4(p,1.);vW=w.xyz;mat3 R=mat3(M);vN=vec3(dot(R[0],R[0]),dot(R[1],R[1]),dot(R[2],R[2]));vN=R*(n/max(vN,1e-8));
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG = /* glsl */`
uniform sampler2DArray tStoff;uniform highp sampler2DShadow tSchatten;uniform sampler2D tFeuer;uniform mat4 uSchattenM;
uniform vec2 uBoil;uniform vec3 uKeyD,uKeyC,uHimmel,uBoden,uFeuerP,uFeuerC,uDunst;uniform float uGlut,uTag,uSc,uTiefe,uZeit;uniform vec4 uLampP[${LAMPEN}],uLampD[${LAMPEN}];uniform int uLampen;
varying vec3 vW,vN,vO,vG,vC;varying vec2 vU;varying vec4 vA,vF;
float schatten(vec3 p){vec3 q=(uSchattenM*vec4(p,1.)).xyz;if(q.x<.01||q.x>.99||q.y<.01||q.y>.99)return 1.;const float t=.8/2048.;return .25*(texture(tSchatten,q+vec3(t,t*.4,0.))+texture(tSchatten,q+vec3(-t,-t*.4,0.))+texture(tSchatten,q+vec3(-t*.4,t,0.))+texture(tSchatten,q+vec3(t*.4,-t,0.)));}
void main(){
  int m=int(vA.z*15.9375+.5);vec3 N=normalize(vN),V=normalize(cameraPosition-vW),C=vC;float ao=vA.x,r=vA.y,h=0.;
  if(m==6){float f=abs(dot(N,V));vec3 c=C*uGlut*(vA.w>.5?mix(.6,1.35,f*f):2.2);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    return;}
  bool knete=m==0||m==7;vec2 uv,dx,dy;float lay=0.;
  if(knete){vec3 q=vO*uSc,qx=dFdx(q),qy=dFdy(q),a=abs(vG);if(a.x>a.y&&a.x>a.z){uv=q.zy;dx=qx.zy;dy=qy.zy;}else if(a.y>a.z){uv=q.xz+.37;dx=qx.xz;dy=qy.xz;}else{uv=q.xy+.71;dx=qx.xy;dy=qy.xy;}uv+=uBoil;}
  else{uv=vU;if(m==2)uv*=.5;dx=dFdx(uv);dy=dFdy(uv);lay=m==8?4.:float(m);}
  if(m!=4&&m!=5){
    vec3 t=textureGrad(tStoff,vec3(uv,lay),dx,dy).xyz;h=t.z-.5;float dp=m==0?1.8*uTiefe:m==1?1.:m==2?1.3:m==3?1.2:m==7?.3:.5;
    vec3 px=dFdx(vW),py=dFdy(vW),T=px*dy.y-py*dx.y,B=py*dx.x-px*dy.x;float iv=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));float hand=dx.x*dy.y-dx.y*dy.x<0.?-1.:1.;
    N=normalize(N+(T*(t.x-.502)+B*(t.y-.502))*iv*hand*dp);
    if(m==0){r=clamp(r-h*.5,.2,1.);C*=1.+h*.6;}
    else if(m==1)C*=mix(vec3(.17,.08,.035),vec3(.72,.46,.26),t.z);
    else if(m==8)C*=.55+.75*t.z;else if(m!=7)C*=t.z*t.z*1.25;
  }
  #ifdef BODEN
  if(vA.w>.5){vec2 q=vW.xz,w=fwidth(q)+1e-4,g=abs(fract(q*2.+.5)-.5)*.5,G=abs(fract(q*.4+.5)-.5)*2.5;vec2 a=(1.-smoothstep(vec2(.007),.007+w,g))*min(vec2(1.),.014/w),b=(1.-smoothstep(vec2(.017),.017+w,G))*min(vec2(1.),.034/w);float l=max(max(a.x,a.y)*.32,max(b.x,b.y)*.85);C=mix(C,vec3(.56,.74,.42),l*smoothstep(24.,23.6,length(q)));}
  #endif
  if(m==5){float e=atan(length(vU),vC.r*2.-1.),k=max(.015,fwidth(e)*.7);vec3 w=mix(vec3(.93,.87,.68),vec3(.75,.32,.22),smoothstep(1.,1.9,e)),ir=mix(vec3(.95,.72,.12),vec3(.55,.2,.03),smoothstep(.3,.56,e));C=mix(ir,w,smoothstep(.565-k,.565+k,e))*smoothstep(.265-k,.265+k,e);r=.14;}
  if(vF.x>.001&&m!=5){float g=dot(C,vec3(.3,.5,.2)),k=smoothstep(.1,.03,abs(h+.06*sin(vO.x*9.+vO.y*7.)))*smoothstep(.35,1.,vF.x);C=mix(C,vec3(.72,.6,.47)*(g*.9+.28),vF.x*.85);C*=1.-.75*k;r=mix(r,.95,vF.x);}
  float sh=dot(N,uKeyD)>-.25?schatten(vW+N*.05):0.,nk=max(0.,(dot(N,uKeyD)+.22)/1.22);
  vec3 D=uKeyC*nk*sh*mix(ao,1.,.5),A=mix(uBoden,uHimmel,N.y*.5+.5)*ao;
  float gl=mix(2.,90.,pow(1.-r,2.2)),F=.045+.35*pow(1.-max(dot(N,V),0.),5.)*(1.-r),norm=(gl+8.)/26.;
  if(m==7){F=.75;gl=mix(8.,160.,1.-r);norm=(gl+8.)/26.;}
  vec3 S=uKeyC*sh*pow(max(dot(N,normalize(uKeyD+V)),0.),gl)*norm*F*max(dot(N,uKeyD),0.);
  // Feuerschein
  vec3 f=uFeuerP-vW;float d2=dot(f,f),fd=sqrt(d2);f/=fd;float fn=max(0.,(dot(N,f)+.25)/1.25);vec3 fc=uFeuerC/(1.+d2*.16+pow(max(0.,fd-2.),3.)*.012);
  #ifdef BODEN
  float bl=clamp((fd-1.)*.0012,.0004,.009);vec2 fq=vW.xz/${(FELD * 2).toFixed(1)}+.5;float fs=.25*(texture2D(tFeuer,fq+vec2(bl,bl*.3)).r+texture2D(tFeuer,fq+vec2(-bl,-bl*.3)).r+texture2D(tFeuer,fq+vec2(-bl*.3,bl)).r+texture2D(tFeuer,fq+vec2(bl*.3,-bl)).r);fc*=mix(.1,1.,fs);fn=mix(fn,1.,.35);
  #endif
  D+=fc*fn*mix(ao,1.,.35);S+=fc*pow(max(dot(N,normalize(f+V)),0.),gl)*norm*F*fn;
  for(int i=0;i<${LAMPEN};i++){if(i>=uLampen)break;vec3 l=uLampP[i].xyz-vW;float d=length(l);l/=d;float k=smoothstep(uLampD[i].w,mix(uLampD[i].w,1.,.55),dot(-l,uLampD[i].xyz))*uLampP[i].w/(1.+d*d*.012);if(k>.002){vec3 lc=vec3(1.,.72,.36)*k;D+=lc*max(0.,(dot(N,l)+.3)/1.3);S+=lc*pow(max(dot(N,normalize(l+V)),0.),gl)*norm*F;}}
  // zwei Softboxen als Glanz, wie im Studio
  vec3 R=reflect(-V,N);float g2=mix(3.,40.,1.-r);S+=(vec3(1.,.93,.82)*pow(max(dot(R,vec3(-.54,.65,.54)),0.),g2)+vec3(.55,.7,1.)*.6*pow(max(dot(R,vec3(.86,.37,-.37)),0.),g2))*F*ao*ao*mix(.7,1.5,uTag)*(1.2-r);
  float dn=pow(1.-max(dot(N,V),0.),2.5);if(m==0)D+=D*C*dn*.9;
  vec3 c=m==7?C*(D*.75+A)+S*(C+.12)+C*mix(uBoden,uHimmel,smoothstep(-.3,.5,R.y))*1.6*ao:C*(D+A)+S;
  if(m==5){vec3 o=normalize(cross(V,vec3(0.,1.,0.)+V.yzx*.01)),n=normalize(vN);float g=dot(n,normalize(V+cross(o,V)*.42-o*.3)),k=dot(n,normalize(V-cross(o,V)*.3+o*.34));c+=(smoothstep(.985,.9895,g)*.95+smoothstep(.9975,.999,k)*.4)*mix(.75,1.,uTag)*(1.-vF.x);} // Lichtpunkt im Auge, wandert mit dem Betrachter
  c+=vF.y*mix(C,vec3(1.,.85,.6),.6);
  c=mix(c,uDunst,smoothstep(16.,95.,length(cameraPosition-vW)*step(cameraPosition.y,9.))*.55);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const cache = new Map();
export function stoff({ sc = 1.05, tiefe = 1, fx = false, boden = false, seiten = THREE.FrontSide } = {}) {
  const k = [sc, tiefe, fx, boden, seiten].join(); if (cache.has(k)) return cache.get(k); const defines = {}; if (fx) defines.FX = 1; if (boden) defines.BODEN = 1;
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, defines, side: seiten, uniforms: {} }); m.uniforms = { ...U, uSc: { value: sc }, uTiefe: { value: tiefe }, uFx: { value: new THREE.Vector4() } }; cache.set(k, m); return m;
}
export const mitFx = o => { const a = stoff(o), u = a.uniforms; a.uniforms = {}; const m = a.clone(); a.uniforms = u; m.uniforms = { ...u, uFx: { value: new THREE.Vector4() } }; return m; }; // eigenes uFx für einzelne Teile

// Schatten: einmal vom Mond (Tiefenbild) und einmal vom Feuer, flach auf den Boden geworfen
export class Schatten {
  constructor(R, scene) {
    this.R = R; this.scene = scene; const S = 2048, t = this.t = new THREE.WebGLRenderTarget(S, S, { format: THREE.RedFormat, depthBuffer: true }); t.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; U.tSchatten.value = t.depthTexture;
    this.f = new THREE.WebGLRenderTarget(1024, 1024, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false }); U.tFeuer.value = this.f.texture;
    const r = FELD + 1.5; this.cam = new THREE.OrthographicCamera(-r, r, r, -r, 1, 110); this.top = new THREE.OrthographicCamera(-r, r, r, -r, 1, 80); this.top.position.set(0, 60, 0); this.top.lookAt(0, 0, 0); this.top.updateMatrixWorld(); for (const c of [this.cam, this.top]) c.layers.set(1);
    const head = 'void main(){mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\nM=modelMatrix*instanceMatrix;\n#endif\n vec4 w=M*vec4(position,1.);';
    this.dm = new THREE.ShaderMaterial({ vertexShader: head + 'gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 });
    this.fm = new THREE.ShaderMaterial({ uniforms: { uF: { value: V3() } }, vertexShader: 'uniform vec3 uF;' + head + `float k=uF.y-w.y;vec2 q=uF.xz*k+(w.xz-uF.xz)*uF.y;gl_Position=vec4(q/${FELD.toFixed(1)},0.,k);}`, fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', side: THREE.DoubleSide, depthTest: false, depthWrite: false }); this.n = 0; this.bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  }
  pass(rt, cam, mat, col) { const R = this.R, x = R.xr.enabled, old = R.getRenderTarget(), bg = this.scene.background; R.xr.enabled = false; this.scene.overrideMaterial = mat; this.scene.background = null; R.getClearColor(cc); const ca = R.getClearAlpha(); R.setClearColor(col, 1); R.setRenderTarget(rt); R.clear(); R.render(this.scene, cam); R.setRenderTarget(old); R.setClearColor(cc, ca); this.scene.overrideMaterial = null; this.scene.background = bg; R.xr.enabled = x; }
  mond() { const d = U.uKeyD.value; this.cam.position.copy(d).multiplyScalar(55); this.cam.lookAt(0, 0, 0); this.cam.updateMatrixWorld(); U.uSchattenM.value.copy(this.bias).multiply(this.cam.projectionMatrix).multiply(this.cam.matrixWorldInverse); this.pass(this.t, this.cam, this.dm, 0xffffff); }
  feuer(h = 1.7) { this.fm.uniforms.uF.value.set(U.uFeuerP.value.x, h, U.uFeuerP.value.z); this.pass(this.f, this.top, this.fm, 0xffffff); }
}
const cc = new THREE.Color();
