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
float light(vec3 n,vec3 l,float w) {return max(0.,(dot(n,normalize(l))+w)/(1.+w));}
float line(float t,float width){return exp(-sq(t/width));}
float mask(float d) {
  float feather=max(fwidth(d)*.55,.25);
  return smoothstep(-feather,feather,d);
}
void main(){
  vec3 n=normalize(norm),v=normalize(eye);
  float x=abs(pos.x),h=268.-pos.y;
  vec3 key=normalize(vec3(-.54,.88,.52));
  vec3 amb=vec3(.155,.158,.188);
  float k=light(n,key,.28);
  float fill=light(n,vec3(.82,.33,.45),.16);
  float bounce=light(n,vec3(-.3,-1.,.3),.1);
  float rim=pow(1.-max(0.,dot(n,v)),2.);
  float side=light(n,vec3(.64,.62,-.44),.12);
  float sheen=pow(max(0.,dot(n,normalize(v+key))),24.);
  float ao=fabric.a;
  float waist=h-239.+.0023*x*x;
  float cuff=320.-3.*line(x-54.,22.)-h;
  float cloth=mask(waist)*mask(cuff)*mask(68.-x);
  float seams=line(waist-8.,.64)+line(cuff-3.8,.55);
  float edge=line(waist-7.3,.55)+line(cuff-3.25,.52)+line(waist,1.)+line(cuff,.8);
  vec3 grey=vec3(.765,.757,.805);
  vec3 textile=vec3(.255,.251,.288)*(1.-.35*seams+.34*edge+.045*step(waist,8.));
  float activeZone=0.;
  if(selected>=0 && selected<4)activeZone=zonesA[selected];
  if(selected>=4 && selected<8)activeZone=zonesB[selected-4];
  if(selected>=8)activeZone=fabric[selected-8];
  // Evaluate the boundaries on the surface instead of tracing triangle edges.
  float z=pos.z;
  float clavicle=103.-.141*x+.0008*sq(x-14.);
  float fold=158.5-.012*sq(x-24.)-4.*line(x,6.);
  float underarm=54.5-3.9*line(h-124.,15.)+1.9*line(h-144.,12.);
  float pec=mask(h-clavicle)*mask(fold-h)*mask(underarm-x)*mask(z-6.);
  float capBottom=142.+4.1*sin(.145*(x-65.))+2.*line(z-8.,10.);
  float deltoid=mask(capBottom-h)*mask(h-95.)*mask(x-underarm)*mask(x-52.+.22*(h-96.));
  float armAxis=70.+.29*(h-150.);
  float frontArm=mask(z+6.+.095*(h-150.)-.06*(x-armAxis));
  float arm=mask(x-armAxis+16.8)*mask(h-125.)*mask(196.-h-3.6*sin(.205*(x-armAxis)));
  float biceps=arm*frontArm*(1.-deltoid)*(1.-pec);
  if(selected==0)activeZone=pec;
  if(selected==1)activeZone=deltoid;
  if(selected==2)activeZone=biceps;
  float green=painted ? (selected<0?min(1.,pec+biceps):activeZone):0.;
  float gold=painted && selected<0 ? deltoid:0.;
  vec3 tint=mix(grey,vec3(.131,.852,.44),green);
  tint=mix(tint,vec3(1.08,.591,.060),gold);
  vec3 albedo=mix(tint,textile,cloth);
  vec3 lighting=amb+vec3(.85,.85,.875)*k+vec3(.22,.22,.24)*fill+vec3(.102,.098,.121)*bounce;
  vec3 outLight=albedo*lighting*pow(ao,2.25);
  outLight+=(vec3(.185,.194,.215)*sheen+vec3(.71,.78,.955)*rim*side)*ao*(1.-.66*cloth);
  outLight+=vec3(.20,.22,.29)*pow(side,4.);
  gl_FragColor=vec4(outLight,1.);
  #include <colorspace_fragment>
}`;
