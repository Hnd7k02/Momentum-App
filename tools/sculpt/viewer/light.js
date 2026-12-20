// Studio lighting in view space, with baked occlusion locked to the sculpture.
export const vertexShader = `
varying vec3 norm, pos, eye;
varying vec4 zonesA, zonesB, fabric;
attribute vec4 _groups_a, _groups_b, _surface;
void main() {
  pos = position * (536./1.75);
  zonesA=_groups_a;
  zonesB=_groups_b;
  fabric=_surface;
  norm=normalMatrix*normal;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  eye=-mv.xyz;
  gl_Position=projectionMatrix*mv;
}`;

export const fragmentShader = `
varying vec3 norm,pos,eye;
varying vec4 zonesA,zonesB,fabric;
uniform int selected;
uniform bool painted;
float sq(float t){return t*t;}
// Integrate a broad light across the terminator without a hard break.
float light(vec3 n,vec3 l,float w) {
  float d=dot(n,normalize(l));
  return .5*(d+sqrt(d*d+w*w));
}
float line(float t,float width){return exp(-sq(t/width));}
float mask(float d) {
  float feather=max(fwidth(d)*.55,.25);
  return smoothstep(-feather,feather,d);
}
void main(){
  vec3 n=normalize(norm),v=normalize(eye);
  float x=abs(pos.x),h=268.-pos.y;
  vec3 key=normalize(vec3(-.51,.975,.625));
  float k=light(n,key,.32);
  float fill=light(n,vec3(.81,.23,.54),.4);
  float bounce=light(n,vec3(.12,-1.,.12),.1);
  float fresnel=1.-clamp(dot(n,v),0.,1.);
  float side=light(n,vec3(.68,.62,-.59),.15);
  float left=light(n,vec3(-.75,.35,-.53),.12);
  float sky=light(n,vec3(.12,.93,-.49),.06);
  float ao=fabric.a;
  float waist=h-236.2+.00335*x*x;
  float cuff=320.-3.*line(x-54.,22.)-h;
  float cloth=mask(waist)*mask(cuff)*mask(68.-x);
  float sideSeam=line(pos.z-13.+.044*(h-275.),.51)*smoothstep(42.,50.,x)*step(8.,waist)*step(3.8,cuff);
  float seams=.57*sideSeam+line(waist-8.,.64)+line(cuff-3.8,.55);
  float edge=line(waist-7.3,.55)+line(cuff-3.25,.52)+line(waist,1.)+line(cuff,.8);
  vec3 grey=vec3(.635,.645,.684);
  vec3 textile=vec3(.258,.259,.31)*(1.-.39*seams+.34*edge+.036*step(waist,8.));
  float activeZone=0.;
  if(selected>=0 && selected<4)activeZone=zonesA[selected];
  if(selected>=4 && selected<7)activeZone=zonesB[selected-4];
  // Evaluate the boundaries on the surface instead of tracing triangle edges.
  float z=pos.z;
  float clavicle=103.1-.17*x-.0011*sq(x-26.)+1.2*line(x,5.);
  float fold=158.8-.0105*sq(x-21.)-1.82*line(x,6.)-3.15*line(x-51.,10.);
  float underarm=54.8-3.9*line(h-112.,14.)+3.45*smoothstep(119.,141.,h);
  float corner=max(0.,22.-z);
  float pec=mask(h-clavicle)*mask(fold-h-.058*corner*corner)*mask(underarm-x)*mask(z-1.2);
  float capBottom=143.6+.48*(x-67.)-.005*sq(x-69.)-4.85*line(z+9.,7.);
  float deltoid=mask(capBottom-h)*mask(h-92.)*mask(x-underarm)*mask(x-51.+.21*(h-96.));
  float armAxis=71.+.26*(h-150.);
  float frontArm=mask(z+14.-.049*(h-150.)-.04*(x-armAxis)-2.2*line(h-189.,14.));
  float arm=mask(x-armAxis+18.3)*mask(h-124.)*mask(x-55.8)*mask(193.4-h-4.25*sin(.155*(x-armAxis)));
  float biceps=arm*frontArm*(1.-deltoid)*(1.-pec);
  if(selected==0)activeZone=pec;
  if(selected==1)activeZone=deltoid;
  if(selected==2)activeZone=biceps;
  // Evaluate the knee and hem boundaries per fragment when selected.
  float thigh=mask(h-246.)*mask(376.-h)*mask(63.-x);
  float quad=mask(z+1.+.22*(x-34.));
  if(selected==7)activeZone=thigh*quad;
  if(selected==8)activeZone=thigh*(1.-quad);
  if(selected==9)activeZone=mask(h-398.)*mask(471.-h)*mask(-z)*mask(68.-x);
  float green=painted ? (selected<0?min(1.,pec+biceps):activeZone):0.;
  float gold=painted && selected<0 ? deltoid:0.;
  vec3 tint=mix(grey,vec3(.156,.79,.362),green);
  tint=mix(tint,vec3(1.24,.588,.031),gold);
  vec3 albedo=mix(tint,textile,cloth);
  // Studio key, fill, ceiling and low bounce. Warm pigment in the
  // direct light and cooler bounce on the neutral porcelain.
  vec3 lighting=vec3(.08,.08,.09)+vec3(.758,.75,.764)*k+vec3(.197,.197,.205)*fill;
  lighting+=vec3(.038,.038,.045)*bounce+vec3(.19,.20,.245)*sky;
  vec3 outLight=albedo*lighting*pow(ao,1.3);
  // Occlusion in the lower pectoral fold. The shadow is on the rib
  // cage and remains visible when the colour overlay is switched off.
  float tuck=line(h-fold-1.1,2.95)*smoothstep(16.,28.,z)*smoothstep(1.,10.,x);
  outLight*=1.-.33*tuck;
  float softbox=pow(max(0.,dot(n,normalize(vec3(-.29,.08,.96)))),6.);
  outLight+=ao*softbox*(1.-.72*cloth)*(1.-.79*max(green,gold))*vec3(.074,.074,.083);
  // Two soft strip lights define the edges of the larger muscle masses.
  float strip=pow(max(0.,dot(n,normalize(vec3(-.92,.24,.42)))),8.);
  float right=pow(max(0.,dot(n,normalize(vec3(.78,.50,.42)))),10.);
  float sheen=pow(max(0.,dot(n,normalize(v+key))),11.);
  float clear=(1.-.62*cloth)*(1.-.4*max(green,gold));
  outLight+=clear*ao*vec3(.128,.128,.145)*(strip+.75*right+.75*sheen);
  outLight+=pow(fresnel,2.25)*ao*(1.-.65*cloth)*vec3(.8,.85,.94)*(side+.82*left+.41*sky);
  // Shoulder rolloff retains the coloured highlights when the key and
  // rim lights overlap.
  vec3 over=max(vec3(0.),outLight-.735);
  outLight+=over/(1.+3.3*over)-over;
  // Fine, stationary dither breaks up long gradients in the matte finish.
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  outLight*=1.+grain*(.14+.15*cloth);
  gl_FragColor=vec4(outLight,1.);
  #include <colorspace_fragment>
}`;
