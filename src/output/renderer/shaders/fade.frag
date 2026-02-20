/* Fragment shader — crossfade between two textures.
 * u_progress: 0.0 = full texture A, 1.0 = full texture B.
 * This is the only way to get a flash-free seamless video loop.
 */
precision mediump float;

uniform sampler2D u_texA;       /* current slide texture */
uniform sampler2D u_texB;       /* next slide texture */
uniform float     u_progress;   /* 0.0 → 1.0 */

varying vec2 v_texCoord;

void main() {
  vec4 colorA = texture2D(u_texA, v_texCoord);
  vec4 colorB = texture2D(u_texB, v_texCoord);
  gl_FragColor = mix(colorA, colorB, u_progress);
}
