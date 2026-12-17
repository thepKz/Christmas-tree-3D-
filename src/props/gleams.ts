import * as THREE from 'three';
import type { Ctx } from '../types';

const gold = new THREE.Color(1,.49,.113);
const pearl = new THREE.Color(.8,.84,1);
const night = new THREE.Color(0,0,0);

export class Gleams {
  readonly mesh: THREE.InstancedMesh;
  private readonly layout: THREE.InstancedBufferAttribute;
  private readonly matrix = new THREE.Matrix4();
  private readonly tint = new THREE.Color();

  constructor(ctx: Ctx) {
    const capacity = [64,96,128][ctx.quality.tier];
    const geometry = new THREE.PlaneGeometry();
    this.layout = new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    geometry.setAttribute('layoutFX', this.layout.setUsage(THREE.DynamicDrawUsage));
    const shader = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...ctx.uniforms },
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `
        attribute vec4 layoutFX;
        varying vec2 coord;
        varying vec3 light;
        varying float kind;
        void main() {
          kind = layoutFX.z;
          coord = position.xy * 2.;
          light = instanceColor;
          vec2 local = position.xy * layoutFX.xy;
          float angle = layoutFX.w;
          vec2 offset = mat2(cos(angle),sin(angle),-sin(angle),cos(angle)) * local;
          vec4 pivot = instanceMatrix[3];
          vec4 center = modelViewMatrix * pivot;
          if (kind >= 3.) center = modelViewMatrix * (pivot + vec4(offset.x,0.,-offset.y,0.));
          else center.xy += offset;
          gl_Position = projectionMatrix * center;
        }
      `,
      fragmentShader: `
        varying vec2 coord;
        varying vec3 light;
        varying float kind;
        uniform float uTime, uReveal;
        void main() {
          float radial = dot(coord,coord);
          float falloff = max(0.,1.-radial);
          float power = falloff*falloff;
          if (kind < .5) {
            power *= .48*exp(-4.*radial) + 1.6*exp(-46.*radial);
          } else if (kind < 1.5) {
            vec2 crossFlare = exp(-abs(coord)*35.);
            power *= crossFlare.x + crossFlare.y + 2.*exp(-26.*radial);
          } else if (kind < 2.5) {
            vec2 folds = sin(coord.yx*8. + vec2(1.,-1.)*uTime*3.);
            power *= .27 + .18*sin(dot(coord,vec2(10.,9.))+folds.x+folds.y);
          }
          gl_FragColor = kind > 3.5 ? vec4(0.,0.,0.,.56*power) : vec4(light*power*uReveal,0.);
        }
      `,
    });
    this.mesh = new THREE.InstancedMesh(geometry,shader,capacity);
    this.mesh.name = 'Hơi tuyết và ánh nến';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.count = 0;
    this.mesh.setColorAt(0, gold);
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
  }

  private add(point: THREE.Vector3, width: number, height: number, kind: number, tint: THREE.Color,
    power: number, angle = 0) {
    const index = this.mesh.count++;
    this.mesh.setMatrixAt(index,this.matrix.makeTranslation(point));
    this.mesh.setColorAt(index,this.tint.copy(tint).multiplyScalar(power));
    this.layout.setXYZW(index,width,height,kind,angle);
  }

  halo(point: THREE.Vector3, size: number, light: number) { this.add(point,size,size,0,gold,light); }
  glint(point: THREE.Vector3, size: number, light: number) { this.add(point,size,size,1,gold,light); }
  cloud(point: THREE.Vector3, size: number, light: number) { this.add(point,size,size,2,pearl,light); }
  pool(point: THREE.Vector3, size: number, light: number) { this.add(point,size,size,3,gold,light); }
  shadow(point: THREE.Vector3, width: number, depth: number, angle = 0) { this.add(point,width,depth,4,night,0,angle); }
  streak(point: THREE.Vector3, width: number, height: number, angle: number, light: number) {
    this.add(point,width,height,0,pearl,light,angle);
  }

  commit() {
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.layout.needsUpdate = true;
  }
}
