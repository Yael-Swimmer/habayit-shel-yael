/*
 * איור הפתיח המונפש - מבוסס שכבות (כמו אנימציית "חיתוך" קלאסית).
 *
 * הפנורמה נחתכה לשלושה ספרייטים נפרדים מעל רקע נקי (בלי החלקים הנעים):
 *   1. העלים של העציץ עם הלבבות - "נשימה" ונדנוד עדין, מקובעים בבסיס
 *   2. הזרוע והיד של יעל - תנועות ציור קטנות, המרפק נשאר במקומו
 *   3. העט - זז עם היד ומתנדנד קצת
 * כל ספרייט מצויר ב-WebGL מעל הרקע. אם אין WebGL, או שהמשתמש ביקש פחות תנועה,
 * נשארת התמונה השלמה והסטטית (images/hero/pano.jpg).
 */
(function () {
  var root = document.getElementById("hero-art");
  if (!root) return;
  var stage = root.querySelector(".hero-art-stage");
  var canvas = root.querySelector(".hero-art-canvas");
  if (!stage || !canvas) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var VER = "?v=65";
  var W = 2000, H = 861;                      // מידות הפנורמה (פיקסלים)
  var BG_SRC = "images/hero/bg.jpg" + VER;
  // פתיח: העציץ והעלים מצוירים מההתחלה (סרטון הציור של יעל). רקע בלי העציץ + אנימציה שקופה במיקום העציץ.
  var INTRO = {
    bg: "images/hero/bg-noplant.jpg" + VER,
    vid: "images/hero/plant-draw.webp" + VER,
    rect: [761.78, 26.53, 125.6, 185.7],       // x, y, רוחב, גובה בפנורמה
    ms: 51 * 120 + 200                          // אורך האנימציה (51 פריימים) + רגע
  };
  // זר הלבנדר בפוסטר: אנימציה שקופה בלולאה (הסרטון של יעל) - הזר הסטטי הוסר מהרקע הנקי
  // (אפשר לעבור לזר הסטטי הקודם ב-js/site-options.js, או לבדיקה עם ?lavender=static בכתובת)
  var opts = window.SITE_OPTIONS || {};
  var lavParam = (location.search.match(/[?&]lavender=(static|animated)/) || [])[1];
  var lavAnimated = lavParam ? lavParam === "animated" : opts.lavenderAnimated !== false;
  var LAV = lavAnimated
    ? { src: "images/hero/lavender.webp" + VER, rect: [1082.0, 135.0, 84.23, 125.07] }
    : { src: "images/hero/lavender-static.webp" + VER, rect: [1078.0, 132.0, 90.0, 124.0] };
  // [x, y, רוחב, גובה] של כל ספרייט בתוך הפנורמה + שוליים לתנועה
  var SPRITES = [
    { name: "arm",    src: "images/hero/arm.png" + VER,    rect: [847, 594, 131, 105], pad: 14, mode: 1 },
    { name: "pen",    src: "images/hero/pen.png" + VER,    rect: [929, 630, 56, 70],   pad: 16, mode: 2 },
    { name: "leaves", src: "images/hero/leaves.png" + VER, rect: [757, 24, 134, 139],  pad: 14, mode: 0 }
  ];

  var VERT = [
    "attribute vec2 a_c;",
    "uniform vec4 u_rect;",
    "varying vec2 v_p;",
    "void main() {",
    "  vec2 p = u_rect.xy + a_c * u_rect.zw;",
    "  v_p = p;",
    "  gl_Position = vec4(p.x / " + W + ".0 * 2.0 - 1.0, 1.0 - p.y / " + H + ".0 * 2.0, 0.0, 1.0);",
    "}"
  ].join("\n");

  // v_p = מיקום בפנורמה. לכל ספרייט מחשבים כמה התוכן שלו "זז" בנקודה הזו, ודוגמים את הטקסטורה במקום המקורי
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform sampler2D u_tex;",
    "uniform vec4 u_sprite;",
    "uniform int u_mode;",
    "uniform float u_t;",
    "uniform float u_amp;",
    "uniform float u_ramp;",
    "uniform vec2 u_hand;",
    "uniform float u_rot;",
    "uniform float u_alpha;",
    "varying vec2 v_p;",
    "",
    "void main() {",
    "  vec2 p = v_p;",
    "  vec2 q = p;",
    "  if (u_mode == 0) {",
    "    // עלים: בסיס קבוע בשפת העציץ, התנועה גדלה עם הגובה",
    "    vec2 b = vec2(824.0, 148.0);",
    "    float h = clamp((b.y - p.y) / 118.0, 0.0, 1.0);",
    "    float sway = u_amp * 4.2 * pow(h, 1.6) * (0.8 * sin(u_t * 0.85) + 0.25 * sin(u_t * 1.9 + 0.7));",
    "    float s = 0.028 * u_amp * sin(u_t * 1.15) * smoothstep(0.0, 0.12, h);",
    "    vec2 flutter = vec2(sin(u_t * 1.3 + p.x * 0.12 + p.y * 0.05), cos(u_t * 1.05 + p.y * 0.10 - p.x * 0.06)) * 0.9 * u_amp * h * h;",
    "    vec2 d = vec2(sway, 0.0) + (p - b) * s + flutter;",
    "    q = p - d * u_ramp;",
    "  } else if (u_mode == 1) {",
    "    // זרוע: המרפק במקום, היד זזה (משקל גדל לאורך האמה)",
    "    vec2 e = vec2(862.0, 650.0);",
    "    vec2 u = vec2(0.94, 0.34);",
    "    float w = clamp(dot(p - e, u) / 113.0, 0.0, 1.0);",
    "    w = w * w * (3.0 - 2.0 * w);",
    "    q = p - u_hand * w;",
    "  } else {",
    "    // עט: מתנדנד סביב אחיזת האצבעות - הקצה התחתון (הקצה) זז עם היד, העליון זז פחות",
    "    vec2 top = vec2(935.0, 637.0);",
    "    vec2 dir = vec2(0.5287, 0.8488);",
    "    float k = clamp(dot(p - top, dir) / 62.4, 0.0, 1.0);",
    "    vec2 g = vec2(955.0, 666.0);",
    "    vec2 r = p - g - u_hand * (0.4 + 0.6 * k);",
    "    float c = cos(u_rot), sn = sin(u_rot);",
    "    q = g + vec2(c * r.x + sn * r.y, -sn * r.x + c * r.y);",
    "  }",
    "  vec2 uv = (q - u_sprite.xy) / u_sprite.zw;",
    "  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) {",
    "    gl_FragColor = vec4(0.0);",
    "  } else {",
    "    gl_FragColor = texture2D(u_tex, uv) * u_alpha;",
    "  }",
    "}"
  ].join("\n");

  var gl, program, U = {}, textures = {}, raf = 0, visible = true, paused = false, started = false;
  var liveAt = 0, amp = 1, bgImg = null;
  var introActive = false, introEndAt = 0, introBgEl = null, introVidEl = null;

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || "shader compile failed");
    }
    return sh;
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  function fail() {
    stop();
    root.classList.remove("is-live");
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = stage.clientWidth || 1;
    var w = Math.max(1, Math.round(cw * dpr));
    var h = Math.max(1, Math.round(w * H / W));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    // בתצוגה קטנה (טלפון) התנועה מוגדלת כדי שתישאר נראית לעין
    amp = clamp(0.7 / (cw / W), 1, 1.9);
  }

  // תנועת הציור של היד: משיכות קטנות עם הפסקות קצרות ביניהן
  function handAt(t, ramp) {
    var env = 0.25 + 0.75 * smooth(-0.2, 0.6, Math.sin(t * 0.31));
    var a = 5.2 * amp * env * ramp;
    var x = a * (0.62 * Math.sin(t * 3.6) + 0.3 * Math.sin(t * 5.9 + 1.2) + 0.1 * Math.sin(t * 1.3));
    var y = a * 0.42 * (Math.sin(t * 3.6 + 1.3) + 0.5 * Math.sin(t * 4.7 + 0.3));
    return { x: x, y: y, rot: 0.04 * amp * env * ramp * Math.sin(t * 3.6 + 0.9) };
  }

  // העלים של הספרייט מופיעים רק אחרי שהפתיח נגמר (בזמן הפתיח העלים מצויירים בסרטון)
  function leavesAlpha(t) {
    if (introActive) return 0;
    if (introEndAt) return smooth(0, 0.9, t - introEndAt);
    return 1;
  }

  // שכבת תמונה מונפשת (webp) במיקום קבוע בפנורמה, באחוזים מהבמה
  function placeOverlay(el, r, cls) {
    el.className = cls;
    el.alt = ""; el.setAttribute("aria-hidden", "true");
    el.style.left = (r[0] / W * 100) + "%";
    el.style.top = (r[1] / H * 100) + "%";
    el.style.width = (r[2] / W * 100) + "%";
    el.style.height = (r[3] / H * 100) + "%";
    stage.insertBefore(el, canvas);
  }

  function startIntro(bgEl, vidEl) {
    introActive = true;
    introBgEl = bgEl; introVidEl = vidEl;
    bgEl.className = "hero-art-bg hero-art-bg-intro";
    bgEl.alt = ""; bgEl.setAttribute("aria-hidden", "true");
    bgImg.classList.add("hero-art-bg-full");
    stage.insertBefore(bgEl, bgImg);
    root.classList.add("intro-active");
    vidEl.className = "hero-art-plantvid";
    vidEl.alt = ""; vidEl.setAttribute("aria-hidden", "true");
    var r = INTRO.rect;
    vidEl.style.left = (r[0] / W * 100) + "%";
    vidEl.style.top = (r[1] / H * 100) + "%";
    vidEl.style.width = (r[2] / W * 100) + "%";
    vidEl.style.height = (r[3] / H * 100) + "%";
    stage.insertBefore(vidEl, canvas);
    setTimeout(endIntro, INTRO.ms);
  }

  function endIntro() {
    introActive = false;
    introEndAt = performance.now() / 1000;
    bgImg.style.transition = "opacity .9s ease";
    root.classList.remove("intro-active");
    introVidEl.style.transition = "opacity .9s ease";
    introVidEl.style.opacity = "0";
    setTimeout(function () {
      if (introVidEl.parentNode) introVidEl.parentNode.removeChild(introVidEl);
      if (introBgEl.parentNode) introBgEl.parentNode.removeChild(introBgEl);
      bgImg.style.transition = "";
    }, 1300);
  }

  function draw(t) {
    resize();
    var ramp = smooth(0, 1.6, t - liveAt);
    var hand = handAt(t, ramp);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.t, t);
    gl.uniform1f(U.amp, amp);
    gl.uniform1f(U.ramp, ramp);
    gl.uniform2f(U.hand, hand.x, hand.y);
    gl.uniform1f(U.rot, hand.rot);
    for (var i = 0; i < SPRITES.length; i++) {
      var s = SPRITES[i], r = s.rect;
      gl.bindTexture(gl.TEXTURE_2D, textures[s.name]);
      gl.uniform4f(U.rect, r[0] - s.pad, r[1] - s.pad, r[2] + 2 * s.pad, r[3] + 2 * s.pad);
      gl.uniform4f(U.sprite, r[0], r[1], r[2], r[3]);
      gl.uniform1i(U.mode, s.mode);
      gl.uniform1f(U.alpha, s.name === "leaves" ? leavesAlpha(t) : 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  function loop(now) {
    raf = 0;
    if (!visible || document.hidden || paused) return;
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (!raf && started && visible && !document.hidden && !paused) raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = reject;
      im.src = src;
    });
  }

  function setup(images) {
    var isGL2 = true;
    gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) {
      isGL2 = false;
      gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    }
    if (!gl) throw new Error("no webgl");

    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link failed");
    gl.useProgram(program);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(program, "a_c");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    ["rect", "sprite", "mode", "t", "amp", "ramp", "hand", "rot", "alpha", "tex"].forEach(function (n) {
      U[n] = gl.getUniformLocation(program, "u_" + n);
    });
    gl.uniform1i(U.tex, 0);

    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    SPRITES.forEach(function (s, i) {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, images[i]);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      textures[s.name] = tex;
    });

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      fail();
    });
  }

  function init() {
    var introOn = (window.SITE_OPTIONS || {}).plantIntro !== false;
    var extras = introOn
      ? [loadImage(INTRO.bg).catch(function () { return null; }), loadImage(INTRO.vid).catch(function () { return null; })]
      : [Promise.resolve(null), Promise.resolve(null)];
    Promise.all([loadImage(BG_SRC)].concat(SPRITES.map(function (s) { return loadImage(s.src); }), extras, [loadImage(LAV.src)]))
      .then(function (imgs) {
        var n = SPRITES.length;
        var introBgImg = imgs[1 + n], introVidImg = imgs[2 + n], lavImg = imgs[3 + n];
        imgs = imgs.slice(0, 1 + n);
        bgImg = imgs[0];
        bgImg.className = "hero-art-bg";
        bgImg.alt = "";
        bgImg.setAttribute("aria-hidden", "true");
        setup(imgs.slice(1));
        stage.insertBefore(bgImg, canvas);
        placeOverlay(lavImg, LAV.rect, "hero-art-lavender");
        started = true;
        liveAt = performance.now() / 1000;
        var hr = root.getBoundingClientRect();
        var inView = hr.bottom > 0 && hr.top < window.innerHeight * 0.75;
        if (introBgImg && introVidImg && inView) startIntro(introBgImg, introVidImg);
        draw(liveAt);
        // מחליפים את התמונה השלמה ברקע הנקי + הספרייטים (ברגע ההחלפה הכל נראה זהה)
        root.classList.add("is-live");

        if ("IntersectionObserver" in window) {
          new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible) start(); else stop();
          }).observe(root);
        }
        document.addEventListener("visibilitychange", function () {
          if (document.hidden) stop(); else start();
        });
        window.addEventListener("resize", function () {
          if (started && !raf) draw(performance.now() / 1000);
        });
        start();

        // כלי בדיקה בלבד: ?heroartdebug בכתובת מאפשר לצייר רגע מסוים
        if (/[?&]heroartdebug/.test(location.search)) {
          window.__heroArt = {
            renderAt: function (t) { paused = true; stop(); liveAt = -100; draw(t); }
          };
        }
      })
      .catch(function () { fail(); });
  }

  if (document.readyState === "complete") init();
  else window.addEventListener("load", init);
})();
