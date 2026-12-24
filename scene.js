/* ==========================================================================
   STEP English School — scene.js
   O mundo 3D: uma escada em hélice que o visitante sobe ao rolar a página.
   Tudo aqui é gerado por código (sem modelos nem texturas para baixar).

   É carregado pelo script.js só depois do conteúdo, e só se houver WebGL.
   script.js informa a posição na escada com setShot(); aqui só se desenha.
   ========================================================================== */
window.StepScene = (function () {
  "use strict";
  var T = window.THREE;

  /* ---------- Medidas da escada ---------- */
  var R = 8; // raio até o meio do degrau
  var WIDTH = 3.5; // largura do degrau
  var TURN = 0.165; // quanto cada degrau gira (radianos)
  var RISE = 0.5; // altura de cada degrau
  var AHEAD = 17; // degraus já montados à frente do visitante

  var RED = "#dc2535",
    BLUE = "#3e4095",
    NAVY = "#182757",
    YELLOW = "#f7b52c",
    WHITE = "#ffffff";

  /* ---------- Degraus: [inglês, português] ----------
     Os 14 degraus do meio são as idades: um degrau para cada ano. */
  var BEFORE = [
    ["hello", "olá"],
    ["yes!", "sim!"],
    ["please", "por favor"],
    ["thank you", "obrigado"],
    ["good morning", "bom dia"],
    ["my name is…", "meu nome é…"],
    ["how are you?", "como vai você?"],
    ["I like it", "eu gosto"],
    ["nice to meet you", "prazer em conhecer você"],
    ["what time is it?", "que horas são?"],
    ["where are you from?", "de onde você é?"],
    ["let's go!", "vamos lá!"],
    ["see you soon", "até logo"],
    ["one more time", "mais uma vez"],
    ["I can do it", "eu consigo"],
    ["step by step", "passo a passo"],
  ];
  var AFTER = [
    ["that makes sense", "isso faz sentido"],
    ["it's a piece of cake", "é moleza"],
    ["long time no see!", "quanto tempo!"],
    ["let's keep in touch", "vamos manter contato"],
    ["I've been practicing", "eu tenho praticado"],
    ["I got this", "deixa comigo"],
    ["speak your mind", "diga o que pensa"],
    ["way to go!", "mandou bem!"],
    ["you did it!", "você conseguiu!"],
  ];
  var AGE_WORDS = [
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
  ];
  var FIRST_AGE = BEFORE.length;
  var steps = BEFORE.map(function (w) {
    return { label: w[0], en: w[0], pt: w[1], side: RED, ink: WHITE };
  });
  AGE_WORDS.forEach(function (w, i) {
    var age = i + 5,
      band = age < 10 ? 0 : age < 13 ? 1 : age < 18 ? 2 : 3;
    steps.push({
      label: age === 18 ? "18+" : String(age),
      en: w,
      pt: age + " anos",
      side: [BLUE, YELLOW, RED, WHITE][band],
      ink: band % 2 ? NAVY : WHITE,
    });
  });
  AFTER.forEach(function (w) {
    steps.push({ label: w[0], en: w[0], pt: w[1], side: RED, ink: WHITE });
  });
  var N = steps.length;

  /* ---------- Céu: vai do dia à noite conforme a idade sobe ----------
     p = degrau; cores do alto, do horizonte; n = noite (estrelas) */
  var SKY = [
    { p: 0, top: "#7fa6f5", low: "#dbe7ff", n: 0, sun: "#fff4e0", power: 2.4, amb: 2.1 },
    { p: 12, top: "#5f93f2", low: "#cfe3ff", n: 0, sun: "#fff4e0", power: 2.4, amb: 2.1 },
    { p: 19.5, top: "#4f8df0", low: "#cbe6ff", n: 0, sun: "#fff0d2", power: 2.4, amb: 2.1 },
    { p: 22, top: "#8a86dd", low: "#ffd0ae", n: 0, sun: "#ffc48a", power: 2.5, amb: 1.9 },
    { p: 24.6, top: "#6f6ac9", low: "#ffbf9c", n: 0.1, sun: "#ffb67a", power: 2.4, amb: 1.8 },
    { p: 25.8, top: "#0f1a45", low: "#36479a", n: 1, sun: "#c9d5ff", power: 1.8, amb: 1.7 },
    { p: 29, top: "#0f1a45", low: "#36479a", n: 1, sun: "#c9d5ff", power: 1.8, amb: 1.7 },
    { p: 31, top: "#7d86e6", low: "#ffd0bd", n: 0, sun: "#ffe0bd", power: 2.4, amb: 2.0 },
    { p: 33, top: "#6b8df0", low: "#ffd9c4", n: 0, sun: "#ffe0bd", power: 2.4, amb: 2.0 },
  ];

  var clamp = function (v, a, b) {
    return Math.min(b, Math.max(a, v));
  };
  var lerp = function (a, b, t) {
    return a + (b - a) * t;
  };
  var smooth = function (t) {
    return t * t * (3 - 2 * t);
  };
  // Aproximação suave que não depende da taxa de quadros
  var damp = function (a, b, speed, dt) {
    return lerp(a, b, 1 - Math.exp(-speed * dt));
  };
  function random(seed) {
    // sorteio repetível: a paisagem é sempre a mesma
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function onHelix(p, r, h, out) {
    return out.set(Math.cos(p * TURN) * r, p * RISE + h, Math.sin(p * TURN) * r);
  }

  /* ---------- Peças básicas ---------- */
  function mat(color, extra) {
    return new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.62, metalness: 0 }, extra));
  }
  function roundedShape(w, h, r) {
    var s = new T.Shape(),
      x = -w / 2,
      y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function solid(shape, depth, bevel) {
    var g = new T.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 14,
    });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  function box(w, h, d, r, material) {
    var m = new T.Mesh(solid(roundedShape(w - r * 2, h - r * 2, r), d - r * 2, r), material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  function mesh(geometry, material, x, y, z) {
    var m = new T.Mesh(geometry, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  function textTexture(text, w, h, ink, scale) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    drawText(c.getContext("2d"), text, 0, 0, w, h, ink, scale || 0.8);
    var t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function drawText(ctx, text, x, y, w, h, ink, scale) {
    var size = h * scale;
    ctx.save();
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    if ("fontStretch" in ctx) ctx.fontStretch = "expanded";
    ctx.font = "800 " + size + "px Archivo, Arial, sans-serif";
    var fit = Math.min(1, (w * 0.92) / ctx.measureText(text).width);
    ctx.font = "800 " + size * fit + "px Archivo, Arial, sans-serif";
    ctx.fillText(text, x + w / 2, y + h / 2 + size * fit * 0.32);
    ctx.restore();
  }
  function label(text, w, h, ink, scale) {
    var m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: textTexture(text, Math.round((256 * w) / h), 256, ink, scale),
        transparent: true,
        depthWrite: false,
      }),
    );
    return m;
  }
  function bubble(text, w, color, ink, flip) {
    // balão de fala
    var g = new T.Group(),
      h = 0.86,
      s = roundedShape(w, h, 0.36),
      tail = new T.Shape(),
      d = flip ? -1 : 1;
    tail.moveTo(-0.1 * d, -h / 2 + 0.12);
    tail.lineTo(-0.5 * d, -h / 2 - 0.34);
    tail.lineTo(-0.55 * d, -h / 2 + 0.12);
    var m = mat(color, { roughness: 0.4 });
    g.add(mesh(solid(s, 0.16, 0.05), m), mesh(solid(tail, 0.1, 0.04), m));
    var l = label(text, w * 0.94, 0.62, ink, 0.72);
    l.position.z = 0.15;
    g.add(l);
    return g;
  }

  /* ---------- Objetos de cada fase ---------- */
  function kidsProps() {
    var g = new T.Group(),
      colors = [RED, "#f7b52c", BLUE];
    [
      ["A", -0.62, 0, 0.12],
      ["B", 0.62, 0, -0.16],
      ["C", 0.02, 1.2, 0.2],
    ].forEach(function (b, i) {
      var cube = box(1.12, 1.12, 1.12, 0.1, mat(colors[i]));
      cube.position.set(b[1], b[2], 0);
      cube.rotation.y = b[3];
      for (var f = 0; f < 4; f++) {
        var l = label(b[0], 0.95, 0.95, WHITE, 0.9),
          a = (f * Math.PI) / 2;
        l.position.set(Math.sin(a) * 0.575, 0, Math.cos(a) * 0.575);
        l.rotation.y = a;
        cube.add(l);
      }
      g.add(cube);
    });
    var pencil = new T.Group();
    pencil.add(
      mesh(new T.CylinderGeometry(0.17, 0.17, 2, 6), mat("#f7b52c")),
      mesh(new T.CylinderGeometry(0.175, 0.175, 0.2, 12), mat("#cfd5e4", { roughness: 0.3 }), 0, 1.1),
      mesh(new T.CylinderGeometry(0.17, 0.17, 0.24, 12), mat("#f08a94"), 0, 1.3),
    );
    var wood = mesh(new T.ConeGeometry(0.17, 0.42, 6), mat("#f1d3a8"), 0, -1.21);
    wood.rotation.x = Math.PI;
    var tip = mesh(new T.ConeGeometry(0.06, 0.15, 6), mat(NAVY), 0, -1.36);
    tip.rotation.x = Math.PI;
    pencil.add(wood, tip);
    pencil.position.set(1.75, 0.75, -0.2);
    pencil.rotation.z = -0.35;
    var say = bubble("hi!", 1.3, WHITE, NAVY);
    say.position.set(0.95, 2.6, 0.1);
    g.add(pencil, say);
    return g;
  }
  function preteensProps() {
    // controle de videogame
    var g = new T.Group(),
      shell = mat(BLUE, { roughness: 0.4 }),
      dark = mat(NAVY, { roughness: 0.4 }),
      white = mat(WHITE),
      pad = new T.Group();
    pad.add(box(2.5, 1.25, 0.5, 0.2, shell));
    [-1, 1].forEach(function (s) {
      var grip = box(0.72, 1.35, 0.5, 0.2, shell);
      grip.position.set(s * 0.98, -0.5, 0);
      grip.rotation.z = s * 0.3;
      var stick = mesh(new T.CylinderGeometry(0.2, 0.2, 0.2, 24), dark, s * 0.4, -0.3, 0.32);
      stick.rotation.x = Math.PI / 2;
      pad.add(grip, stick);
    });
    [
      [0.52, 0.17],
      [0.17, 0.52],
    ].forEach(function (d) {
      var bar = box(d[0], d[1], 0.14, 0.03, white);
      bar.position.set(-0.78, 0.2, 0.28);
      pad.add(bar);
    });
    [
      [0, 0.2, RED],
      [0.2, 0, YELLOW],
      [0, -0.2, WHITE],
      [-0.2, 0, "#5fc06a"],
    ].forEach(function (b) {
      var key = mesh(new T.CylinderGeometry(0.1, 0.1, 0.14, 20), mat(b[2]), 0.78 + b[0], 0.2 + b[1], 0.29);
      key.rotation.x = Math.PI / 2;
      pad.add(key);
    });
    pad.position.set(0, 0.65, 0);
    pad.rotation.set(-0.15, 0.3, 0.1);
    var say = bubble("let's play!", 2.5, YELLOW, NAVY);
    say.position.set(0.15, 2.25, 0.1);
    g.add(pad, say);
    return g;
  }
  function teensProps() {
    var g = new T.Group(),
      dark = mat(NAVY, { roughness: 0.4 }),
      red = mat(RED, { roughness: 0.4 }),
      white = mat(WHITE);
    var phones = new T.Group();
    phones.add(mesh(new T.TorusGeometry(0.95, 0.12, 14, 40, Math.PI), dark, 0, 0.25));
    [-1, 1].forEach(function (s) {
      var cup = mesh(new T.CylinderGeometry(0.46, 0.46, 0.3, 32), red, s * 0.95, 0.02);
      cup.rotation.z = Math.PI / 2;
      var pad = mesh(new T.TorusGeometry(0.33, 0.13, 12, 28), white, s * 0.76, 0.02);
      pad.rotation.y = Math.PI / 2;
      phones.add(cup, pad);
    });
    phones.position.set(0, 1.35, 0);
    phones.rotation.set(0.1, 0.45, -0.08);
    var board = new T.Group(),
      deck = mesh(solid(roundedShape(2.7, 0.72, 0.36), 0.05, 0.03), mat("#f7b52c"));
    deck.rotation.x = Math.PI / 2;
    board.add(deck);
    [-0.85, 0.85].forEach(function (x) {
      [-0.26, 0.26].forEach(function (z) {
        var w = mesh(new T.CylinderGeometry(0.14, 0.14, 0.15, 18), dark, x, -0.24, z);
        w.rotation.x = Math.PI / 2;
        board.add(w);
      });
    });
    board.position.set(0.1, -0.15, 0);
    board.rotation.set(0.35, -0.25, 0.14);
    var say = bubble("what's up?", 2.5, RED, WHITE, true);
    say.position.set(-0.1, 3.05, 0.1);
    g.add(phones, board, say);
    return g;
  }
  function adultsProps() {
    var g = new T.Group(),
      white = mat(WHITE),
      red = mat(RED, { roughness: 0.45 });
    var bag = new T.Group();
    bag.add(box(1.75, 1.35, 0.62, 0.12, red));
    [-0.5, 0.5].forEach(function (x) {
      bag.add(box(0.13, 1.4, 0.67, 0.03, white).translateX(x));
    });
    var handle = mesh(new T.TorusGeometry(0.28, 0.06, 10, 24, Math.PI), mat(NAVY), 0, 0.68);
    bag.add(handle);
    bag.rotation.y = -0.3;
    bag.position.set(-0.35, 0, 0);
    var mug = new T.Group();
    mug.add(
      mesh(new T.CylinderGeometry(0.36, 0.31, 0.74, 32), white),
      mesh(new T.CylinderGeometry(0.31, 0.31, 0.02, 32), mat("#4b2a1c"), 0, 0.37),
    );
    var ear = mesh(new T.TorusGeometry(0.2, 0.06, 10, 24), white, 0.4, 0);
    mug.add(ear);
    mug.position.set(1.15, -0.3, 0.35);
    var say = bubble("nice to meet you", 3.5, WHITE, NAVY);
    say.position.set(0.35, 1.75, 0.1);
    g.add(bag, mug, say);
    return g;
  }

  /* ---------- Topo: patamar, porta aberta e bandeira ao vento ---------- */
  function summit() {
    var g = new T.Group(),
      white = mat(WHITE);
    var floor = mesh(new T.CylinderGeometry(3.6, 3.3, 0.55, 56), [mat(RED), white, mat(RED)], 0, -0.27);
    g.add(floor);
    var door = new T.Group();
    [-0.95, 0.95].forEach(function (x) {
      var j = box(0.24, 3.3, 0.36, 0.04, white);
      j.position.set(x, 1.65, 0);
      door.add(j);
    });
    var top = box(2.5, 0.3, 0.44, 0.04, white);
    top.position.set(0, 3.4, 0);
    door.add(top);
    var sign = box(2.3, 0.62, 0.16, 0.05, mat(BLUE));
    sign.position.set(0, 3.95, 0);
    door.add(sign);
    var welcome = label("welcome", 2.1, 0.5, WHITE, 0.8);
    welcome.position.set(0, 3.95, 0.1);
    door.add(welcome);
    var glow = new T.Mesh(new T.PlaneGeometry(1.7, 3.25), new T.MeshBasicMaterial({ color: "#fff3cf" }));
    glow.position.set(0, 1.63, -0.1);
    door.add(glow);
    var hinge = new T.Group();
    hinge.position.set(0.83, 0, 0.12);
    var leaf = box(1.66, 3.2, 0.12, 0.03, mat(RED));
    leaf.position.set(-0.83, 1.63, 0);
    hinge.add(leaf);
    [0.95, 2.35].forEach(function (y) {
      [0.075, -0.075].forEach(function (z) {
        var p = box(1.1, 1.05, 0.04, 0.015, mat("#c01b2a"));
        p.position.set(-0.83, y, z);
        hinge.add(p);
      });
    });
    hinge.add(mesh(new T.SphereGeometry(0.085, 16, 12), mat("#f7b52c", { roughness: 0.25 }), -1.5, 1.6, 0.13));
    door.add(hinge);
    door.position.set(-0.2, 0, -0.5);
    g.add(door);
    var mat2 = box(1.5, 0.05, 0.75, 0.02, mat(NAVY));
    mat2.position.set(-0.2, 0.04, 0.55);
    g.add(mat2);
    var clump = flowerClump(),
      petal = mat(WHITE, { vertexColors: true, side: T.DoubleSide, roughness: 0.55 });
    [
      [-1.75, 0.1],
      [1.95, 0.75],
    ].forEach(function (p) {
      g.add(
        mesh(new T.CylinderGeometry(0.32, 0.23, 0.46, 24), mat(BLUE), p[0], 0.23, p[1]),
        mesh(new T.TorusGeometry(0.32, 0.035, 8, 28).rotateX(Math.PI / 2), white, p[0], 0.46, p[1]),
      );
      var f = mesh(clump, petal, p[0], 0.44, p[1]);
      f.scale.setScalar(1.35);
      g.add(f);
    });
    var pole = mesh(new T.CylinderGeometry(0.06, 0.06, 6.2, 12), white, 1.75, 3.1, -1.1);
    g.add(pole, mesh(new T.SphereGeometry(0.13, 16, 12), mat("#f7b52c"), 1.75, 6.25, -1.1));
    var flag = makeFlag();
    flag.mesh.position.set(1.78, 5.25, -1.1);
    g.add(flag.mesh);
    return { group: g, hinge: hinge, flag: flag.uniforms };
  }
  function makeFlag() {
    var c = document.createElement("canvas"),
      x = c.getContext("2d"),
      i,
      j;
    c.width = 760;
    c.height = 416;
    var s = 416 / 13;
    for (i = 0; i < 13; i++) {
      x.fillStyle = i % 2 ? WHITE : RED;
      x.fillRect(0, i * s, 760, s + 1);
    }
    x.fillStyle = BLUE;
    x.fillRect(0, 0, 304, s * 7);
    x.fillStyle = WHITE;
    for (i = 0; i < 9; i++)
      for (j = 0; j < (i % 2 ? 5 : 6); j++) {
        var cx = 25.3 * (i % 2 ? 2 : 1) + j * 50.6,
          cy = 22.4 * (i + 1);
        x.beginPath();
        for (var k = 0; k < 10; k++) {
          var a = -Math.PI / 2 + (k * Math.PI) / 5,
            r = k % 2 ? 4.4 : 11;
          x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        x.fill();
      }
    var t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    var g = new T.PlaneGeometry(2.7, 1.5, 28, 10);
    g.translate(1.35, 0, 0);
    var u = { uTime: { value: 0 } },
      m = mat(WHITE, { map: t, side: T.DoubleSide });
    m.onBeforeCompile = function (sh) {
      // o vento é calculado na placa de vídeo
      sh.uniforms.uTime = u.uTime;
      sh.vertexShader =
        "uniform float uTime;\n" +
        sh.vertexShader
          .replace(
            "#include <beginnormal_vertex>",
            "float wv = position.x*2.6 - uTime*4.2 + position.y*.7; vec3 objectNormal = normalize(vec3(-cos(wv)*.13*position.x*2.6, 0., 1.));",
          )
          .replace(
            "#include <begin_vertex>",
            "vec3 transformed = position; transformed.z += sin(wv)*.13*position.x; transformed.y -= position.x*position.x*.025;",
          );
    };
    return { mesh: new T.Mesh(g, m), uniforms: u };
  }

  /* ---------- Formas orgânicas ---------- */
  // Junta várias peças numa só malha com cor por vértice (uma única chamada de desenho)
  function merge(parts) {
    var P = [],
      NN = [],
      C = [],
      c = new T.Color();
    parts.forEach(function (part) {
      var g = part.g.index ? part.g.toNonIndexed() : part.g.clone();
      if (part.m) g.applyMatrix4(part.m);
      var p = g.attributes.position,
        n = g.attributes.normal,
        own = g.attributes.color;
      c.set(part.c || WHITE);
      for (var i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i));
        NN.push(n.getX(i), n.getY(i), n.getZ(i));
        if (own) C.push(own.getX(i), own.getY(i), own.getZ(i));
        else C.push(c.r, c.g, c.b);
      }
    });
    var out = new T.BufferGeometry();
    out.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    out.setAttribute("normal", new T.Float32BufferAttribute(NN, 3));
    out.setAttribute("color", new T.Float32BufferAttribute(C, 3));
    return out;
  }
  function place(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, "YXZ")),
      new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1),
    );
  }
  // Corpo esculpido: seções [z, y, meia-largura, meia-altura] ao longo de uma curva suave
  function loft(sections, rings, around, paint) {
    var P = [],
      U = [],
      C = [],
      idx = [],
      n = sections.length - 1,
      c = new T.Color();
    function at(t, k) {
      var x = clamp(t, 0, 1) * n,
        i = Math.min(n - 1, Math.floor(x)),
        f = x - i;
      var a = sections[Math.max(0, i - 1)][k],
        b = sections[i][k],
        d = sections[i + 1][k],
        e = sections[Math.min(n, i + 2)][k];
      return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f);
    }
    for (var r = 0; r <= rings; r++) {
      var t = r / rings,
        z = at(t, 0),
        y = at(t, 1),
        w = Math.max(0, at(t, 2)),
        h = Math.max(0, at(t, 3));
      var tz = at(t + 0.01, 0) - at(t - 0.01, 0),
        ty = at(t + 0.01, 1) - at(t - 0.01, 1),
        l = Math.hypot(tz, ty) || 1;
      for (var s = 0; s <= around; s++) {
        var a = (s / around) * Math.PI * 2,
          back = Math.sin(a);
        P.push(Math.cos(a) * w, y + (tz / l) * back * h, z - (ty / l) * back * h);
        U.push(s / around, t);
        if (paint) {
          paint(c, t, back);
          C.push(c.r, c.g, c.b);
        }
        if (r < rings && s < around) {
          var q = r * (around + 1) + s;
          idx.push(q, q + 1, q + around + 1, q + 1, q + around + 2, q + around + 1);
        }
      }
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
    if (paint) g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // Uma pena: lâmina curva que nasce na origem e aponta para +x
  function feather(len, wide, bend, from, to) {
    var P = [],
      C = [],
      idx = [],
      a = new T.Color(from),
      b = new T.Color(to),
      c = new T.Color(),
      n = 9;
    for (var i = 0; i <= n; i++) {
      var t = i / n,
        w = wide * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.12 + t * 0.88)), 0.6) * (t > 0.98 ? 0.35 : 1),
        z = -bend * t * t;
      P.push(t * len, 0, z + w * 0.35, t * len, w * 0.16, z, t * len, 0, z - w * 0.65);
      for (var k = 0; k < 3; k++) {
        c.copy(a)
          .lerp(b, t)
          .multiplyScalar(k === 1 ? 0.72 : 1);
        C.push(c.r, c.g, c.b);
      }
      if (i < n) {
        var q = i * 3;
        idx.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5);
      }
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(C, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  /* ---------- O beija-flor, símbolo de Santa Teresa ----------
     Verde-esmeralda, coroa violeta, garganta vermelha e cauda azul em tesoura. */
  function makeBird() {
    var root = new T.Group(),
      body = new T.Group();
    root.add(body);
    var green = new T.Color("#13c274"),
      deep = new T.Color("#0a8f78"),
      violet = new T.Color("#5b41e6"),
      ruby = new T.Color("#e0142e"),
      cream = new T.Color("#e9f1ea");
    var ss = function (a, b, x) {
      return smooth(clamp((x - a) / (b - a), 0, 1));
    };
    var torso = loft(
      [
        [-0.56, -0.6, 0.03, 0.02],
        [-0.44, -0.46, 0.085, 0.065],
        [-0.3, -0.27, 0.155, 0.14],
        [-0.15, -0.07, 0.205, 0.198],
        [-0.02, 0.12, 0.212, 0.212],
        [0.06, 0.29, 0.172, 0.178],
        [0.1, 0.41, 0.137, 0.143],
        [0.15, 0.515, 0.148, 0.148],
        [0.225, 0.585, 0.142, 0.132],
        [0.31, 0.602, 0.092, 0.084],
        [0.375, 0.602, 0.038, 0.034],
        [0.4, 0.602, 0.0, 0.0],
      ],
      64,
      40,
      function (c, t, back) {
        c.copy(green).lerp(deep, ss(0.45, 0.05, t) * 0.7);
        c.lerp(cream, ss(0.05, -0.55, back) * ss(0.5, 0.4, t) * ss(0.02, 0.14, t)); // barriga clara
        c.lerp(ruby, ss(0.12, -0.12, back) * ss(0.44, 0.5, t) * ss(0.86, 0.8, t)); // garganta
        c.lerp(violet, ss(0.42, 0.66, back) * ss(0.62, 0.7, t)); // coroa
      },
    );
    var plumage = mat(WHITE, { vertexColors: true, roughness: 0.38, metalness: 0.08 });
    plumage.defines = { USE_UV: "" };
    plumage.onBeforeCompile = function (sh) {
      // penas em escama, que mudam de cor conforme o ângulo da luz
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nvec2 q = vUv*vec2(34.,46.); q.x += .5*mod(floor(q.y),2.); vec2 f = fract(q)-vec2(.5,.15);\n" +
          "float scale = smoothstep(.75,.2,length(f*vec2(1.,.85))); float facing = abs(dot(normalize(vNormal), normalize(vViewPosition)));\n" +
          "float vivid = max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)) - min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));\n" +
          "diffuseColor.rgb *= mix(1., .84+.34*scale, smoothstep(.1,.35,vivid));\n" +
          "vec3 shift = diffuseColor.r > diffuseColor.g ? vec3(.95,.28,.05) : vec3(.03,.62,.85);\n" +
          "diffuseColor.rgb = mix(diffuseColor.rgb, shift, smoothstep(.62,.12,facing)*.6*smoothstep(.1,.35,vivid));",
      );
    };
    body.add(mesh(torso, plumage));

    var bill = [
      [0.36, 0.602, 0.032, 0.028],
      [0.5, 0.612, 0.021, 0.019],
      [0.72, 0.612, 0.015, 0.014],
      [0.94, 0.59, 0.011, 0.01],
      [1.06, 0.568, 0.004, 0.004],
    ];
    var fine = [{ g: loft(bill, 18, 10), c: "#20222e" }];
    [-1, 1].forEach(function (s) {
      fine.push(
        { g: new T.SphereGeometry(0.041, 18, 14), m: place(s * 0.121, 0.592, 0.222), c: "#0b0d16" },
        {
          g: new T.SphereGeometry(0.018, 10, 8),
          m: place(s * 0.137, 0.607, 0.172, 0, 0, 0, 0.7, 0.8, 1.2),
          c: "#ffffff",
        }, // pinta branca atrás do olho
        { g: new T.CylinderGeometry(0.011, 0.009, 0.11, 6), m: place(s * 0.06, -0.31, -0.13, -0.6), c: "#2a2530" },
        {
          g: new T.TorusGeometry(0.024, 0.008, 5, 10, 4),
          m: place(s * 0.06, -0.37, -0.09, 0, Math.PI / 2),
          c: "#2a2530",
        },
      );
    });
    var details = mesh(merge(fine), mat(WHITE, { vertexColors: true, roughness: 0.16 }));
    body.add(details);
    [-1, 1].forEach(function (s) {
      body.add(
        new T.Mesh(new T.SphereGeometry(0.0115, 8, 6), new T.MeshBasicMaterial({ color: WHITE }))
          .translateX(s * 0.152)
          .translateY(0.61)
          .translateZ(0.238),
      );
    });

    // Cauda em tesoura: as penas de fora são as mais compridas
    var tail = new T.Group(),
      tp = [];
    for (var k = -4; k <= 4; k++)
      if (k) {
        var o = Math.abs(k);
        tp.push({
          g: feather(0.4 + o * 0.115, 0.115, 0.03 * k, "#2456c4", "#132a7a"),
          m: place(k * 0.014, o * 0.007, 0, 0, Math.PI / 2 - k * 0.085, 0),
        });
      }
    var quill = mat(WHITE, { vertexColors: true, side: T.DoubleSide, roughness: 0.34, metalness: 0.25 });
    tail.add(mesh(merge(tp), quill));
    tail.position.set(0, -0.54, -0.5);
    tail.rotation.x = -0.88;
    body.add(tail);

    // Asa: 10 penas longas, 6 curtas e a cobertura verde no "braço"
    var wp = [],
      a,
      f;
    for (k = 0; k < 10; k++) {
      f = k / 9;
      a = 0.1 - f * 0.98;
      wp.push({
        g: feather(0.92 - f * 0.36, 0.125, 0.1, "#2a8f96", "#27356f"),
        m: place(0.3 - f * 0.05, -k * 0.004, 0.02 - f * 0.03, 0, -a, 0),
      });
    }
    for (k = 0; k < 6; k++) {
      f = k / 5;
      wp.push({
        g: feather(0.5 - f * 0.12, 0.13, 0.02, "#1f9f83", "#285a80"),
        m: place(0.24 - f * 0.2, -0.04 - k * 0.003, -0.01, 0, 0.98 + f * 0.42, 0),
      });
    }
    for (k = 0; k < 9; k++) {
      f = k / 8;
      wp.push({
        g: feather(0.25 - f * 0.05, 0.1, 0.01, "#0fae6c", "#0a7f63"),
        m: place(0.33 - f * 0.28, 0.012, 0.035, 0, 0.15 + f * 1.05, 0),
      });
    }
    wp.push({
      g: new T.SphereGeometry(1, 12, 8),
      m: place(0.17, 0, 0.035, 0, 0.05, 0, 0.21, 0.03, 0.045),
      c: "#0fae6c",
    });
    var wing = merge(wp),
      ghost = mat(WHITE, {
        vertexColors: true,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        roughness: 0.6,
      });
    var wings = [1, -1].map(function (s) {
      // a asa sólida e três rastros: o borrão do bater de asas
      return [quill, ghost, ghost, ghost].map(function (material, i) {
        var pivot = new T.Group(),
          m = new T.Mesh(wing, material);
        m.scale.x = s;
        m.castShadow = !i;
        pivot.add(m);
        pivot.rotation.order = "YZX";
        pivot.position.set(s * 0.13, 0.25, -0.05);
        body.add(pivot);
        return pivot;
      });
    });
    return { root: root, body: body, wings: wings, tail: tail };
  }

  /* ---------- Flores: cada touceira é uma malha só, repetida nos degraus ---------- */
  function flowerClump() {
    var parts = [],
      rnd = random(5),
      i,
      k;
    for (i = 0; i < 9; i++) {
      var a = (i / 9) * Math.PI * 2 + rnd() * 0.4;
      parts.push({
        g: feather(0.42 + rnd() * 0.2, 0.17, 0, "#1f8f55", "#5fc06a"),
        m: place(0, 0.02, 0, 0, a, 0.45 + rnd() * 0.65),
      });
    }
    [
      [0.02, 0.62, 0.05, "#ff5a6b", 1],
      [-0.22, 0.44, 0.13, "#f7b52c", 0.8],
      [0.23, 0.4, 0.15, "#ffffff", 0.75],
    ].forEach(function (f) {
      var len = Math.hypot(f[0], f[1], f[2]);
      parts.push({
        g: new T.CylinderGeometry(0.012, 0.018, len, 6),
        m: place(f[0] / 2, f[1] / 2, f[2] / 2, Math.atan2(f[2], f[1]), 0, -Math.atan2(f[0], f[1])),
        c: "#2b8a50",
      });
      for (k = 0; k < 5; k++) {
        var b = (k / 5) * Math.PI * 2;
        parts.push({
          g: new T.SphereGeometry(1, 10, 8),
          m: place(
            f[0] + Math.sin(b) * 0.095 * f[4],
            f[1] + Math.cos(b) * 0.095 * f[4],
            f[2],
            0,
            0,
            -b,
            0.062 * f[4],
            0.098 * f[4],
            0.026,
          ),
          c: f[3],
        });
      }
      parts.push({
        g: new T.SphereGeometry(0.045 * f[4], 10, 8),
        m: place(f[0], f[1], f[2] + 0.03),
        c: f[3] === "#f7b52c" ? "#b5561b" : "#f7b52c",
      });
    });
    return merge(parts);
  }

  /* ---------- Montanhas de Santa Teresa e nuvens ---------- */
  function mountains() {
    var g = new T.Group();
    [
      [34, 5, -7, "#2f8f6d", 9, 900],
      [50, 9, -8, "#3b8a96", 21, 480],
      [70, 15, -9, "#6d8fd6", 33],
    ].forEach(function (l) {
      var rnd = random(l[4]),
        seg = 110,
        v = [],
        idx = [],
        phase = [rnd() * 6, rnd() * 6, rnd() * 6];
      for (var i = 0; i <= seg; i++) {
        var a = (i / seg) * Math.PI * 2;
        var h =
          0.5 +
          0.24 * Math.sin(a * 5 + phase[0]) +
          0.16 * Math.sin(a * 11 + phase[1]) +
          0.1 * Math.sin(a * 23 + phase[2]);
        var inner = l[0] - 9,
          c = Math.cos(a),
          s = Math.sin(a);
        v.push(
          c * inner,
          l[2] - 5,
          s * inner,
          c * (l[0] - 3),
          l[2] + h * l[1] * 0.55,
          s * (l[0] - 3),
          c * l[0],
          l[2] + h * l[1],
          s * l[0],
        );
        if (i < seg) {
          var b = i * 3;
          idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
        }
      }
      var geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      geo.setIndex(idx);
      geo = geo.toNonIndexed();
      geo.computeVertexNormals();
      g.add(new T.Mesh(geo, mat(l[3], { side: T.DoubleSide, flatShading: true, roughness: 1 })));
      if (l[5]) forest(g, l, phase, rnd);
    });
    g.add(village());
    return g;
  }
  function village() {
    // o vale com as casinhas da cidade
    var g = new T.Group(),
      rnd = random(31),
      m = new T.Matrix4(),
      i;
    var floor = new T.Mesh(new T.CircleGeometry(27, 40).rotateX(-Math.PI / 2), mat("#4aa277", { roughness: 1 }));
    floor.position.y = -12;
    g.add(floor);
    var roof = new T.ConeGeometry(0.98, 0.62, 4).rotateY(Math.PI / 4).scale(1, 1, 0.8);
    var house = merge([
      { g: solid(roundedShape(1.2, 0.8, 0.02), 0.9, 0.01), m: place(0, 0.4, 0), c: WHITE },
      { g: roof, m: place(0, 1.11, 0), c: "#d8503f" },
      { g: new T.PlaneGeometry(0.24, 0.46), m: place(-0.28, 0.24, 0.475), c: BLUE },
      { g: new T.PlaneGeometry(0.26, 0.24), m: place(0.24, 0.46, 0.475), c: "#f7c65a" },
    ]);
    var town = new T.InstancedMesh(house, mat(WHITE, { vertexColors: true, roughness: 0.9 }), 34);
    for (i = 0; i < 34; i++) {
      // em volta de uma pracinha
      var a = rnd() * Math.PI * 2,
        r = 9 + (i % 4) * 4.2 + rnd() * 1.6;
      m.copy(
        place(Math.cos(a) * r, -12, Math.sin(a) * r, 0, -a - Math.PI / 2 + (rnd() - 0.5) * 0.5, 0, 1.1 + rnd() * 0.5),
      );
      town.setMatrixAt(i, m);
    }
    town.frustumCulled = false;
    g.add(town);
    return g;
  }
  function forest(g, l, phase, rnd) {
    // copas de árvores espalhadas pela encosta
    var canopy = merge([
      { g: new T.IcosahedronGeometry(0.8, 1), m: place(0, 0.35, 0) },
      { g: new T.IcosahedronGeometry(0.62, 0), m: place(0.72, 0.02, 0.2, 0.4) },
      { g: new T.IcosahedronGeometry(0.58, 0), m: place(-0.66, -0.02, 0.28, 0, 0.7) },
      { g: new T.IcosahedronGeometry(0.55, 0), m: place(0.05, -0.02, -0.66, 0.9) },
    ]);
    var trees = new T.InstancedMesh(canopy, mat(WHITE, { roughness: 1, flatShading: true }), l[5]),
      m = new T.Matrix4(),
      c = new T.Color();
    for (var i = 0; i < l[5]; i++) {
      var a = rnd() * Math.PI * 2,
        t = Math.pow(rnd(), 0.7),
        h =
          0.5 +
          0.24 * Math.sin(a * 5 + phase[0]) +
          0.16 * Math.sin(a * 11 + phase[1]) +
          0.1 * Math.sin(a * 23 + phase[2]);
      var mid = l[2] + h * l[1] * 0.55,
        r = t < 0.5 ? l[0] - 9 + t * 12 : l[0] - 3 + (t - 0.5) * 6,
        y = t < 0.5 ? lerp(l[2] - 5, mid, t * 2) : lerp(mid, l[2] + h * l[1], t * 2 - 1);
      var s = ((0.26 + rnd() * rnd() * 0.5) * l[0]) / 34;
      m.copy(place(Math.cos(a) * r, y + s * 0.3, Math.sin(a) * r, 0, rnd() * 6.3, 0, s, s * (0.85 + rnd() * 0.4), s));
      trees.setMatrixAt(i, m);
      trees.setColorAt(i, c.set(l[3]).offsetHSL((rnd() - 0.6) * 0.06, 0.04, (rnd() - 0.45) * 0.13));
    }
    trees.frustumCulled = false;
    g.add(trees);
  }
  function clouds() {
    var rnd = random(77),
      puffs = [],
      m = new T.Matrix4();
    for (var i = 0; i < 24; i++) {
      var a = rnd() * Math.PI * 2,
        r = 24 + rnd() * 18,
        y = -4 + rnd() * 30,
        s = 0.9 + rnd() * 1.3;
      [
        [-1.75, -0.12, 0.5],
        [-0.95, 0.1, 0.82],
        [0, 0.42, 1.08],
        [0.95, 0.14, 0.86],
        [1.8, -0.1, 0.55],
        [0.45, -0.05, 0.8],
        [-0.5, -0.08, 0.78],
      ].forEach(function (b, k) {
        var x = b[0] * s,
          d = (k > 4 ? -0.55 : 0) * s;
        puffs.push([
          Math.cos(a) * (r + d) - Math.sin(a) * x,
          y + b[1] * s,
          Math.sin(a) * (r + d) + Math.cos(a) * x,
          b[2] * s * (0.92 + rnd() * 0.16),
        ]);
      });
    }
    var mesh = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 3),
      mat(WHITE, { roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.22 }),
      puffs.length,
    );
    puffs.forEach(function (p, i) {
      m.makeScale(p[3], p[3] * 0.72, p[3]);
      m.setPosition(p[0], p[1], p[2]);
      mesh.setMatrixAt(i, m);
    });
    mesh.frustumCulled = false;
    return mesh;
  }

  /* ---------- Todos os degraus em 3 chamadas de desenho ---------- */
  function staircase() {
    var a = TURN * 1.12,
      r0 = R - WIDTH / 2,
      r1 = R + WIDTH / 2,
      s = new T.Shape(),
      i;
    s.moveTo(r0, 0);
    s.lineTo(r1, 0);
    for (i = 1; i <= 8; i++) s.lineTo(Math.cos((a * i) / 8) * r1, Math.sin((a * i) / 8) * r1);
    for (i = 8; i >= 1; i--) s.lineTo(Math.cos((a * i) / 8) * r0, Math.sin((a * i) / 8) * r0);
    var geo = new T.ExtrudeGeometry(s, {
      depth: RISE - 0.04,
      bevelEnabled: true,
      bevelSize: 0.035,
      bevelThickness: 0.035,
      bevelSegments: 3,
    });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, -0.035, 0);
    function part(group, material) {
      var g = geo.clone(),
        range = geo.groups[group];
      g.clearGroups();
      g.setDrawRange(range.start, range.count);
      var m = new T.InstancedMesh(g, material, N);
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      return m;
    }
    var tread = part(0, mat("#fbfcff")),
      side = part(1, mat(WHITE, { roughness: 0.5 }));
    side.instanceMatrix = tread.instanceMatrix;
    tread.instanceMatrix.setUsage(T.DynamicDrawUsage);
    steps.forEach(function (st, k) {
      side.setColorAt(k, new T.Color(st.side));
    });

    // Uma única textura guarda todas as frases; cada degrau mostra o seu pedaço
    var COLS = 2,
      ROWS = Math.ceil(N / COLS),
      cw = 1024,
      ch = 146,
      c = document.createElement("canvas"),
      offs = [];
    c.width = cw * COLS;
    c.height = ch * ROWS;
    var ctx = c.getContext("2d");
    steps.forEach(function (st, k) {
      var x = k % COLS,
        y = Math.floor(k / COLS);
      drawText(ctx, st.label, x * cw, y * ch, cw, ch, st.ink, 0.84);
      offs.push(x / COLS, 1 - (y + 1) / ROWS);
    });
    var tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 8;
    var plane = new T.PlaneGeometry(WIDTH - 0.1, ((WIDTH - 0.1) * ch) / cw);
    plane.rotateY(Math.PI);
    plane.translate(R, -RISE / 2 - 0.01, -0.042);
    plane.setAttribute("aCell", new T.InstancedBufferAttribute(new Float32Array(offs), 2));
    var wm = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    wm.onBeforeCompile = function (sh) {
      sh.vertexShader =
        "attribute vec2 aCell;\n" +
        sh.vertexShader.replace(
          "#include <uv_vertex>",
          "#include <uv_vertex>\nvMapUv = aCell + uv * vec2(1./" + COLS + ".,1./" + ROWS + ".);",
        );
    };
    var words = new T.InstancedMesh(plane, wm, N);
    words.instanceMatrix = tread.instanceMatrix;
    words.frustumCulled = false;
    words.renderOrder = 2;
    return { tread: tread, side: side, words: words };
  }

  /* ==================== Montagem ==================== */
  function create(canvas, options) {
    var renderer = new T.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    var scene = new T.Scene(),
      camera = new T.PerspectiveCamera(36, 1, 0.1, 220);
    scene.fog = new T.Fog("#dbe7ff", 22, 92);

    var hemi = new T.HemisphereLight("#ffffff", "#8fa3d8", 1.5),
      sun = new T.DirectionalLight("#fff4e0", 2.8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 3;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    scene.add(hemi, sun, sun.target);
    hemi.layers.enable(1);
    sun.layers.enable(1);

    // Luz ambiente vinda de um pequeno céu: dá brilho e volume aos materiais
    (function () {
      var room = new T.Scene(),
        pm = new T.PMREMGenerator(renderer);
      function glow(color, power, w, h, x, y, z) {
        var m = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }),
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        room.add(m);
      }
      room.background = new T.Color("#a9bfe8");
      glow("#ffffff", 5, 7, 5, 0, 8, 3);
      glow("#fff0d8", 4, 3, 7, -8, 3, 2);
      glow("#cfe0ff", 3, 3, 7, 8, 2, -3);
      glow("#5f8f78", 0.8, 14, 14, 0, -6, 0);
      scene.environment = pm.fromScene(room, 0.03).texture;
      pm.dispose();
    })();
    var skyU = {
      orb: { value: new T.Vector3(0, 0, 1) },
      warm: { value: 0 },
      top: { value: new T.Color() },
      low: { value: new T.Color() },
      night: { value: 0 },
      time: { value: 0 },
    };
    var sky = new T.Mesh(
      new T.SphereGeometry(180, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: skyU,
        vertexShader:
          "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader:
          "varying vec3 d; uniform vec3 top,low; uniform vec3 orb; uniform float night,time,warm;\n" +
          "float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453); }\n" +
          "void main(){ vec3 n = normalize(d); vec3 c = mix(low, top, smoothstep(-.08,.5,n.y));\n" +
          " vec3 g = n*46.; vec3 id = floor(g); float r = h(id); vec3 f = fract(g)-.5;\n" +
          " float star = step(.8,r)*smoothstep(.09+.1*fract(r*91.),.0,length(f))*(.65+.35*sin(time*1.6+r*400.));\n" +
          " float near = dot(n, normalize(orb)); c += vec3(1.,.62,.28)*warm*(.5*pow(max(near,0.),18.) + .35*smoothstep(.9972,.9978,near));\n" +
          " float disc = smoothstep(.99895,.99912,near);\n" +
          " c = mix(c + star*night*smoothstep(-.1,.2,n.y)*(1.-disc) + vec3(.35,.42,.75)*night*pow(max(near,0.),60.)*.6, vec3(1.,.97,.86), disc*night);\n" +
          " gl_FragColor = vec4(c,1.);\n#include <colorspace_fragment>\n}",
      }),
    );
    sky.renderOrder = -1;
    scene.add(sky);

    var stairs = staircase();
    scene.add(stairs.tread, stairs.side, stairs.words, mountains(), clouds());

    var beds = [];
    for (var fi = 0; fi < N - 2; fi++)
      // só onde não cobrem a frase do degrau de trás
      if (steps[fi + 1].label.length < 8 && (!beds.length || fi - beds[beds.length - 1] > 2)) beds.push(fi);
    var flowers = new T.InstancedMesh(
      flowerClump(),
      mat(WHITE, { vertexColors: true, side: T.DoubleSide, roughness: 0.55 }),
      beds.length,
    );
    flowers.castShadow = true;
    flowers.frustumCulled = false;
    scene.add(flowers);

    // Cada conjunto flutua ao lado da escada enquanto a idade está na sua faixa: [grupo, primeira idade, última, ajuste para encostar à direita no celular]
    var props = [
      [kidsProps(), 5, 9, 0.06],
      [preteensProps(), 10, 12, 0.4],
      [teensProps(), 13, 17, 0.45],
      [adultsProps(), 18, 18, 0.14],
    ].map(function (a) {
      var holder = new T.Group();
      holder.add(a[0]);
      scene.add(holder);
      return { holder: holder, inner: a[0], from: a[1] - 5 + FIRST_AGE, to: a[2] - 5 + FIRST_AGE, show: 0, side: a[3] };
    });

    var end = summit(),
      endP = N + 1.6;
    onHelix(endP, R - 0.1, -1.1 * RISE, end.group.position);
    onHelix(N - 11.5, 9.4, 0, (end.group.userData.eye = new T.Vector3())); // a porta olha para quem chega
    end.group.rotation.y =
      Math.atan2(end.group.userData.eye.x - end.group.position.x, end.group.userData.eye.z - end.group.position.z) +
      0.12;
    scene.add(end.group);

    var bird = makeBird();
    bird.root.scale.setScalar(1.05);
    scene.add(bird.root);

    /* ---------- Estado ---------- */
    var still = options.still; // pessoa pediu menos movimento
    var target = null,
      cur = null; // enquadramento desejado e atual
    var time = 0,
      intro = still ? 1 : 0;
    var free = null,
      grow = new Float32Array(N),
      press = new Float32Array(N),
      raised = new Float32Array(N),
      focus = -1;
    var pointer = { x: 0, y: 0, sx: 0, sy: 0 },
      visit = null;
    var width = 0,
      height = 0,
      dpr = 1,
      maxDpr = 1,
      slow = 0,
      frames = 0;
    var v1 = new T.Vector3(),
      v2 = new T.Vector3(),
      v3 = new T.Vector3(),
      look = new T.Vector3(),
      birdPos = new T.Vector3(),
      M = new T.Matrix4(),
      E = new T.Euler(),
      Q = new T.Quaternion(),
      S = new T.Vector3(),
      O = new T.Object3D();
    var ray = new T.Raycaster(),
      ndc = new T.Vector2(),
      cA = new T.Color(),
      cB = new T.Color();
    var KEYS = ["p", "back", "up", "r", "ahead", "lift", "lr", "ox", "oy", "fov", "px", "py", "ps", "sx", "sy"];
    var birdReady = false;
    // Camada da frente: os objetos das turmas (camada 1) desenhados à parte e copiados para um canvas acima do painel
    var front = null,
      frontCam = new T.PerspectiveCamera(24.1, 1 / 1.1, 1, 60),
      frontCtx = null,
      layered = 0;
    frontCam.layers.set(1);
    function setLayer(n) {
      if (n === layered) return;
      layered = n;
      props.forEach(function (o) {
        o.holder.traverse(function (m) {
          m.layers.set(n);
        });
      });
    }
    function drawFront() {
      var w = front.size,
        h = Math.round(w * 1.1),
        px = Math.round(w * dpr),
        py = Math.round(h * dpr),
        el = front.el;
      if (el.width !== px) {
        el.width = px;
        el.height = py;
      }
      frontCam.quaternion.copy(camera.quaternion);
      frontCam.position
        .copy(camera.position)
        .addScaledVector(v1.set(0, 1, 0).applyQuaternion(camera.quaternion), 1.47)
        .addScaledVector(v1.set(1, 0, 0).applyQuaternion(camera.quaternion), 0.14);
      renderer.setViewport(0, 0, w, h);
      renderer.setScissor(0, 0, w, h);
      renderer.setScissorTest(true);
      renderer.shadowMap.autoUpdate = false;
      renderer.render(scene, frontCam);
      renderer.shadowMap.autoUpdate = true;
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      frontCtx = frontCtx || el.getContext("2d");
      frontCtx.clearRect(0, 0, px, py);
      frontCtx.drawImage(canvas, 0, canvas.height - py, px, py, 0, 0, px, py);
    }

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      maxDpr = Math.min(window.devicePixelRatio || 1, width < 800 ? 2 : 1.75);
      if (!frames) dpr = maxDpr;
      dpr = Math.min(dpr, maxDpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
    }

    function updateSky(p) {
      var i = 0;
      while (i < SKY.length - 2 && SKY[i + 1].p < p) i++;
      var a = SKY[i],
        b = SKY[i + 1],
        t = smooth(clamp((p - a.p) / (b.p - a.p), 0, 1));
      skyU.top.value.copy(cA.set(a.top)).lerp(cB.set(b.top), t);
      skyU.low.value.copy(cA.set(a.low)).lerp(cB.set(b.low), t);
      skyU.night.value = lerp(a.n, b.n, t);
      skyU.warm.value = clamp(1 - Math.abs(p - 23.4) / 2.2, 0, 1);
      scene.environmentIntensity = 0.5 - 0.22 * skyU.night.value;
      scene.fog.color.copy(skyU.low.value);
      sun.color.copy(cA.set(a.sun)).lerp(cB.set(b.sun), t);
      sun.intensity = lerp(a.power, b.power, t);
      hemi.intensity = lerp(a.amb, b.amb, t) * 0.74;
    }

    function updateStairs(p, dt) {
      var limit = p + (still ? AHEAD : intro * AHEAD);
      for (var i = 0; i < N; i++) {
        var on = i <= limit ? 1 : 0;
        grow[i] = still ? 1 : damp(grow[i], on, 7, dt);
        press[i] = damp(press[i], 0, 5, dt);
        raised[i] = still ? +(i === focus) : damp(raised[i], i === focus ? 1 : 0, 9, dt);
        var g = grow[i],
          over = g + Math.sin(g * Math.PI) * 0.12; // passa um pouco do ponto e assenta
        E.set(0, -i * TURN, 0);
        Q.setFromEuler(E);
        v1.set(0, i * RISE - (1 - over) * 3 - Math.sin(press[i] * Math.PI) * 0.16 + raised[i] * 0.1, 0);
        S.setScalar(Math.max(0.0001, 0.9 + 0.1 * g));
        if (g < 0.01) S.setScalar(0.0001);
        M.compose(v1, Q, S);
        stairs.tread.setMatrixAt(i, M);
        var bed = beds.indexOf(i);
        if (bed < 0) continue; // as flores crescem junto com o degrau
        v2.set(R - WIDTH / 2 + 0.13, 0, 0.42).applyMatrix4(M);
        S.setScalar(Math.max(0.0001, g * g * (bed % 2 ? 0.5 : 0.62)));
        E.set(
          still ? 0 : Math.sin(time * 1.3 + i) * 0.05,
          Math.PI - i * TURN + ((bed % 3) - 1) * 0.5,
          still ? 0 : Math.sin(time * 1.1 + i * 2) * 0.05,
        );
        Q.setFromEuler(E);
        M.compose(v2, Q, S);
        flowers.setMatrixAt(bed, M);
      }
      stairs.tread.instanceMatrix.needsUpdate = true;
      flowers.instanceMatrix.needsUpdate = true;
    }

    // Traz um ponto para dentro da área livre da tela, na mesma distância da câmera.
    // w/up/down: tamanho do objeto. Devolve a escala que cabe no espaço.
    var F = new T.Vector3(),
      G = new T.Vector3();
    function keepFree(point, w, up, down) {
      if (!free) return 1;
      F.copy(point).applyMatrix4(camera.matrixWorldInverse);
      var unit = height / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(1, -F.z)); // pixels por unidade
      var fw = free.right - free.left,
        bottom = free.bottom,
        fh = bottom - free.top,
        k = clamp(Math.min(fw / (2 * w * unit), (fh - 12) / ((up + down) * unit)), 0.45, 1);
      G.copy(point).project(camera);
      var x = ((G.x + 1) / 2) * width,
        y = ((1 - G.y) / 2) * height,
        m = unit * k;
      var nx = clamp(x, Math.min(free.left + w * m, free.right - w * m), free.right - w * m),
        ny = clamp(y, free.top + up * m + 6, Math.max(free.top + up * m + 6, bottom - down * m - 6));
      if (nx !== x || ny !== y) point.set((nx / width) * 2 - 1, 1 - (ny / height) * 2, G.z).unproject(camera);
      return k;
    }

    var fit = 1,
      vel = new T.Vector3(),
      bank = 0,
      trick = 0,
      startled = 0;
    function updateBird(p, dt) {
      if (visit && time > visit.until) visit = null;
      var perch = visit ? visit.step : focus; // para no degrau tocado ou na idade escolhida
      var bp = perch >= 0 ? perch + 0.45 : Math.min(p + cur.ahead * 0.62 + 1.2, N - 0.7);
      onHelix(bp, perch >= 0 ? R + 0.75 : R + 0.4, perch >= 0 ? 1.12 : 1.5, v1);
      if (!still) {
        v1.y += Math.sin(time * 2.1) * 0.07 + Math.sin(time * 3.7) * 0.03;
        v1.x += Math.sin(time * 1.3) * 0.06;
        v1.z += Math.cos(time * 1.7) * 0.05;
      }
      v2.set(1, 0, 0).applyQuaternion(camera.quaternion);
      v1.addScaledVector(v2, pointer.sx * 0.5);
      v1.y -= pointer.sy * 0.3;
      fit = damp(fit, keepFree(v1, 1.0, 1.05, 1.15), 8, dt);
      bird.root.scale.setScalar(1.05 * fit); // nunca atrás do texto
      if (!birdReady || still) {
        birdPos.copy(v1);
        if (!still) birdPos.addScaledVector(v2, -5).y += 3.5;
        vel.set(0, 0, 0);
        birdReady = true;
      }
      if (!still) {
        // mola: acelera, passa um pouco do ponto e assenta, como um beija-flor de verdade
        for (var n = 0; n < 2; n++) {
          var h = dt / 2;
          v3.copy(v1).sub(birdPos).multiplyScalar(26);
          vel.addScaledVector(v3, h).multiplyScalar(Math.exp(-7.6 * h));
          birdPos.addScaledVector(vel, h);
        }
        v3.copy(birdPos).sub(v1);
        if (v3.length() > 6) birdPos.copy(v1).add(v3.setLength(6)); // nunca fica para trás
      }
      bird.root.position.copy(birdPos);
      // Segue de perfil; de vez em quando vira o rosto para quem está olhando
      var glance = still ? 0.35 : smooth(clamp(Math.sin(time * 0.7) * 3 - 1.7, 0, 1)) * 0.36 + 0.18;
      v2.set(1, 0, -0.12).applyQuaternion(camera.quaternion);
      v3.copy(camera.position).sub(birdPos).normalize();
      v2.lerp(v3, glance);
      v2.y *= 0.4;
      O.position.copy(birdPos);
      O.lookAt(v3.copy(birdPos).add(v2));
      bird.root.quaternion.slerp(O.quaternion, still ? 1 : 1 - Math.exp(-6 * dt));
      v3.copy(vel).applyQuaternion(O.quaternion.copy(bird.root.quaternion).invert()); // velocidade do ponto de vista dele
      bank = damp(bank, clamp(-v3.x * 0.16, -0.7, 0.7), 8, dt);
      trick = Math.max(0, trick - dt / 0.85);
      bird.body.rotation.x = damp(bird.body.rotation.x, clamp(0.05 + v3.z * 0.09, -0.35, 0.75), 8, dt);
      bird.body.rotation.z = bank;
      bird.body.rotation.y = smooth(1 - trick) * (trick > 0 ? Math.PI * 2 : 0);
      bird.tail.rotation.x =
        -0.88 + (still ? 0 : Math.sin(time * 2.1 + 1) * 0.08) - clamp(vel.length() * 0.05, 0, 0.35);
      bird.wings.forEach(function (set, side) {
        var s = side ? -1 : 1;
        set.forEach(function (w, i) {
          var ph = time * 44 - i * 0.42; // cada rastro mostra a asa um instante antes
          w.rotation.set(
            still ? 0.1 : Math.cos(ph) * 0.4,
            s * (still ? 0.25 : 0.18 + Math.cos(ph) * 0.16),
            s * (still ? 0.5 : 0.22 + Math.sin(ph) * 0.88),
          );
          w.visible = !i || !still;
        });
      });
    }

    function draw(dt) {
      if (!target || !width) return;
      if (!cur) cur = Object.assign({}, target);
      KEYS.forEach(function (k) {
        cur[k] = target[k];
      });
      pointer.sx = damp(pointer.sx, pointer.x, 3, dt);
      pointer.sy = damp(pointer.sy, pointer.y, 3, dt);
      if (!still) intro = Math.min(1, intro + dt / 1.9);
      var p = cur.p;
      updateSky(p);
      onHelix(p - cur.back, cur.r, 0, camera.position);
      camera.position.y = p * RISE + cur.up;
      onHelix(p + cur.ahead, cur.lr, 0, look);
      look.y = p * RISE + cur.lift;
      camera.up.set(0, 1, 0);
      camera.lookAt(look);
      if (!still) {
        camera.translateX(pointer.sx * 0.35);
        camera.translateY(-pointer.sy * 0.2);
        camera.lookAt(look);
      }
      camera.fov = cur.fov;
      camera.setViewOffset(width, height, -cur.ox * width, -cur.oy * height, width, height);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      sky.position.copy(camera.position);
      v1.set(cur.sx, cur.sy + 0.03 * clamp((p - 24.4) / 1.4, 0, 1), -1).applyQuaternion(camera.quaternion);
      skyU.orb.value.copy(v1).normalize();
      onHelix(p + 4, R, 0, sun.target.position);
      sun.position.copy(sun.target.position);
      v2.set(1, 0, 0).applyQuaternion(camera.quaternion);
      sun.position.addScaledVector(v2, -7);
      v2.set(0, 0, 1).applyQuaternion(camera.quaternion);
      sun.position.addScaledVector(v2, 9);
      sun.position.y += 12;

      updateStairs(p, dt);
      updateBird(p, dt);
      setLayer(front ? 1 : 0);
      var shown = false;
      props.forEach(function (o, i) {
        var on = focus >= o.from && focus <= o.to ? 1 : 0;
        o.show = still ? on : damp(o.show, on, 6, dt);
        o.holder.visible = o.show > 0.01;
        shown = shown || o.holder.visible;
        o.holder.scale.setScalar(Math.max(0.001, cur.ps * o.show));
        if (front) {
          // cresce no lugar
          v1.set(o.side, (still ? 0 : Math.sin(time * 0.9 + i) * 0.05) - (1 - o.show) * 0.6, -12).applyQuaternion(
            camera.quaternion,
          );
          o.holder.position.copy(camera.position).add(v1);
          o.holder.scale.setScalar(Math.max(0.001, o.show));
          o.holder.quaternion.copy(camera.quaternion);
          if (!still) o.inner.rotation.y = Math.sin(time * 0.5 + i) * 0.12;
          return;
        }
        // Entra de baixo e sai por cima, na direção em que se sobe
        v1.set(
          cur.px,
          cur.py + (still ? 0 : Math.sin(time * 0.9 + i) * 0.08 + (1 - o.show) * (focus > o.to ? 3 : -3)),
          -12,
        ).applyQuaternion(camera.quaternion);
        o.holder.position.copy(camera.position).add(v1);
        var room = on ? keepFree(o.holder.position, 1.9 * cur.ps, 3.2 * cur.ps, 0.8 * cur.ps) : 1;
        o.holder.scale.multiplyScalar(room);
        o.holder.quaternion.copy(camera.quaternion);
        if (!still) o.inner.rotation.y = Math.sin(time * 0.5 + i) * 0.12;
      });
      end.group.visible = p > 21;
      end.hinge.rotation.y = smooth(clamp((p - 29) / 4, 0, 1)) * 1.95;
      end.flag.uTime.value = still ? 1 : time;
      skyU.time.value = time;
      if (front && shown) drawFront();
      renderer.render(scene, camera);
    }

    // Se o aparelho não acompanha, baixa a resolução em vez de travar
    function adapt(ms) {
      frames++;
      if (frames < 40 || ms > 200) return;
      slow = ms > 24 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 24 && dpr > 0.8) {
        slow = 0;
        dpr = Math.max(0.8, dpr * 0.8);
        renderer.setPixelRatio(dpr);
        renderer.setSize(width, height, false);
        if (dpr < 1.05) sun.castShadow = false;
      }
    }
    var ro = new ResizeObserver(resize);
    ro.observe(canvas);
    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      options.onLost();
    });

    function say(i) {
      press[i] = 1;
      visit = { step: i, until: time + 2.6 };
      return { index: i, en: steps[i].en, pt: steps[i].pt };
    }
    var api = {
      wordCount: BEFORE.length,
      firstAge: FIRST_AGE,
      stepCount: N,
      setShot: function (s) {
        target = s;
      },
      setFree: function (f) {
        free = f;
      }, // área da tela sem texto, em pixels
      setFront: function (f) {
        front = f;
      }, // {el, size} no celular; null desenha os objetos na própria cena
      setFocus: function (i) {
        focus = i;
      }, // -1: nenhum degrau em destaque
      setPointer: function (x, y) {
        pointer.x = x;
        pointer.y = y;
      },
      frame: function (ms) {
        var dt = Math.min(ms / 1000, 0.05);
        time += dt;
        draw(dt);
        if (!still) adapt(ms);
      },
      hitBird: function (x, y) {
        v1.copy(birdPos).project(camera);
        var px = ((v1.x + 1) / 2) * width,
          py = ((1 - v1.y) / 2) * height;
        v2.copy(birdPos)
          .addScaledVector(v3.set(0, 1, 0), 0.75)
          .project(camera);
        return Math.hypot(px - x, py - y) < Math.max(30, (Math.abs(v2.y - v1.y) / 2) * height);
      },
      spin: function () {
        if (!still) {
          trick = 1;
          vel.y += 5;
        }
      },
      say: say,
      hit: function (x, y) {
        // qual degrau está debaixo do dedo?
        ndc.set((x / width) * 2 - 1, -(y / height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        stairs.tread.boundingSphere = stairs.side.boundingSphere = null;
        var h = ray.intersectObjects([stairs.tread, stairs.side], false)[0];
        return h ? h.instanceId : -1;
      },
      stats: function () {
        return {
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          frames: frames,
          dpr: dpr,
        };
      },
    };
    resize();
    return api;
  }
  return { create: create };
})();
