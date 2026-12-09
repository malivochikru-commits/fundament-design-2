/**
 * Фундамент Знаний — 3D WebGL Backdrop & Particle Engine
 * Inspired by AlterTiers 3D architecture, re-engineered for the Royal Navy & Gold palette
 * (--b950: #050f2e, --b900: #081a4a, --b800: #0c2566, --b700: #143399, --y: #ffc61a, --y-hover: #ffd54d).
 * Works seamlessly both on HTTP servers and local file:// openings.
 */
(function (window) {
  'use strict';

  var VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';

  var NOISE = [
    'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float noise(vec2 p){',
    '  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
    '}',
    'float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }'
  ].join('\n');

  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes; uniform float uTime, uScroll, uFlute, uDots, uBright, uFade, uDpr;',
    'uniform vec2 uPtr; uniform vec3 uDeep, uMid, uHi;',
    NOISE,
    'void main(){',
    '  vec2 frag = gl_FragCoord.xy;',
    '  vec2 uv = frag / uRes;',
    '  vec2 p = (frag - 0.5 * uRes) / uRes.y;',
    '  float t = uTime * 0.045;',
    '  float cols = max(28.0, uRes.x / (34.0 * uDpr));',
    '  float fx = fract(uv.x * cols);',
    '  vec2 q = p;',
    '  q.x += uFlute * (fx - 0.5) * 0.09;',
    '  q.y += uFlute * sin(fx * 3.14159) * 0.02;',
    '  q += uPtr * vec2(0.06, 0.04);',
    '  q.y += uScroll * 0.9;',
    '  vec2 w = vec2(fbm(q * vec2(1.1, 0.6) + vec2(0.0, t)), fbm(q * vec2(1.1, 0.6) + vec2(5.2, -t)));',
    '  float n = fbm(q * vec2(1.5, 0.75) + w * 1.9 + vec2(t * 0.7, 0.0));',
    '  float folds = 0.5 + 0.5 * sin((q.x * 1.3 + n * 2.6 + q.y * 0.5) * 3.2 + t * 5.0);',
    '  float curtain = smoothstep(0.38, 0.92, n) * (0.55 + 0.45 * folds);',
    '  curtain *= smoothstep(-0.9, 0.25, p.y + 0.15 * sin(p.x * 2.0 + t * 3.0) - uScroll * 0.15);',
    '  vec2 c = vec2(0.35 * sin(t * 1.7) + uPtr.x * 0.1, 0.42 - uScroll * 0.35);',
    '  float blob = exp(-dot((p - c) * vec2(0.9, 1.4), (p - c) * vec2(0.9, 1.4)) * 2.0);',
    '  vec3 col = uDeep;',
    '  col = mix(col, uMid, clamp(curtain * 1.15 + blob * 0.45, 0.0, 1.0));',
    '  col += uHi * pow(curtain, 2.7) * 0.52 * uBright;',
    '  col += uHi * blob * blob * 0.14 * uBright;',
    '  col += uFlute * (smoothstep(0.9, 1.0, fx) * 0.05 + smoothstep(0.1, 0.0, fx) * 0.02) * (0.2 + curtain) * uHi;',
    '  col *= 1.0 - uFlute * 0.1 * smoothstep(0.4, 0.6, fx);',
    '  if (uDots > 0.001) {',
    '    float sp = 9.0 * uDpr;',
    '    vec2 cell = floor(frag / sp);',
    '    vec2 f = fract(frag / sp) - 0.5;',
    '    float x = cell.x * sp / uRes.y;',
    '    float h = 0.2 + 0.08 * sin(x * 3.1 + uTime * 0.6) + 0.05 * sin(x * 7.3 - uTime * 0.9) + 0.04 * fbm(vec2(x * 2.0, uTime * 0.1));',
    '    float y = cell.y * sp / uRes.y;',
    '    float inside = smoothstep(h, h - 0.04, y);',
    '    float dotm = smoothstep(0.32, 0.12, length(f));',
    '    float bright = inside * (0.3 + 0.7 * smoothstep(h - 0.25, h, y));',
    '    col += uHi * dotm * bright * 0.24 * uDots;',
    '  }',
    '  col += (hash(frag + fract(uTime * 7.0) * 100.0) - 0.5) * 0.035;',
    '  col *= 1.0 - 0.46 * dot(p * vec2(0.75, 0.95), p * vec2(0.75, 0.95));',
    '  gl_FragColor = vec4(max(col, 0.0) * uFade, 1.0);',
    '}'
  ].join('\n');

  var FIELD = [
    'precision highp float;',
    'uniform vec4 uFDom; uniform vec2 uDDom; uniform float uT;',
    NOISE,
    'vec2 enc(float v){ float s = floor(clamp(v, 0.0, 1.0) * 65535.0 + 0.5); float hi = floor(s / 256.0); return vec2(hi, s - hi * 256.0) / 255.0; }',
    'void main(){',
    '  vec2 ij = gl_FragCoord.xy;',
    '  vec2 q = uFDom.xy + ij * uFDom.zw;',
    '  float t = uT * 0.045;',
    '  vec2 w = vec2(fbm(q * vec2(1.1, 0.6) + vec2(0.0, t)), fbm(q * vec2(1.1, 0.6) + vec2(5.2, -t)));',
    '  float n = fbm(q * vec2(1.5, 0.75) + w * 1.9 + vec2(t * 0.7, 0.0));',
    '  vec2 ba = vec2(0.0);',
    '  if (ij.y < 1.0) ba = enc(fbm(vec2((uDDom.x + ij.x * uDDom.y) * 2.0, uT * 0.1)));',
    '  gl_FragColor = vec4(enc(n), ba);',
    '}'
  ].join('\n');

  var MAIN = [
    'precision highp float;',
    'uniform vec2 uRes; uniform float uTime, uScroll, uFlute, uDots, uBright, uFade, uDpr;',
    'uniform vec2 uPtr; uniform vec3 uDeep, uMid, uHi;',
    'uniform sampler2D uF0, uF1; uniform float uMixT; uniform vec2 uFSize; uniform vec4 uFDom; uniform vec2 uDDom;',
    'float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float dec(vec2 v){ return dot(v, vec2(65280.0, 255.0)) / 65535.0; }',
    'float field(sampler2D s, vec2 g){',
    '  vec2 i = floor(g), f = g - i, inv = 1.0 / uFSize, c = (i + 0.5) * inv;',
    '  float a = dec(texture2D(s, c).rg), b = dec(texture2D(s, c + vec2(inv.x, 0.0)).rg);',
    '  float d = dec(texture2D(s, c + vec2(0.0, inv.y)).rg), e = dec(texture2D(s, c + inv).rg);',
    '  return mix(mix(a, b, f.x), mix(d, e, f.x), f.y);',
    '}',
    'float wave(sampler2D s, float g){',
    '  float i = floor(g), f = g - i, v = 0.5 / uFSize.y;',
    '  return mix(dec(texture2D(s, vec2((i + 0.5) / uFSize.x, v)).ba), dec(texture2D(s, vec2((i + 1.5) / uFSize.x, v)).ba), f);',
    '}',
    'void main(){',
    '  vec2 frag = gl_FragCoord.xy;',
    '  vec2 uv = frag / uRes;',
    '  vec2 p = (frag - 0.5 * uRes) / uRes.y;',
    '  float t = uTime * 0.045;',
    '  float cols = max(28.0, uRes.x / (34.0 * uDpr));',
    '  float fx = fract(uv.x * cols);',
    '  vec2 q = p;',
    '  q.x += uFlute * (fx - 0.5) * 0.09;',
    '  q.y += uFlute * sin(fx * 3.14159) * 0.02;',
    '  q += uPtr * vec2(0.06, 0.04);',
    '  q.y += uScroll * 0.9;',
    '  vec2 g = (q - uFDom.xy) / uFDom.zw - 0.5;',
    '  float n = mix(field(uF0, g), field(uF1, g), uMixT);',
    '  float folds = 0.5 + 0.5 * sin((q.x * 1.3 + n * 2.6 + q.y * 0.5) * 3.2 + t * 5.0);',
    '  float curtain = smoothstep(0.38, 0.92, n) * (0.55 + 0.45 * folds);',
    '  curtain *= smoothstep(-0.9, 0.25, p.y + 0.15 * sin(p.x * 2.0 + t * 3.0) - uScroll * 0.15);',
    '  vec2 c = vec2(0.35 * sin(t * 1.7) + uPtr.x * 0.1, 0.42 - uScroll * 0.35);',
    '  float blob = exp(-dot((p - c) * vec2(0.9, 1.4), (p - c) * vec2(0.9, 1.4)) * 2.0);',
    '  vec3 col = uDeep;',
    '  col = mix(col, uMid, clamp(curtain * 1.15 + blob * 0.45, 0.0, 1.0));',
    '  col += uHi * pow(curtain, 2.7) * 0.52 * uBright;',
    '  col += uHi * blob * blob * 0.14 * uBright;',
    '  col += uFlute * (smoothstep(0.9, 1.0, fx) * 0.05 + smoothstep(0.1, 0.0, fx) * 0.02) * (0.2 + curtain) * uHi;',
    '  col *= 1.0 - uFlute * 0.1 * smoothstep(0.4, 0.6, fx);',
    '  if (uDots > 0.001) {',
    '    float sp = 9.0 * uDpr;',
    '    vec2 cell = floor(frag / sp);',
    '    vec2 f = fract(frag / sp) - 0.5;',
    '    float x = cell.x * sp / uRes.y;',
    '    float gx = (x - uDDom.x) / uDDom.y - 0.5;',
    '    float h = 0.2 + 0.08 * sin(x * 3.1 + uTime * 0.6) + 0.05 * sin(x * 7.3 - uTime * 0.9) + 0.04 * mix(wave(uF0, gx), wave(uF1, gx), uMixT);',
    '    float y = cell.y * sp / uRes.y;',
    '    float inside = smoothstep(h, h - 0.04, y);',
    '    float dotm = smoothstep(0.32, 0.12, length(f));',
    '    float bright = inside * (0.3 + 0.7 * smoothstep(h - 0.25, h, y));',
    '    col += uHi * dotm * bright * 0.24 * uDots;',
    '  }',
    '  col += (hash(frag + fract(uTime * 7.0) * 100.0) - 0.5) * 0.035;',
    '  col *= 1.0 - 0.46 * dot(p * vec2(0.75, 0.95), p * vec2(0.75, 0.95));',
    '  gl_FragColor = vec4(max(col, 0.0) * uFade, 1.0);',
    '}'
  ].join('\n');

  var SNAP = 0.25;
  var FIELD_DIV = 3;
  var PAD_X = 0.08, Y_MIN = -0.53, Y_MAX = 1.45;
  var UNIFORMS = ['uRes', 'uTime', 'uScroll', 'uFlute', 'uDots', 'uBright', 'uFade', 'uDpr', 'uPtr', 'uDeep', 'uMid', 'uHi'];

  function makeProgram(gl, frag, names) {
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(prog, 0, 'a');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    var U = {};
    for (var i = 0; i < names.length; i++) U[names[i]] = gl.getUniformLocation(prog, names[i]);
    return { prog: prog, U: U };
  }

  function createRenderer(gl) {
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var single = null, main = null, fieldP = null;
    var snaps = [];
    var W = 0, H = 0, FW = 0, FH = 0, step = 0, dom = [0, 0, 0, 0], ddom = [0, 0];
    var k = 0, built = 0, ready = false;
    var usingField = false, fbChecked = false;

    function useSingle() {
      if (!single) single = makeProgram(gl, FRAG, UNIFORMS);
      usingField = false;
    }

    function freeSnaps() {
      for (var i = 0; i < snaps.length; i++) {
        gl.deleteFramebuffer(snaps[i].fb);
        gl.deleteTexture(snaps[i].tex);
      }
      snaps.length = 0;
    }

    function allocSnaps() {
      freeSnaps();
      for (var i = 0; i < 3; i++) {
        var tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        var fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        var ok = fbChecked || gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        snaps.push({ tex: tex, fb: fb, t: NaN });
        if (!ok) throw new Error('fb incomplete');
      }
      fbChecked = true;
    }

    function buildRows(s, t, from, to) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb);
      gl.viewport(0, 0, FW, FH);
      gl.useProgram(fieldP.prog);
      gl.uniform4f(fieldP.U.uFDom, dom[0], dom[1], dom[2], dom[3]);
      gl.uniform2f(fieldP.U.uDDom, ddom[0], ddom[1]);
      gl.uniform1f(fieldP.U.uT, t);
      var whole = from === 0 && to >= FH;
      if (!whole) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, from, FW, to - from); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!whole) gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function startAt(time) {
      k = Math.floor(time / SNAP);
      snaps[0].t = k * SNAP; buildRows(snaps[0], snaps[0].t, 0, FH);
      snaps[1].t = (k + 1) * SNAP; buildRows(snaps[1], snaps[1].t, 0, FH);
      snaps[2].t = (k + 2) * SNAP; built = 0;
      ready = true;
    }

    function progress(time, frameDt) {
      while (time >= snaps[1].t) {
        if (built < FH) buildRows(snaps[2], snaps[2].t, built, FH);
        snaps.push(snaps.shift());
        k += 1;
        snaps[2].t = (k + 2) * SNAP; built = 0;
      }
      if (built >= FH) return;
      var left = Math.max(1, (snaps[1].t - time) / Math.max(1 / 240, frameDt || 1 / 60));
      var rows = Math.min(FH - built, Math.max(8, Math.ceil((FH - built) / left)));
      buildRows(snaps[2], snaps[2].t, built, built + rows);
      built += rows;
    }

    function resize(w, h) {
      W = w; H = h;
      if (!usingField) return;
      step = FIELD_DIV / H;
      var ax = W / H / 2 + PAD_X;
      FW = Math.ceil((2 * ax) / step) + 2;
      FH = Math.ceil((Y_MAX - Y_MIN) / step) + 2;
      var max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if (FW > max || FH > max) { freeSnaps(); useSingle(); return; }
      dom = [-ax, Y_MIN, step, step];
      ddom = [-step, step];
      try { allocSnaps(); } catch (e) { freeSnaps(); useSingle(); return; }
      ready = false;
    }

    try {
      main = makeProgram(gl, MAIN, UNIFORMS.concat(['uF0', 'uF1', 'uMixT', 'uFSize', 'uFDom', 'uDDom']));
      fieldP = makeProgram(gl, FIELD, ['uFDom', 'uDDom', 'uT']);
      usingField = true;
    } catch (e) {
      useSingle();
    }

    function setCommon(U, s) {
      gl.uniform2f(U.uRes, W, H);
      gl.uniform1f(U.uTime, s.time);
      gl.uniform1f(U.uScroll, s.scroll);
      gl.uniform1f(U.uFlute, s.flute);
      gl.uniform1f(U.uDots, s.dots);
      gl.uniform1f(U.uBright, s.bright);
      gl.uniform1f(U.uFade, s.fade);
      gl.uniform1f(U.uDpr, s.dpr);
      gl.uniform2f(U.uPtr, s.ptr[0], s.ptr[1]);
      gl.uniform3fv(U.uDeep, s.deep);
      gl.uniform3fv(U.uMid, s.mid);
      gl.uniform3fv(U.uHi, s.hi);
    }

    return {
      resize: resize,
      draw: function (s, frameDt) {
        if (usingField) {
          try {
            if (!ready || Math.abs(s.time - snaps[0].t) > SNAP * 4) startAt(s.time);
            else progress(s.time, frameDt);
          } catch (e) {
            freeSnaps(); useSingle();
          }
        }
        gl.viewport(0, 0, W, H);
        if (!usingField) {
          gl.useProgram(single.prog);
          setCommon(single.U, s);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          return;
        }
        gl.useProgram(main.prog);
        setCommon(main.U, s);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, snaps[0].tex);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, snaps[1].tex);
        gl.uniform1i(main.U.uF0, 0);
        gl.uniform1i(main.U.uF1, 1);
        gl.uniform1f(main.U.uMixT, Math.min(1, Math.max(0, (s.time - snaps[0].t) / SNAP)));
        gl.uniform2f(main.U.uFSize, FW, FH);
        gl.uniform4f(main.U.uFDom, dom[0], dom[1], dom[2], dom[3]);
        gl.uniform2f(main.U.uDDom, ddom[0], ddom[1]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  function hex(h) {
    return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; });
  }

  /* Royal Navy & Gold modes derived directly from regigen palette:
     --b950: #050f2e, --b900: #081a4a, --b800: #0c2566, --b700: #143399, --y: #ffc61a, --y-hover: #ffd54d */
  var MODES = {
    hero:    { deep: '#03091c', mid: '#091d52', hi: '#e8b417', flute: 0,    dots: 0,    bright: 0.62 },
    flute:   { deep: '#040b22', mid: '#0c2566', hi: '#ffc61a', flute: 0.65, dots: 0,    bright: 0.55 },
    deep:    { deep: '#03091d', mid: '#081a4a', hi: '#e8b417', flute: 0,    dots: 0.12, bright: 0.52 },
    dots:    { deep: '#030819', mid: '#0a205a', hi: '#ffc61a', flute: 0,    dots: 0.65, bright: 0.58 },
    inner:   { deep: '#030a1e', mid: '#091e54', hi: '#e8b417', flute: 0.2,  dots: 0.15, bright: 0.54 },
    chapter: { deep: '#040b22', mid: '#0b2362', hi: '#ffc61a', flute: 0,    dots: 0.22, bright: 0.55 }
  };

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function mixModes(a, b, k) {
    var A = MODES[a], B = MODES[b];
    var hA = { d: hex(A.deep), m: hex(A.mid), h: hex(A.hi) };
    var hB = { d: hex(B.deep), m: hex(B.mid), h: hex(B.hi) };
    return {
      deep: hA.d.map(function (v, i) { return lerp(v, hB.d[i], k); }),
      mid: hA.m.map(function (v, i) { return lerp(v, hB.m[i], k); }),
      hi: hA.h.map(function (v, i) { return lerp(v, hB.h[i], k); }),
      flute: lerp(A.flute, B.flute, k),
      dots: lerp(A.dots, B.dots, k),
      bright: lerp(A.bright, B.bright, k)
    };
  }

  function scrollState(p) {
    var stops = [[0, 'hero'], [0.28, 'flute'], [0.54, 'deep'], [0.78, 'chapter'], [1, 'dots']];
    var i = 0;
    while (i < stops.length - 2 && p > stops[i + 1][0]) i++;
    var pa = stops[i][0], a = stops[i][1], pb = stops[i + 1][0], b = stops[i + 1][1];
    return mixModes(a, b, smooth(clamp((p - pa) / (pb - pa), 0, 1)));
  }

  function createBackdrop(canvas, opts) {
    opts = opts || {};
    var reduced = !!opts.reduced;
    var lite = !!opts.lite;
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    var R = createRenderer(gl);

    var scale = lite ? 0.5 : 0.72, dpr = 1, sized = false;
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1) * scale;
      var w = Math.max(1, Math.round(window.innerWidth * dpr));
      var h = Math.max(1, Math.round(window.innerHeight * dpr));
      if (sized && w === canvas.width && h === canvas.height) return;
      sized = true;
      canvas.width = w;
      canvas.height = h;
      R.resize(w, h);
    }
    window.addEventListener('resize', resize);
    resize();

    var lastScroll = 0, lowerPending = false;
    window.addEventListener('scroll', function () { lastScroll = performance.now(); }, { passive: true });

    var target = scrollState(0), cur = scrollState(0), scrollT = 0, scrollC = 0;
    var ptr = { x: 0, y: 0, sx: 0, sy: 0 };
    var fade = reduced ? 1 : 0.15, fadeOn = true;
    var last = performance.now(), time = Math.random() * 80, slow = 0;
    var minGap = reduced ? 66 : lite ? 32 : 15;
    var slowDt = Math.max(0.034, (minGap / 1000) * 1.6);
    var state = { time: 0, scroll: 0, flute: 0, dots: 0, bright: 1, fade: fade, dpr: 1, ptr: [0, 0], deep: cur.deep, mid: cur.mid, hi: cur.hi };

    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      if (now - last < minGap) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduced) time += dt;
      if (dt > slowDt) slow++; else slow = Math.max(0, slow - 1);
      if (slow > 60 && scale > 0.35) { lowerPending = true; slow = 0; }
      if (lowerPending && now - lastScroll > 600) { lowerPending = false; scale -= 0.15; resize(); }

      var k = Math.min(1, dt * 3);
      ['deep', 'mid', 'hi'].forEach(function (key) {
        cur[key] = cur[key].map(function (v, i) { return lerp(v, target[key][i], k); });
      });
      ['flute', 'dots', 'bright'].forEach(function (key) {
        cur[key] = lerp(cur[key], target[key], k);
      });
      scrollC = lerp(scrollC, scrollT, Math.min(1, dt * 4));
      ptr.sx = lerp(ptr.sx, ptr.x, Math.min(1, dt * 2.5));
      ptr.sy = lerp(ptr.sy, ptr.y, Math.min(1, dt * 2.5));
      if (fadeOn) fade = Math.min(1, fade + dt / 1.4);

      state.time = time; state.scroll = scrollC; state.flute = cur.flute; state.dots = cur.dots; state.bright = cur.bright;
      state.fade = smooth(fade); state.dpr = dpr; state.ptr[0] = ptr.sx; state.ptr[1] = -ptr.sy;
      state.deep = cur.deep; state.mid = cur.mid; state.hi = cur.hi;
      R.draw(state, dt);
    }
    requestAnimationFrame(frame);

    return {
      setTarget: function (v, immediate) {
        if (typeof v === 'number') { target = scrollState(clamp(v, 0, 1)); scrollT = v; }
        else { var m = MODES[v] ? v : 'hero'; target = mixModes(m, m, 0); scrollT = 0; }
        if (immediate) { cur = JSON.parse(JSON.stringify(target)); scrollC = scrollT; }
      },
      setPointer: function (x, y) { ptr.x = x; ptr.y = y; },
      playIntro: function () { fadeOn = true; }
    };
  }

  /* ==========================================================================
     3D Particle Emblem Engine — "Фундамент Знаний" Dome & Ionic Column
     Starts as a rotating Fibonacci 3D sphere, morphs into the architectural
     Dome + Pediment + Ionic Column emblem, repels from cursor, and scatters
     into 3D camera space on scroll.
     ========================================================================== */
  var EMBLEM_PATHS = [
    // Flag & Spire
    ['M62 8h3v16h-3z', '#e8b417'],
    ['M65 9l13 2.5-13 3.5z', '#ffc61a'],
    // Dome & Drum
    ['M63.5 22c-11 0-19 8.5-19 19h38c0-10.5-8-19-19-19z', 'gold'],
    ['M42 41h43v5H42z', '#c99300'],
    // Classical Pediment
    ['M63.5 45L32 58h63L63.5 45z', 'gold'],
    ['M36 58h55v3H36z', '#d6a419'],
    // Upper Colonnade & Wings
    ['M20 60h20v18H20z', 'gold'],
    ['M87 60h20v18H87z', 'gold'],
    ['M42 61h7v17h-7z', '#d6a419'],
    ['M53 61h7v17h-7z', '#d6a419'],
    ['M67 61h7v17h-7z', '#d6a419'],
    ['M78 61h7v17h-7z', '#d6a419'],
    // Main Architrave Beam (soft sapphire-gold, no harsh white pixels behind text)
    ['M16 79h95v5H16z', '#4a74d9'],
    // Ionic Capital Volutes
    ['M28 85h71v5H28z', 'blue'],
    ['M26 88a8 8 0 1 0 12 7h-5a3.5 3.5 0 1 1-4-5z', '#4a74d9'],
    ['M101 88a8 8 0 1 1-12 7h5a3.5 3.5 0 1 0 4-5z', '#4a74d9'],
    // Fluted Column Shaft
    ['M41 91h8v24h-8z', 'blue'],
    ['M54 91h8v24h-8z', '#5480e8'],
    ['M66 91h8v24h-8z', '#5480e8'],
    ['M79 91h8v24h-8z', 'blue'],
    // Stepped Foundation Plinth
    ['M32 116h63v4H32z', '#d6a419'],
    ['M24 121h79v4H24z', '#4a74d9']
  ];

  var CUT_PATHS = [
    'M24 64h3v11h-3z', 'M31 64h3v11h-3z',
    'M93 64h3v11h-3z', 'M100 64h3v11h-3z'
  ];

  var GOLD_RGB = [1.0, 198 / 255, 26 / 255];

  function emblemPoints(step) {
    var S = 256, k = S / 128;
    var c = document.createElement('canvas');
    c.width = c.height = S;
    var g = c.getContext('2d', { willReadFrequently: true });
    g.scale(k, k);

    var goldGrad = g.createLinearGradient(20, 110, 108, 12);
    goldGrad.addColorStop(0, '#d49b00');
    goldGrad.addColorStop(0.6, '#f5c227');
    goldGrad.addColorStop(1, '#ffe07a');

    var blueGrad = g.createLinearGradient(28, 120, 96, 82);
    blueGrad.addColorStop(0, '#2a56c6');
    blueGrad.addColorStop(0.65, '#4f7ee8');
    blueGrad.addColorStop(1, '#7ea4ff');

    for (var idx = 0; idx < EMBLEM_PATHS.length; idx++) {
      var d = EMBLEM_PATHS[idx][0], fill = EMBLEM_PATHS[idx][1];
      g.fillStyle = fill === 'gold' ? goldGrad : fill === 'blue' ? blueGrad : fill;
      g.fill(new Path2D(d));
    }
    g.globalCompositeOperation = 'destination-out';
    for (var cIdx = 0; cIdx < CUT_PATHS.length; cIdx++) {
      g.fill(new Path2D(CUT_PATHS[cIdx]));
    }

    var img = g.getImageData(0, 0, S, S).data;
    var pts = [];
    for (var y = 0; y < S; y += step) {
      for (var x = 0; x < S; x += step) {
        var i = (y * S + x) * 4;
        if (img[i + 3] > 120) {
          pts.push({
            x: x / S - 0.5,
            y: y / S - 0.52,
            r: img[i],
            g: img[i + 1],
            b: img[i + 2]
          });
        }
      }
    }
    return pts;
  }

  var P_VS = [
    'attribute vec2 aPos; attribute vec3 aRect; attribute vec4 aCol; uniform vec2 uRes;',
    'varying vec3 vRect; varying vec4 vCol;',
    'void main(){ vRect = aRect; vCol = aCol; gl_Position = vec4(aPos.x / uRes.x * 2.0 - 1.0, 1.0 - aPos.y / uRes.y * 2.0, 0.0, 1.0); }'
  ].join('\n');

  var P_FS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'varying vec3 vRect; varying vec4 vCol;',
    'void main(){',
    '  float s = vRect.z, k = min(s, 1.0);',
    '  vec2 h = vec2(max(s, 1.0) * 0.5);',
    '  vec2 ov = clamp(min(gl_FragCoord.xy + 0.5, vRect.xy + h) - max(gl_FragCoord.xy - 0.5, vRect.xy - h), 0.0, 1.0);',
    '  float a = vCol.a * min(ov.x, ov.y) * k * k;',
    '  if (a <= 0.0) discard;',
    '  gl_FragColor = vec4(vCol.rgb * a, a);',
    '}'
  ].join('\n');

  var FLOATS = 9;
  function writeVert(D, o, x, y, cx, cy, s, c, a) {
    D[o] = x; D[o + 1] = y; D[o + 2] = cx; D[o + 3] = cy; D[o + 4] = s;
    D[o + 5] = c[0]; D[o + 6] = c[1]; D[o + 7] = c[2]; D[o + 8] = a;
  }

  function makeParticleGL(canvas, count) {
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return null;
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, P_VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, P_FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    var data = new Float32Array(count * 6 * FLOATS);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    var B = 4 * FLOATS;
    function attr(name, size, off) {
      var l = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, B, off * 4);
    }
    attr('aPos', 2, 0); attr('aRect', 3, 2); attr('aCol', 4, 5);
    var uRes = gl.getUniformLocation(prog, 'uRes');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    return { gl: gl, data: data, uRes: uRes };
  }

  function createParticles(canvas, opts) {
    if (!canvas) return null;
    opts = opts || {};
    var lite = !!opts.lite;
    var reduced = !!opts.reduced;
    var pts = emblemPoints(lite ? 7 : 5);
    var N = Math.max(1, pts.length);
    var golden = Math.PI * (3 - Math.sqrt(5));

    var P = pts.map(function (l, i) {
      var y = 1 - (i / Math.max(1, N - 1)) * 2;
      var rr = Math.sqrt(Math.max(0, 1 - y * y));
      var th = golden * i;
      return {
        sx: Math.cos(th) * rr, sy: y, sz: Math.sin(th) * rr,
        lx: l.x, ly: l.y, lz: (Math.random() - 0.5) * 0.08,
        rx: (Math.random() - 0.5) * 6, ry: (Math.random() - 0.5) * 4, rz: Math.random() * 3 - 3.4,
        col: 'rgb(' + l.r + ',' + l.g + ',' + l.b + ')',
        c: [l.r / 255, l.g / 255, l.b / 255],
        s: 0.7 + Math.random() * 0.95,
        ph: Math.random() * 6.28,
        ox: 0, oy: 0
      };
    });

    P.sort(function (a, b) { return a.col < b.col ? -1 : a.col > b.col ? 1 : 0; });

    var G = null, ctx2d = null;
    try { G = makeParticleGL(canvas, P.length); } catch (e) { G = null; }
    if (!G) {
      var fresh = canvas.cloneNode(false);
      if (canvas.parentNode) canvas.parentNode.replaceChild(fresh, canvas);
      canvas = fresh;
      ctx2d = canvas.getContext('2d');
    }

    var W = 0, H = 0, dpr = 1, running = true, raf = 0;
    var st = { form: reduced ? 1 : 0, logo: reduced ? 1 : 0, scatter: 0, alpha: reduced ? 1 : 0 };
    var mouse = { x: -9999, y: -9999 };
    var t0 = performance.now();

    function resize() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1) * (lite ? 0.75 : 1);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    resize();
    var ro = window.ResizeObserver ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas);
    else window.addEventListener('resize', resize);

    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    }
    function onLeave() { mouse.x = mouse.y = -9999; }
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    function ease(x) { return x * x * (3 - 2 * x); }

    function draw(t) {
      if (G) {
        G.gl.viewport(0, 0, canvas.width, canvas.height);
        G.gl.clear(G.gl.COLOR_BUFFER_BIT);
      } else if (ctx2d) {
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.clearRect(0, 0, W, H);
      }
      if (st.alpha <= 0.01) return;
      if (ctx2d) ctx2d.globalCompositeOperation = 'lighter';

      var size = Math.min(W, H) * (W < 760 ? 0.48 : 0.41);
      var cx = W / 2, cy = H * (W < 760 ? 0.35 : 0.41), f = 2.6;
      var rotY = reduced ? 0.35 : t * 0.35;
      var wob = Math.sin(t * 0.62) * 0.32;
      var form = ease(st.form), lg = ease(st.logo), sc = ease(st.scatter);
      var cs = Math.cos(rotY), sn = Math.sin(rotY);
      var cw = Math.cos(wob), sw = Math.sin(wob);
      var D = G ? G.data : null, HD = canvas.height;
      var n = 0, fill = '';

      for (var idx = 0; idx < P.length; idx++) {
        var p = P[idx];
        var sx = p.sx * cs + p.sz * sn, sz = -p.sx * sn + p.sz * cs;
        var lx = p.lx * cw * 1.28, lz = p.lz - p.lx * sw * 1.28, ly = p.ly * 1.28;
        var x = sx + (lx - sx) * lg;
        var y = p.sy + (ly - p.sy) * lg;
        var z = sz + (lz - sz) * lg;
        var far = 1 - form;
        x += p.rx * far; y += p.ry * far; z += 2.5 * far;
        x += p.rx * sc * 0.9; y += p.ry * sc * 0.9; z += p.rz * sc;
        var breathe = 1 + Math.sin(t * 1.6 + p.ph) * 0.014;
        var k = f / (f + z);
        if (k <= 0) continue;
        var px = cx + x * size * k * breathe;
        var py = cy + y * size * k * breathe;

        var dx = px - mouse.x, dy = py - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 10000) {
          var m = (1 - d2 / 10000) * 28;
          var d = Math.sqrt(d2) || 1;
          p.ox += (dx / d * m - p.ox) * 0.2;
          p.oy += (dy / d * m - p.oy) * 0.2;
        } else {
          p.ox *= 0.92; p.oy *= 0.92;
        }
        px += p.ox; py += p.oy;

        var s = p.s * k * (lite ? 2.1 : 1.7) * (1 + sc);
        var tw = 0.55 + 0.45 * Math.sin(t * 2 + p.ph);
        var alpha = st.alpha * (0.38 + 0.62 * tw) * Math.min(1, k * 0.92) * (1 - sc * 0.85);

        if (D) {
          if (!(alpha > 0)) continue;
          var a = Math.min(1, alpha), colArr = lg > 0.5 ? p.c : GOLD_RGB;
          var cxd = px * dpr, cyd = py * dpr, sd = s * dpr, h = sd / 2 + 1;
          var fy = HD - cyd;
          var x0 = cxd - h, x1 = cxd + h, y0 = cyd - h, y1 = cyd + h;
          var o = n * 6 * FLOATS;
          writeVert(D, o, x0, y0, cxd, fy, sd, colArr, a);
          writeVert(D, o + FLOATS, x1, y0, cxd, fy, sd, colArr, a);
          writeVert(D, o + 2 * FLOATS, x0, y1, cxd, fy, sd, colArr, a);
          writeVert(D, o + 3 * FLOATS, x0, y1, cxd, fy, sd, colArr, a);
          writeVert(D, o + 4 * FLOATS, x1, y0, cxd, fy, sd, colArr, a);
          writeVert(D, o + 5 * FLOATS, x1, y1, cxd, fy, sd, colArr, a);
          n += 1;
        } else if (ctx2d) {
          ctx2d.globalAlpha = alpha;
          var colStr = lg > 0.5 ? p.col : '#ffc61a';
          if (colStr !== fill) { ctx2d.fillStyle = colStr; fill = colStr; }
          ctx2d.fillRect(px - s / 2, py - s / 2, s, s);
        }
      }

      if (G) {
        if (!n) return;
        G.gl.uniform2f(G.uRes, canvas.width, canvas.height);
        G.gl.bufferSubData(G.gl.ARRAY_BUFFER, 0, D.subarray(0, n * 6 * FLOATS));
        G.gl.drawArrays(G.gl.TRIANGLES, 0, n * 6);
      } else if (ctx2d) {
        ctx2d.globalAlpha = 1;
        ctx2d.globalCompositeOperation = 'source-over';
      }
    }

    var frameGap = window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 1000 / 30 - 2 : 0;
    var lastFrame = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!running || document.hidden) return;
      if (frameGap && now - lastFrame < frameGap) return;
      lastFrame = now;
      draw((now - t0) / 1000);
    }
    raf = requestAnimationFrame(frame);

    return {
      state: st,
      intro: function (gsap) {
        if (reduced || !gsap) { st.alpha = 1; st.form = 1; st.logo = 1; return null; }
        return gsap.timeline()
          .to(st, { alpha: 1, duration: 1.1, ease: 'power2.out' }, 0)
          .to(st, { form: 1, duration: 2.0, ease: 'power3.inOut' }, 0)
          .to(st, { logo: 1, duration: 1.9, ease: 'expo.inOut' }, 1.3);
      },
      setScatter: function (v) {
        st.scatter = Math.max(0, Math.min(1, v));
        var was = running;
        running = st.scatter < 0.92;
        if (was && !running) canvas.style.visibility = 'hidden';
        else if (!was && running) canvas.style.visibility = '';
      },
      destroy: function () {
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        window.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerleave', onLeave);
      }
    };
  }

  window.FZWorld3D = {
    createBackdrop: createBackdrop,
    createParticles: createParticles
  };
})(window);
