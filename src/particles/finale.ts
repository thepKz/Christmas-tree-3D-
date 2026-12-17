import * as THREE from 'three';
import type { Ctx } from '../types';
import { garlandPoint, TREE_HEIGHT, TREE_SCALE, TRUNK_HEIGHT } from '../tree/profile';
import { lightPoints } from './sparks';
import { sampleName } from './lettering';

const duration = 9.6;
const finaleVertex = `
  uniform float uTime, uStart, uMotion, uSpacing;
  uniform vec2 uLayout;
  uniform vec3 uViewport;
  attribute vec3 aSeed, aSource, aName;
  varying vec4 vLight;

  float beat(float seconds) {
    float first = seconds * 9.0;
    float second = (seconds - 0.235) * 12.0;
    return exp(-first * first) + 0.54 * exp(-second * second);
  }

  void main() {
    float elapsed = uTime - uStart;
    float delay = 0.17 * aSource.y + 0.21 * aSeed.y;
    float lift = smoothstep(0.96, 2.08, elapsed - 0.82 * delay);
    float morph = smoothstep(4.45, 5.68, elapsed - 0.39 * (position.x + 1.0) - 0.14 * aSeed.x);
    float dissolve = smoothstep(8.0, ${duration}, elapsed + (1.0 - aSeed.z) * 0.42);
    float pulse = (beat(elapsed - 3.04) + beat(elapsed - 4.02)) * uMotion;
    float fade = smoothstep(0.0, 0.46, elapsed - delay);
    if (uLayout.x == 0.0) morph = 0.0;
    if (uMotion == 0.0) {
      lift = 1.0;
      fade = smoothstep(0.0, 0.6, elapsed);
      if (uLayout.x > 0.0) {
        morph = step(4.8, elapsed);
        fade *= smoothstep(0.0, 0.5, abs(elapsed - 4.8));
      }
    }

    float depth = max(1.0, length(cameraPosition - vec3(0.0, ${TREE_HEIGHT / 2}, 0.0)) * 0.52);
    float unit = 2.0 * depth / (projectionMatrix[1][1] * uViewport.y);
    float portrait = 1.0 - smoothstep(0.67, 1.0, uViewport.x / uViewport.y);
    vec3 anchor = vec3(0.0, 0.053 * (1.0 - portrait) * uViewport.y * unit, -depth);
    float heartWidth = min(mix(0.67, 0.82, portrait) * uViewport.x, mix(0.51, 0.68, portrait) * uViewport.y);
    float textHeight = mix(0.26, 0.39, portrait) / max(0.01, uLayout.x);
    float textWidth = min(mix(0.84, 0.90, portrait) * uViewport.x, uViewport.y * min(1.08, textHeight));
    vec3 heart = position;
    float yaw = 0.26 * sin(elapsed * 2.1) * uMotion;
    heart.xz = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw)) * heart.xz;
    heart *= 0.5 * heartWidth * (1.0 + 0.083 * pulse);
    vec3 target = mix(heart, aName * textWidth, morph);
    float phase = 6.283185 * aSeed.x;
    target.y += 0.14 * heartWidth * sin(phase + morph * 3.14) * 4.0 * morph * (1.0 - morph);
    target += uMotion * dissolve * heartWidth * vec3(0.17 * cos(phase), 0.15 + 0.31 * aSeed.y, 0.2 * sin(phase));

    vec3 center = anchor + target * unit;
    if (lift < 1.0) {
      float winding = smoothstep(0.0, 0.78, elapsed - 0.52 * delay);
      float height = (aSource.y - ${TRUNK_HEIGHT}) / ${TREE_HEIGHT - TRUNK_HEIGHT};
      float angle = 14.0 * height - elapsed * 3.62 + (aSeed.z - 0.5) * 0.31;
      angle += step(0.73, aSeed.x) * 2.78;
      float radius = 1.5 - 0.53 * height + 0.28 * (aSeed.y - 0.5);
      vec3 ribbon = vec3(cos(angle) * radius, 1.17 + height * 3.27 + elapsed * 0.31, sin(angle) * radius);
      vec3 branch = mix(aSource, ribbon * ${TREE_SCALE.toFixed(1)}, winding);
      center = mix((viewMatrix * vec4(branch, 1.0)).xyz, center, lift);
      center.y += unit * heartWidth * 0.12 * sin(lift * 3.14159);
    }

    float sheen = smoothstep(-0.6, 0.9, -0.46 * position.x + position.y + 0.4 * position.z);
    float edge = 1.0 - smoothstep(0.0, 0.25, abs(position.z));
    float flash = pow(max(cos(phase + elapsed * uMotion * (2.1 + 3.0 * aSeed.z)), 0.0), 18.0);
    float jewel = flash * smoothstep(0.87, 1.0, aSeed.y);
    vec3 gold = vec3(1.0, 0.53, 0.16);
    vec3 rose = mix(vec3(1.0, 0.115, 0.14), vec3(1.0, 0.49, 0.31), sheen);
    vec3 hue = mix(mix(gold, rose, lift), vec3(1.0, 0.62, 0.34), morph);
    hue = mix(hue, vec3(1.0, 0.88, 0.62), jewel);
    float energy = 0.73 + 1.65 * aSeed.z + flash + 1.9 * jewel;
    energy *= mix(0.44, 1.0 + (edge * 0.55 + pulse * 0.35) * (1.0 - morph), lift);
    vLight = vec4(hue * energy * fade * (1.0 - smoothstep(0.0, 0.94, dissolve)), jewel);
    float size = mix(1.32 * heartWidth * uSpacing, 2.65 * textWidth * uLayout.y, morph);
    gl_PointSize = clamp(size * mix(0.63, 0.8 + 0.35 * aSeed.x, lift) + 9.0 * jewel, 2.1, 17.0);
    gl_Position = projectionMatrix * vec4(center, 1.0);
  }
`;

