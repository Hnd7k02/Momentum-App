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
  // Large left softbox, blue sky above, white cards behind both flanks.
  vec3 key=normalize(vec3(-.69,.85,.54));
  float k=light(n,key,.18);
  float fill=light(n,vec3(.83,.4,.64),.18);
  float bounce=light(n,vec3(.27,-1.,.38),.03);
  float rim=pow(1.-clamp(dot(n,v),0.,1.),2.2);
  float side=light(n,vec3(.65,.67,-.55),.12);
  float left=light(n,vec3(-.86,.23,-.46),.06);
  float sheen=pow(max(0.,dot(n,normalize(v+key))),13.);
  float sky=light(n,vec3(.1,.99,-.28),.06);
  float ao=fabric.a;
  float waist=h-239.+.0023*x*x;
  float cuff=320.-3.*line(x-54.,22.)-h;
  float cloth=mask(waist)*mask(cuff)*mask(68.-x);
  float seams=line(waist-8.,.64)+line(cuff-3.8,.55);
  float edge=line(waist-7.3,.55)+line(cuff-3.25,.52)+line(waist,1.)+line(cuff,.8);
  vec3 grey=vec3(.706,.693,.742);
  vec3 textile=vec3(.255,.245,.287)*(1.-.35*seams+.34*edge+.045*step(waist,8.));
  float activeZone=0.;
  if(selected>=0 && selected<4)activeZone=zonesA[selected];
  if(selected>=4 && selected<8)activeZone=zonesB[selected-4];
  if(selected>=8)activeZone=fabric[selected-8];
  // Evaluate the boundaries on the surface instead of tracing triangle edges.
  float z=pos.z;
  float clavicle=103.-.176*x+.002*sq(x-26.)+1.3*line(x,5.);
  float fold=159.1-.011*sq(x-22.)-4.*line(x,6.)-4.*line(x-51.,10.);
  float underarm=53.-4.6*line(h-117.,17.)+2.*line(h-144.,15.);
  float pec=mask(h-clavicle)*mask(fold-h)*mask(underarm-x)*mask(z-.4);
  float capBottom=140.8+.42*(x-67.)-1.1*line(z-8.,7.);
  float deltoid=mask(capBottom-h)*mask(h-92.)*mask(x-underarm)*mask(x-51.+.21*(h-96.));
  float armAxis=73.+.272*(h-150.);
  float frontArm=mask(z+7.+.065*(h-150.)-.06*(x-armAxis));
  float arm=mask(x-armAxis+18.3)*mask(h-124.)*mask(195.-h-3.6*sin(.176*(x-armAxis)));
  float biceps=arm*frontArm*(1.-deltoid)*(1.-pec);
  if(selected==0)activeZone=pec;
  if(selected==1)activeZone=deltoid;
  if(selected==2)activeZone=biceps;
  float green=painted ? (selected<0?min(1.,pec+biceps):activeZone):0.;
  float gold=painted && selected<0 ? deltoid:0.;
  vec3 tint=mix(grey,vec3(.132,.87,.443),green);
  tint=mix(tint,vec3(1.13,.588,.054),gold);
  vec3 albedo=mix(tint,textile,cloth);
  vec3 lighting=vec3(.113,.112,.137)+vec3(.823,.818,.846)*k+vec3(.205,.205,.228)*fill;
  lighting+=vec3(.087,.088,.106)*bounce+vec3(.28,.29,.36)*sky;
  vec3 outLight=albedo*lighting*pow(ao,1.18);
  float gloss=(1.-.64*cloth)*(1.-.38*max(green,gold));
  outLight+=gloss*ao*(vec3(.098,.103,.125)*sheen+vec3(.095,.095,.115)*pow(side,3.));
  outLight+=vec3(.69,.72,.92)*(side+.6*left)*rim*ao*(1.-.60*cloth);
  // Fine, stationary dither breaks up long gradients in the matte finish.
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  outLight*=1.+grain*(.036+.055*cloth);
  gl_FragColor=vec4(outLight,1.);
  #include <colorspace_fragment>
}`;
