export const shape = { PRINT: 0, POWDER: 1, HEART: 2, JEWEL: 3, GLINT: 4, HALO: 5, WAVEFRONT: 6, SILK: 7, CRYSTAL: 8 } as const;

const varyings = `
  varying vec2 local;
  varying vec4 light;
  varying float age, phase, shapeId;
`;

export const vertexShader = varyings + `
  attribute vec4 origin, motion, style, dye;
  uniform float uTime, uWind, uReveal;

  void main() {
    shapeId = style.x;
    int kind = int(shapeId);
    float seconds = uTime - origin.w;
    age = clamp(seconds / motion.w, 0., 1.);
    phase = style.w;
    float spin = style.z;
    float size = style.y;
    float fade = step(0., seconds) * (1. - smoothstep(.32, 1., age));
    local = position.xy * 2.;
    vec4 eye = modelViewMatrix * vec4(origin.xyz, 1.);
    if (kind == PRINT || kind == WAVEFRONT) {
      if (kind == PRINT) {
        local.x *= sign(size);
        fade = (1. - smoothstep(.5, 1., age)) * smoothstep(0., .048, seconds);
      } else {
        size *= 1. - .84 * pow(1. - age, 3.);
      }
      vec2 offset = position.xy * abs(size);
      if (kind == PRINT) offset.x *= .53;
      vec2 forward = vec2(sin(spin), cos(spin));
      vec2 ground = offset.y * forward + offset.x * vec2(-forward.y, forward.x);
      eye += modelViewMatrix * vec4(ground.x, dot(ground,motion.xz), ground.y, 0.);
    } else if (kind == HALO) {
      size *= 1. - .61 * pow(1. - age, 3.);
      vec3 across = normalize(vec3(motion.z,0.,-motion.x));
      vec3 height = cross(motion.xyz, across);
      eye += modelViewMatrix * vec4((position.x * across + position.y * height) * size, 0.);
    } else if (kind == SILK) {
      float along = position.x + .5;
      age = clamp((seconds + spin * (1. - along)) / motion.w, 0., 1.);
      eye += modelViewMatrix * vec4(motion.xyz * along, 0.);
      eye.xy += vec2(size, .48 * abs(size)) * position.y * (1. - age * age);
      fade = (1. - age * age) * smoothstep(0., .04, age);
    } else {
      vec3 drift = motion.xyz * seconds;
      if (kind == POWDER) {
        drift *= 1. - .45 * age;
        drift.y -= .31 * seconds * seconds;
        drift.x += .16 * uWind * seconds;
        size *= .44 + 1.13 * age;
        spin += .42 * age * sin(phase);
        fade *= smoothstep(0., .055, seconds);
      } else {
        if (kind == CRYSTAL) {
          drift *= 1. - .43 * age;
          drift.y -= .35 * seconds * seconds;
        }
        drift.x += (.065 * cos(phase + age * 5.) + .08 * uWind) * age;
        float flicker = .5 + .5 * sin(phase + seconds * 15.);
        size *= (.86 + .24 * flicker) * (1. - .38 * age * age);
        spin += age * sin(phase) * (kind == HEART ? .23 : 1.35);
        fade *= (.58 + .42 * flicker) * smoothstep(0., .048, seconds);
      }
      eye += modelViewMatrix * vec4(drift, 0.);
      eye.xy += mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * position.xy * size;
    }
    light = vec4(dye.rgb, dye.a * fade * smoothstep(.20, .72, -eye.z));
    if (kind != PRINT && kind != POWDER) light.rgb *= .72 + .28 * uReveal;
    gl_Position = projectionMatrix * eye;
  }
`;

export const fragmentShader = varyings + `
  uniform sampler2D atlas;
  uniform bool ready;

  void main() {
    float id = floor(shapeId + .5);
    int kind = int(id);
    float radius = length(local);
    float alpha = light.a;
    if (alpha < .002) discard;
    vec3 radiance;
    float cover = 0.;
    if ((kind <= JEWEL || kind == CRYSTAL) && ready) {
      vec2 tile = vec2(mod(id, 2.), 1. - floor(id * .5));
      vec2 uvCell = (tile + local * .5 + .5) * .5;
      if (kind == JEWEL || kind == CRYSTAL) {
        uvCell = vec2(kind == JEWEL ? .625 : .875, .25) + local * vec2(.125,.25);
      }
      vec4 gem = texture2D(atlas, uvCell);
      cover = gem.a * alpha;
      if (kind == PRINT) {
        float tread = smoothstep(.10,.61,gem.b);
        vec3 ice = mix(light.rgb * .25, vec3(.43,.72,.94), tread);
        radiance = ice * cover;
      } else if (kind == POWDER) {
        cover = sqrt(gem.a) * alpha;
        radiance = max(gem.rgb, vec3(.45,.55,.68)) * light.rgb * cover;
      } else {
        float flash = 1. - smoothstep(.02,.19,abs(local.x - local.y * .41 + 1.3 - age * 3.));
        radiance = gem.rgb * (2.1 + 2.8 * flash) * cover;
        radiance += light.rgb * alpha * .52 * exp(-4.7 * radius * radius) * (1. - .77 * gem.a);
      }
    } else if (kind == HALO || kind == WAVEFRONT) {
      float azimuth = atan(local.y, local.x);
      float flake = sin(19. * azimuth + phase) * sin(47. * azimuth - phase);
      float dist = radius - .78 - .011 * flake;
      float width = max(.012, .77 * fwidth(radius));
      float core = 1. - smoothstep(0., width * 1.6, abs(dist));
      float echo = 1. - smoothstep(0., width, abs(dist + .12 + .045 * age));
      float shimmer = .63 + .37 * cos(6. * azimuth - age * 6.);
      float mist = exp(-abs(dist) * 17.) * (.26 + .19 * flake);
      radiance = light.rgb * (mist + shimmer * (.8 * core + .26 * echo)) * alpha;
      radiance += vec3(.42,.86,1.4) * max(0.,flake) * core * alpha;
      if (kind == WAVEFRONT) {
        float beads = pow(max(0.,cos(12. * azimuth - phase)), 7.);
        radiance += vec3(.63,1.81,2.32) * beads * exp(-36. * abs(dist - .065)) * alpha;
      }
    } else if (kind == SILK) {
      float across = local.y + .14 * sin(age * 12.);
      float thread = exp(-120. * across * across);
      float fringe = exp(-32. * abs(across - .46));
      radiance = light.rgb * (thread * .8 + .35 * fringe + .27 * exp(-4. * across * across)) * alpha;
    } else if (kind == PRINT || kind == POWDER) {
      cover = .6 * alpha * (1. - smoothstep(.18, .93, radius));
      radiance = light.rgb * cover * (kind == PRINT ? .1 : .8);
    } else {
      float ray = min(abs(local.x), abs(local.y));
      float flare = exp(-14. * ray - 2.35 * radius) * (1. - smoothstep(.74,1.,radius));
      float haze = .38 * exp(-5. * radius * radius);
      float core = exp(-32. * radius * radius);
      radiance = (light.rgb * (haze + flare) + (light.rgb + .95) * core) * alpha;
    }
    gl_FragColor = vec4(radiance, cover);
  }
`;
