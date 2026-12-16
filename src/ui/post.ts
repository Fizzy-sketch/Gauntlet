// The one WebGL pass: fits the frame canvas to the screen and adds the CRT (DESIGN.md, Post-Processing, D-37). Owner: Cameron (lead).
import tokens from '../../design/tokens.json';
import { GRID_H, GRID_W } from './viewport';

export interface Post {
  draw(frame: HTMLCanvasElement, strength: number): void;
}

const VERTEX = `
attribute vec2 aCorner;
varying vec2 vUv;
void main() {
  vUv = aCorner * 0.5 + 0.5;
  gl_Position = vec4(aCorner, 0.0, 1.0);
}`;

// The frame is at most 2x the grid and is stretched to the screen. sharp() snaps the sample point to the
// centre of its texel and blends only across the last screen pixel before each texel edge, so the linear
// filter gives crisp pixels with smooth edges at any stretch (D-86). Texel coordinates need highp.
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uFrame;
uniform vec2 uGrid;
uniform vec2 uFrameSize;
uniform vec2 uStretch;
uniform float uStrength;
uniform float uScanline;
uniform float uCurvature;
uniform float uAberration;
uniform float uVignette;
uniform float uNoise;

float grain(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec2 sharp(vec2 uv) {
  vec2 texel = uv * uFrameSize;
  vec2 fromCentre = fract(texel) - 0.5;
  vec2 hold = 0.5 - 0.5 / uStretch;
  vec2 blend = (fromCentre - clamp(fromCentre, -hold, hold)) * uStretch;
  return (floor(texel) + 0.5 + blend) / uFrameSize;
}

void main() {
  vec2 centred = vUv * 2.0 - 1.0;
  vec2 bent = centred + centred * (centred.yx * centred.yx) * uCurvature * uStrength;
  vec2 uv = bent * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  vec2 split = vec2(uAberration * uStrength / uGrid.x, 0.0);
  vec3 color = vec3(
    texture2D(uFrame, sharp(uv + split)).r,
    texture2D(uFrame, sharp(uv)).g,
    texture2D(uFrame, sharp(uv - split)).b
  );
  color *= 1.0 - uScanline * uStrength * (0.5 + 0.5 * cos(uv.y * uGrid.y * 6.2831853));
  color *= 1.0 - uVignette * uStrength * dot(centred, centred) * 0.5;
  color += (grain(floor(uv * uGrid)) - 0.5) * uNoise * uStrength;
  gl_FragColor = vec4(color, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL could not create a shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(`CRT shader did not compile: ${gl.getShaderInfoLog(shader) ?? 'no log'}`);
  }
  return shader;
}

function link(gl: WebGLRenderingContext): WebGLProgram {
  const program = gl.createProgram();
  if (!program) throw new Error('WebGL could not create a program');
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`CRT program did not link: ${gl.getProgramInfoLog(program) ?? 'no log'}`);
  }
  return program;
}

export function createPost(display: HTMLCanvasElement): Post | null {
  const gl = display.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;
  const program = link(gl);
  gl.useProgram(program);

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'aCorner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const set = (name: string, ...values: number[]) => {
    const at = gl.getUniformLocation(program, name);
    if (values.length === 2) gl.uniform2f(at, values[0] ?? 0, values[1] ?? 0);
    else gl.uniform1f(at, values[0] ?? 0);
  };
  set('uGrid', GRID_W, GRID_H);
  set('uScanline', tokens.crt.scanline);
  set('uCurvature', tokens.crt.curvature);
  set('uAberration', tokens.crt.aberration);
  set('uVignette', tokens.crt.vignette);
  set('uNoise', tokens.crt.noise);

  return {
    draw(frame, strength) {
      gl.viewport(0, 0, display.width, display.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);
      set('uFrameSize', frame.width, frame.height);
      // Below 1 the frame is being shrunk (D-52): 1 turns sharp() into the plain linear filter.
      set('uStretch', Math.max(1, display.width / frame.width), Math.max(1, display.height / frame.height));
      set('uStrength', Math.min(1, Math.max(0, strength)));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
