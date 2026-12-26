/* The green light behind the dark panels, drawn with WebGL.
   Its bright edge follows the orange swoosh under the Vmitr logo.
   Without WebGL the CSS background image (one frame of this) stays visible. */
const vertex = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
const fragment = `
    precision highp float;
    uniform vec2 size;
    uniform float time, shift, ribs, turn, low;

    float curve(float x) {
      /* On tall phone screens the edge crosses the middle, behind the photo */
      if (size.x < size.y) return .4 + .1 * x + .3 * x * x - shift * .5 + .02 * sin(x * 4. + time * .22);
      float t = x - .33 + shift;
      return .5 * t + 1.25 * t * abs(t) + .035 * sin(x * 4. + time * .22);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / size;
      if (turn > 0.) uv.y = 1. - uv.y;
      float asp = size.x / size.y;
      float sheen = 0.;
      if (ribs > 0.) {
        float f = fract(uv.x * ribs);
        uv.x += (f - .5) * (f - .5) * sign(f - .5) * .34;
        sheen = pow(f, 7.) * .10 - pow(1. - f, 9.) * .16;
      }

      float c = curve(uv.x) - low;
      float slope = (curve(uv.x + .004) - low - c) / .004;
      float d = (uv.y - c) / length(vec2(slope / asp, 1.));

      vec3 night = vec3(.008, .095, .078);
      vec3 deep = vec3(.012, .235, .193);
      vec3 green = vec3(.024, .431, .353);
      vec3 lit = vec3(.075, .56, .455);
      vec3 amber = vec3(.965, .600, .195);

      /* Unlit side: soft folds running along the edge */
      float fold = .5 + .5 * sin(d * 9. - uv.x * 2.2 + time * .16);
      vec3 col = mix(night, deep, smoothstep(.15, 1., fold) * smoothstep(1.1, .1, d));
      col += amber * .16 * exp(-max(d, 0.) * 11.);

      /* Lit side */
      float under = max(-d, 0.);
      float fold2 = .5 + .5 * sin(under * 8. + uv.x * 1.6 - time * .13);
      vec3 inside = mix(lit, green, smoothstep(0., .4, under));
      inside = mix(inside, deep, smoothstep(.3, 1.1, under) * .85);
      inside = mix(inside, deep, fold2 * .42 * smoothstep(.05, .35, under));
      col = mix(col, inside, smoothstep(.003, -.003, d));

      /* The bright edge */
      float rim = exp(-under * 34.) * step(d, 0.) + exp(-max(d, 0.) * 170.) * step(0., d);
      float wake = smoothstep(-.1, .55, uv.x);
      col = mix(col, amber, clamp(rim * wake * .95, 0., 1.));
      col = mix(col, vec3(1., .95, .84), pow(rim, 5.) * wake);

      col += sheen * (.4 + col);
      col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 90.;
      gl_FragColor = vec4(col, 1.);
    }`;

/* Starts drawing on a canvas. GSAP moves the light through `canvas.light.shift`. Returns a function that stops it. */
export function startLight(canvas, { ribs = false, turn = false, low = false } = {}) {
  const light = canvas.light = { shift: 0 };
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return () => {};

  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { canvas.hidden = true; return () => {}; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

  const place = Object.fromEntries(['size', 'time', 'shift', 'ribs', 'turn', 'low'].map(name => [name, gl.getUniformLocation(program, name)]));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, seen = false;

  const draw = now => {
    gl.uniform2f(place.size, canvas.width, canvas.height);
    gl.uniform1f(place.time, still.matches ? 0 : now / 1000);
    gl.uniform1f(place.shift, light.shift);
    gl.uniform1f(place.turn, turn ? 1 : 0);
    gl.uniform1f(place.ribs, ribs ? Math.round(canvas.clientWidth / 88) : 0);
    /* On phones and upright tablets the text runs the full width, so the bright edge stays below it */
    gl.uniform1f(place.low, low && (canvas.clientWidth < 700 || canvas.clientWidth < canvas.clientHeight) ? .36 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = now => { draw(now); frame = seen && !still.matches ? requestAnimationFrame(loop) : 0; };
  const wake = () => { if (!frame) frame = requestAnimationFrame(loop); };
  const lost = () => { canvas.hidden = true; };

  const size = new ResizeObserver(() => {
    if (!canvas.clientWidth) return;
    const scale = Math.min(window.devicePixelRatio, 1.5, 1600 / canvas.clientWidth);
    canvas.width = Math.max(1, canvas.clientWidth * scale);
    canvas.height = Math.max(1, canvas.clientHeight * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw(performance.now());
  });
  const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) wake(); });
  size.observe(canvas);
  view.observe(canvas);
  still.addEventListener('change', wake);
  canvas.addEventListener('webglcontextlost', lost);

  return () => {
    seen = false;
    cancelAnimationFrame(frame);
    size.disconnect();
    view.disconnect();
    still.removeEventListener('change', wake);
    canvas.removeEventListener('webglcontextlost', lost);
  };
}
