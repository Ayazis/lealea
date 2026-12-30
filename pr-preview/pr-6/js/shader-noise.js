// Value noise for shaders: the GLSL cousin of noise.js.

export const VALUE_NOISE = /* glsl */`
  float valueHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float valueNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(valueHash(i), valueHash(i + vec2(1, 0)), u.x),
      mix(valueHash(i + vec2(0, 1)), valueHash(i + vec2(1, 1)), u.x),
      u.y);
  }
`;
