// Render a transparent bust directly from the shipped mesh for WidgetKit.
// The portrait is decorative and never encodes personal training data.
import { Mesh, PerspectiveCamera, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { studioMaterial, studioPalette } from '../../src/features/body/studio';

export async function render(data: string) {
  const bin = Uint8Array.from(atob(data), ch => ch.charCodeAt(0));
  const { scene } = await new GLTFLoader().parseAsync(bin.buffer, '');
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(720, 960);
  const camera = new PerspectiveCamera(12, .75, .01, 10);
  camera.position.set(1.95, 1.33, 2.12);
  camera.lookAt(0, 1.477, 0);
  const palette = studioPalette();
  scene.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const material = studioMaterial(mesh.material.name, palette);
    material.fragmentShader = material.fragmentShader.replace('gl_FragColor=vec4(outLight,1.);', `
      float violet=pow(1.-abs(dot(v,n)),2.);
      vec3 mint=vec3(.045,.18,.075)*light(n,vec3(.64,.61,.25),.08)*smoothstep(80.,123.,h);
      outLight=outLight*vec3(.49,.48,.60)+mint+vec3(.31,.075,.7)*violet;
      gl_FragColor=vec4(outLight,1.);
    `);
    mesh.material = material;
  });
  renderer.render(scene, camera);
  const png = renderer.domElement.toDataURL('image/png');
  renderer.dispose();
  return png;
}