function heartShell(count: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.94);
  shape.bezierCurveTo(-0.13, -0.72, -1, -0.21, -1, 0.34);
  shape.bezierCurveTo(-1, 0.93, -0.32, 1.1, 0, 0.55);
  shape.bezierCurveTo(0.32, 1.1, 1, 0.93, 1, 0.34);
  shape.bezierCurveTo(1, -0.21, 0.13, -0.72, 0, -0.94);
  const rim = shape.getSpacedPoints(512);
  const points = Array.from({ length: count }, (_, index) => {
    const edge = rim[index % 512];
    const latitude = Math.random() * 2 - 1;
    const scale = Math.sqrt(1 - latitude * latitude) * (0.984 + Math.random() * 0.032);
    return new THREE.Vector3(edge.x * scale, edge.y * scale, 0.51 * latitude);
  });
  return points.sort((left, right) => left.x - right.x);
}

export function createFinale(ctx: Ctx, uniforms: Record<string, THREE.IUniform>) {
  const count = [3072, 6144, 12288][ctx.quality.tier];
  const shape = new Float32Array(count * 3);
  const branches = new Float32Array(count * 3);
  const source = new THREE.Vector3();
  heartShell(count).forEach((point, index) => {
    point.toArray(shape, 3 * index);
    garlandPoint(Math.random(), source);
    source.x *= 1.08 + 0.22 * Math.random();
    source.z *= 1.08 + 0.22 * Math.random();
    source.y += 0.13 * TREE_SCALE * Math.random();
    source.toArray(branches, 3 * index);
  });
  const nameTarget = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(shape, 3));
  geometry.setAttribute('aSource', new THREE.BufferAttribute(branches, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: count * 3 }, Math.random), 3));
  geometry.setAttribute('aName', nameTarget);
  const start = { value: -duration };
  const layout = new THREE.Vector2();
  const points = lightPoints(geometry, {
    ...uniforms, uStart: start, uLayout: { value: layout }, uSpacing: { value: 1 / Math.sqrt(count) },
  }, finaleVertex);
  points.visible = false;
  const font = 'italic 600 164px "Source Serif 4", "Times New Roman", serif';
  void document.fonts?.load(font, ctx.config.herName).catch(() => []);
  return {
    points,
    play(name: string) {
      sampleName(name, font, nameTarget, layout);
      start.value = ctx.uniforms.uTime.value;
    },
    update() {
      const elapsed = ctx.uniforms.uTime.value - start.value;
      points.visible = elapsed >= 0 && elapsed < duration;
      return THREE.MathUtils.smoothstep(elapsed, 0, 1.8) * (1 - THREE.MathUtils.smoothstep(elapsed, 8, duration));
    },
  };
}
