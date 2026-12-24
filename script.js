/* STEP English School — script.js
   Menu, seletor de idade e a ligação entre a rolagem e a escada 3D (scene.js).

   Como as partes se ligam:
     measure()  mede a página e calcula as paradas; roda ao abrir e quando algo muda de tamanho
     T          linha do tempo do palco, em alturas de tela roladas
     M          medidas atuais, em pixels (M.h = altura do palco, M.stops = paradas, M.free = trechos de leitura)
     frame()    único laço de animação: suaviza a rolagem, chama paint() e desenha a cena
     paint(y)   posiciona textos, painéis, bordas, cabeçalho e câmera para uma posição da rolagem
     glide()    leva a página até uma parada; toque, roda e teclado decidem qual

   Variáveis CSS escritas aqui e lidas em style.css:
     --open (cabeçalho), --grow e --fall (bordas das seções), --corner (foto), --in (passos), --mx e --mw (menu) */
(function () {
  "use strict";
  var $ = function (s, el) {
    return (el || document).querySelector(s);
  };
  var $$ = function (s, el) {
    return Array.prototype.slice.call((el || document).querySelectorAll(s));
  };
  var root = document.documentElement;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var portrait = window.matchMedia("(max-aspect-ratio: 1/1)");
  var clamp = function (v, a, b) {
    return Math.min(b, Math.max(a, v));
  };
  var mix = function (a, b, t) {
    return a + (b - a) * t;
  };
  var ease = function (t) {
    return t * t * (3 - 2 * t);
  };

  /* ---------- Menu ---------- */
  var header = $(".site-header"),
    toggle = $(".nav-toggle"),
    nav = $("#menu"),
    links = $$("#menu li a"),
    marker = $(".nav-marker");
  var behind = [$("main"), $(".wa-float"), $(".skip-link")];
  function setMenu(open) {
    if (open === (toggle.getAttribute("aria-expanded") === "true")) return;
    toggle.setAttribute("aria-expanded", String(open));
    $(".nav-label", toggle).textContent = open ? "Fechar" : "Menu";
    header.classList.toggle("menu-open", open);
    root.style.overflow = open ? "hidden" : "";
    behind.forEach(function (el) {
      el.inert = open;
    }); // com o menu aberto, o teclado fica nele
  }
  toggle.addEventListener("click", function () {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });
  $(".scrim").addEventListener("click", function () {
    setMenu(false);
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      toggle.focus();
    }
  });
  // Marca a seção atual e escurece o cabeçalho quando o que está atrás é noite
  var current = null;
  function setCurrent(hash, night) {
    header.classList.toggle("is-night", night);
    hint.classList.toggle("is-night", night);
    if (hash === current) return;
    current = hash;
    links.forEach(function (a) {
      if (a.getAttribute("href") === hash) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    placeMarker();
  }
  function placeMarker() {
    var a = $("#menu li a[aria-current]");
    if (a) marker.style.setProperty("--mx", a.parentNode.offsetLeft + "px");
    marker.style.setProperty("--mw", a ? a.offsetWidth / 100 : 0);
  }
  portrait.addEventListener("change", function () {
    setMenu(false);
    measure();
  });
  window.matchMedia("(max-width: 62rem)").addEventListener("change", function () {
    setMenu(false);
  });

  /* ---------- Linha do tempo ----------
     Tudo o que acontece no palco, medido em alturas de tela roladas. */
  var T = {
    heroOut: [0.03, 0.42],
    sheetIn: [0.28, 0.72],
    swap1: [1.02, 1.34],
    swap2: [1.68, 2.0],
    ages: [2.1, 3.7],
    sheetOut: [3.85, 4.2],
    end: 4.2,
  };

  /* ---------- Idade: o controle e a rolagem são a mesma coisa ---------- */
  var slider = $("#idade"),
    number = $(".age-number"),
    age = 0;
  var BANDS = { kids: "turma Kids", preteens: "turma Pre-teens", teens: "turma Teens", adultos: "turma Adultos" };
  var ORDER = ["kids", "preteens", "teens", "adultos"];
  function bandOf(a) {
    return a < 10 ? "kids" : a < 13 ? "preteens" : a < 18 ? "teens" : "adultos";
  }
  function showAge(a) {
    if (a === age) return;
    var up = a > age;
    age = a;
    var band = bandOf(a),
      text = a === 18 ? "18 anos ou mais" : a + " anos";
    slider.value = a;
    slider.setAttribute("aria-valuetext", text + ", " + BANDS[band]);
    number.textContent = a === 18 ? "18+" : a;
    if (!still.matches && number.animate)
      number.animate(
        [
          { transform: "translateY(" + (up ? "" : "-") + "28%)", opacity: 0.2 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 220, easing: "cubic-bezier(.2,.9,.3,1)" },
      );
    $$(".classes article").forEach(function (el) {
      var on = el.dataset.band === band;
      el.classList.toggle("on", on);
      el.classList.toggle("before", ORDER.indexOf(el.dataset.band) < ORDER.indexOf(band));
      if (!on) return;
      var link = $("[data-wa]", el);
      link.href =
        "https://wa.me/5527998390587?text=" +
        encodeURIComponent("Olá! Quero saber mais sobre a turma " + link.dataset.wa + ". O aluno tem " + text + ".");
    });
    $$(".age-bands button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(bandOf(+b.dataset.age) === band));
    });
  }
  function goToAge(a) {
    showAge(a);
    jump(mix(T.ages[0], T.ages[1], (a - 5) / 13));
  }
  slider.addEventListener("input", function () {
    goToAge(+slider.value);
  });
  $$(".age-bands button").forEach(function (b) {
    b.addEventListener("click", function () {
      goToAge(+b.dataset.age);
    });
  });

  /* ---------- Enquadramentos da câmera ----------
     p: degrau · back/up/r: posição da câmera · ahead/lift/lr: para onde olha
     ox: desloca a imagem para o lado (fração da tela) · px/py/ps: objetos de cada turma
     sx/sy: sol e lua. Em pé, o deslocamento vertical é calculado pelo espaço que o painel deixa livre. */
  function shots(base, list) {
    Object.keys(list).forEach(function (k) {
      list[k] = Object.assign({}, base, list[k]);
    });
    return list;
  }
  var WIDE = shots(
    {
      back: 6.3,
      up: 3,
      r: 9.6,
      ahead: 5,
      lift: 1.6,
      lr: 7,
      ox: 0.24,
      oy: 0,
      fov: 36,
      px: 1.6,
      py: -1.75,
      ps: 0.72,
      sx: -0.1,
      sy: 0.16,
    },
    {
      hero: { p: 0, back: 7, up: 2.6, lift: 1.7, lr: 7.2, ox: 0.29, oy: 0.03 },
      climb1: { p: 4 },
      climb2: { p: 8.5, up: 1.9, r: 10, lift: 1.9 },
      age0: { p: 13, back: 5.5, up: 3.2, r: 9.4, lift: 1.5, lr: 6.6, ox: 0.25, fov: 38 },
      age1: { p: 26, back: 5.5, up: 3.2, r: 9.4, lift: 1.5, lr: 6.6, ox: 0.25, fov: 38 },
      leave: { p: 28.6, back: 7, up: 2.4, r: 10, lift: 2.6, lr: 6.8, ox: 0.06, fov: 42 },
      top0: { p: 31, back: 6, r: 9.4, ahead: 6, lift: 3.4, lr: 7.2, ox: 0.04, fov: 42 },
      top1: { p: 33.5, back: 6, up: 3.4, r: 9.4, ahead: 6.5, lift: 5.4, lr: 7.4, ox: 0.22, oy: 0.03, fov: 42 },
    },
  );
  var TALL = shots(
    {
      back: 7.5,
      up: 3.2,
      r: 9.3,
      ahead: 4,
      lift: 1.4,
      lr: 7.3,
      ox: 0.02,
      oy: 0,
      fov: 50,
      px: 1.7,
      py: -2.05,
      ps: 0.5,
      sx: 0.0,
      sy: 0.125,
    },
    {
      hero: { p: 0, back: 8.6, up: 3.7, r: 9.4, lift: 1.4, lr: 7.3, ox: 0.06, fov: 62 },
      climb1: { p: 4, ox: 0.1, fov: 66 },
      climb2: { p: 8.5, up: 2.6, lift: 1.5, ox: 0.1, fov: 66 },
      age0: { p: 13, back: 6.5, up: 3.6, r: 9, lift: 1.7, lr: 7, ox: 0.05, fov: 62 },
      age1: { p: 26, back: 6.5, up: 3.6, r: 9, lift: 1.7, lr: 7, ox: 0.05, fov: 62 },
      leave: { p: 28.6, back: 8, up: 2.6, r: 9.4, lift: 2.6, lr: 7.2, fov: 58 },
      top0: { p: 31, back: 7, r: 8.8, ahead: 5, lift: 3.4, lr: 7.4, fov: 58 },
      top1: { p: 33.5, back: 6.5, up: 3.8, r: 8.8, ahead: 6.5, lift: 6, lr: 7.4, ox: -0.07, fov: 66 },
    },
  );

  var journey = $(".journey"),
    stage = $(".stage", journey),
    heroText = $(".hero-text"),
    heroItems = $$(".hero-text > *"),
    listen = $(".listen");
  var sheet = $(".journey .sheet"),
    slides = $$(".journey .slide"),
    summit = $("#contato"),
    endSheet = $(".summit .sheet"),
    endInner = $$(".summit .sheet-body > *"),
    wa = $(".wa-float");
  var grows = $$(".night, .teacher, .start"),
    photo = $(".teacher picture img"),
    world = $(".world"),
    stairs = $$(".stair li"),
    scene = null,
    onScreen = true;
  var hint = $(".hint"),
    hintText = $("span", hint),
    idle = 0;
  var front = $(".props");
  var M = {},
    view = window.innerHeight,
    sy = window.scrollY,
    raf = 0,
    last = 0;

  function measure() {
    var y = window.scrollY,
      top = function (el) {
        return el.getBoundingClientRect().top + y;
      };
    M.h = $(".hero").offsetHeight;
    M.canvas = $(".world").offsetHeight;
    M.w = stage.offsetWidth;
    M.head = $(".site-header").offsetHeight;
    journey.style.height = Math.round(T.end * M.h + stage.offsetHeight) + "px";
    M.slides = slides.map(function (el) {
      return el.offsetHeight;
    });
    M.max = Math.max.apply(null, M.slides);
    sheet.style.height = M.max + "px";
    var e = parseFloat(getComputedStyle(root).fontSize);
    M.notch = M.h < e * 30 && !portrait.matches ? e * 0.45 : clamp(M.w * 0.02, e, e * 1.5); // menor no celular deitado
    // Espaço livre à direita do título "Quantos anos tem o aluno?", até o controle de idade
    var words = document.createRange();
    words.selectNodeContents($("h2", slides[2]));
    M.prop = Math.round(clamp((M.w - words.getBoundingClientRect().right) * 0.84, 84, 200));
    M.propY = $(".age-control").offsetTop + 2;
    M.propH = Math.round(M.prop * 1.1);
    M.propY -= Math.round(M.prop * 0.15);
    front.style.width = M.prop + "px";
    front.style.height = M.propH + "px";
    M.sheetW = sheet.offsetWidth;
    M.gutter = portrait.matches ? 0 : heroText.offsetLeft;
    M.pad = parseFloat(getComputedStyle(header).paddingLeft);
    M.heroEnd = heroText.offsetTop + heroText.offsetHeight;
    M.summit = top(summit);
    M.last = root.scrollHeight - Math.min(M.h, window.innerHeight);
    M.endH = endSheet.offsetHeight;
    M.grows = grows.map(top);
    M.photo = top(photo);
    M.photoH = photo.offsetHeight;
    placeMarker();
    measureStops();
    wake();
  }
  function jump(t, how) {
    release();
    goal = null;
    window.scrollTo({ top: Math.round(t * M.h) + 1, behavior: how || "instant" });
  }

  // Trecho da linha do tempo, de 0 a 1. Com "menos movimento", troca de uma vez.
  function seg(t, range) {
    var v = clamp((t - range[0]) / (range[1] - range[0]), 0, 1);
    return still.matches ? +(v > 0.5) : v;
  }

  // O painel sobe em quatro colunas, como degraus; ao assentar, o canto se abre em escada (open)
  function buildSheet(el, h, enter, w, anchor, open) {
    var n = M.notch * open,
      under = portrait.matches ? 180 : 0,
      off = [0, 1, 2, 3].map(function (i) {
        return (1 - ease(clamp(enter * 1.75 - i * 0.25, 0, 1))) * h;
      });
    var xs = [0, w - 3 * n, w - 2 * n, w - n, w],
      pts = [];
    for (var i = 0; i < 4; i++) {
      var y = Math.min(h, i * n + off[i]);
      pts.push(xs[i] + "px " + y + "px", xs[i + 1] + "px " + y + "px");
    }
    pts.push(w + "px " + (h + under) + "px", "0 " + (h + under) + "px");
    el.style.clipPath = "polygon(" + pts.join(",") + ")";
    el.style.transform = "translate3d(" + M.gutter + "px," + anchor + "px,0)";
    el.style.visibility = enter > 0 ? "visible" : "hidden";
    return off[0]; // quanto o texto ainda está abaixo do lugar
  }
  // Quanto o canto está aberto: abre no fim da entrada e se recolhe no meio de cada troca de texto
  function corner(enter) {
    return ease(clamp((enter - 0.6) / 0.4, 0, 1)) * 1.35;
  }
  function dip(v) {
    return Math.pow(Math.sin(Math.PI * v), 2);
  }
  // Borda de seção: v é a posição na tela (1 embaixo, 0 em cima). Reta nas pontas, em degraus no caminho
  function edge(v) {
    return still.matches ? 1 : ease(clamp((1 - v) / 0.3, 0, 1)) * ease(clamp((v - 0.06) / 0.34, 0, 1));
  }
  // O texto sobe junto com a escada: um conteúdo empurra o outro para fora do painel
  function lift(el, y, h) {
    el.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
    el.style.opacity = 1 - 0.85 * ease(clamp(Math.abs(y) / h, 0, 1));
  }

  function paint(y) {
    var t = y / M.h,
      tall = portrait.matches;
    // Início: cada linha sai um pouco depois da outra
    var out = seg(t, T.heroOut);
    heroItems.forEach(function (el, i) {
      var v = ease(clamp(out * 1.5 - i * 0.2, 0, 1));
      el.style.opacity = 1 - v;
      el.style.transform = "translate3d(0," + (-v * 56).toFixed(2) + "px,0)";
    });
    heroText.style.visibility = out < 1 ? "" : "hidden";
    listen.style.opacity = 1 - clamp(out * 3, 0, 1);
    listen.style.visibility = out < 0.34 ? "" : "hidden";

    // Painel: uma altura só, que vai de um conteúdo ao outro
    var a = seg(t, T.swap1),
      b = seg(t, T.swap2),
      enter = seg(t, T.sheetIn) * (1 - seg(t, T.sheetOut));
    var h = mix(mix(M.slides[0], M.slides[1], ease(a)), M.slides[2], ease(b));
    var rise = buildSheet(
      sheet,
      h,
      enter,
      M.sheetW,
      tall ? view - h : M.head + (M.h - M.head - h) / 2,
      corner(enter) * (1 - dip(a)) * (1 - dip(b)),
    );
    var ea = ease(a),
      eb = ease(b),
      h0 = M.slides[0],
      h1 = M.slides[1];
    lift(slides[0], rise - ea * h0, h0);
    lift(slides[1], rise + (1 - ea) * h0 - eb * h1, h0);
    lift(slides[2], rise + (1 - eb) * h1 + (1 - ea) * h0, h1);
    var agesOn = b > 0.75 && t < T.sheetOut[1];
    slides[2].classList.toggle("live", agesOn);
    sheet.dataset.band = b > 0.5 ? bandOf(age) : "";

    // Último painel
    var s = still.matches ? +(y > M.summit + M.h * 0.2) : clamp((y - M.summit + M.h * 0.02) / (M.h * 0.5), 0, 1);
    var endTop = tall ? view - M.endH : M.head + (M.h - M.head - M.endH) / 2;
    var endRise = buildSheet(endSheet, M.endH, s, M.sheetW, endTop, corner(s));
    endInner.forEach(function (el) {
      el.style.transform = endRise ? "translate3d(0," + endRise.toFixed(2) + "px,0)" : "";
    });

    // Escadas entre as seções
    grows.forEach(function (el, i) {
      el.style.setProperty("--grow", edge((M.grows[i] - y) / view).toFixed(4));
    });
    grows[2].style.setProperty("--fall", edge((M.summit - y) / view).toFixed(4));
    photo.style.setProperty(
      "--corner",
      still.matches
        ? 1
        : (
            ease(clamp((y + view * 0.85 - M.photo) / (view * 0.4), 0, 1)) *
            ease(clamp((M.photo + M.photoH - y - M.head) / (view * 0.35), 0, 1))
          ).toFixed(4),
    );
    stairs.forEach(function (el, i) {
      el.style.setProperty(
        "--in",
        still.matches || tall
          ? 1
          : ease(clamp(((y - M.grows[2] + M.h * 0.62) / (M.h * 0.56)) * 1.6 - i * 0.3, 0, 1)).toFixed(4),
      );
    });

    var line = y + M.head + 1,
      mid = y + M.h * 0.4,
      night =
        (t > T.ages[0] + 1 && age === 18 && t < T.end + 1) || (line >= M.grows[0] + M.h * 0.1 && line < M.grows[1]);
    setCurrent(
      t < 0.45
        ? ""
        : t < T.swap2[1] - 0.1
          ? "#diferenciais"
          : t < T.end + 0.5
            ? "#turmas"
            : mid < M.grows[1]
              ? "#horarios"
              : mid < M.grows[2]
                ? "#professora"
                : y > M.summit - M.h * 0.5
                  ? "#contato"
                  : "",
      night,
    );

    // Cabeçalho: degraus abertos só no topo da página
    header.style.setProperty("--open", still.matches ? +(y < 24) : (1 - ease(clamp(y / (M.h * 0.2), 0, 1))).toFixed(4));

    // Área livre, em pixels, que nenhum texto cobre. A câmera e o beija-flor usam só este espaço.
    var inJourney = y < M.h * (T.end + 0.5),
      e = ease(inJourney ? enter : s),
      panelH = inJourney ? h : M.endH,
      gone = ease(clamp(out * 2 - 1, 0, 1)),
      free = { left: 0, top: M.head, right: M.w, bottom: view };
    if (tall) {
      free.top = mix(M.heroEnd, M.head, gone);
      free.bottom = view - panelH * e;
    } else free.left = Math.max((M.gutter + heroText.offsetWidth) * (1 - gone), (M.gutter + M.sheetW) * e);

    if (!scene) return;
    var lifted = tall && inJourney && b > 0.4 && enter > 0.72;
    front.style.visibility = lifted ? "visible" : "hidden";
    scene.setFront(tall ? { el: front, size: M.prop } : null);
    if (lifted) {
      front.style.opacity = ease((enter - 0.72) / 0.28);
      front.style.transform =
        "translate3d(" + (M.w - M.prop) + "px," + (view - h + M.propY - M.propH).toFixed(1) + "px,0)";
    }
    var shot = shotAt(y);
    if (tall) {
      // o canvas é mais alto que a tela visível quando a barra de endereço aparece: a conta usa a altura dele
      shot.oy += (free.top + free.bottom) / 2 / M.canvas - 0.5;
      shot.fov =
        (2 *
          Math.atan(
            Math.tan((shot.fov * Math.PI) / 360) *
              clamp(0.43 / Math.max(0.15, (free.bottom - free.top) / M.canvas), 1, 1.5),
          ) *
          180) /
        Math.PI;
    }
    scene.setFree(free);
    scene.setShot(shot);
    scene.setFocus(t > T.swap2[1] - 0.2 && t < T.sheetOut[0] + 0.25 ? scene.firstAge + age - 5 : -1);
  }
  function shotAt(y) {
    var set = portrait.matches ? TALL : WIDE,
      H = M.h,
      i = 0;
    var keys = [
      [0, "hero"],
      [0.85 * H, "climb1"],
      [1.5 * H, "climb2"],
      [T.ages[0] * H, "age0"],
      [T.ages[1] * H, "age1"],
      [(T.end + 0.6) * H, "leave"],
      [M.summit - H * 0.6, "top0"],
      [M.summit + H * 0.5, "top1"],
    ];
    while (i < keys.length - 2 && keys[i + 1][0] <= y) i++;
    var a = keys[i],
      b = keys[i + 1],
      t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1),
      from = set[a[1]],
      to = set[b[1]],
      out = {};
    if (still.matches)
      t = a[1] === "age0" ? Math.round(t * 13) / 13 : Math.round(t); // corta de um quadro para outro, sem viagem
    else if (a[1] !== "age0") t = mix(t, ease(t), 0.5);
    Object.keys(from).forEach(function (k) {
      out[k] = mix(from[k], to[k], t);
    });
    return out;
  }

  /* ---------- Um único laço move o texto e a câmera juntos ---------- */
  function frame(now) {
    raf = 0;
    var ms = last ? now - last : 16,
      y = clamp(window.scrollY, 0, Math.max(0, M.last));
    last = now;
    if (Math.abs(y - sy) > M.h * 5) sy = y + (y > sy ? -1 : 1) * M.h * 0.6; // salto longo: não atravessa a página inteira
    sy = still.matches ? y : mix(sy, y, 1 - Math.exp((-12 * Math.min(ms, 50)) / 1000));
    view = still.matches
      ? window.innerHeight
      : mix(view, window.innerHeight, 1 - Math.exp((-14 * Math.min(ms, 50)) / 1000)); // acompanha a barra de endereço
    var settled = Math.abs(y - sy) < 0.3 && Math.abs(view - window.innerHeight) < 0.5;
    if (settled) {
      sy = y;
      view = window.innerHeight;
    }
    showAge(5 + Math.round(clamp((y / M.h - T.ages[0]) / (T.ages[1] - T.ages[0]), 0, 1) * 13));
    paint(sy);
    if (scene && onScreen) scene.frame(ms);
    if (!settled || (scene && onScreen && !still.matches && !document.hidden)) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function wake() {
    if (!raf && M.h) raf = requestAnimationFrame(frame);
  }
  window.addEventListener(
    "scroll",
    function () {
      var y = window.scrollY,
        away = y < M.h * (T.end + 0.4) || y > M.summit - M.h * 0.6;
      wa.classList.toggle("away", away); // some onde já existe um botão de WhatsApp na tela
      waitHint();
      onScreen = y < M.h * (T.end + 1.3) || y > M.summit - M.h * 1.3; // coberta, a escada não é desenhada
      world.classList.toggle("covered", !onScreen);
      wake();
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", wake);
  var watcher = new ResizeObserver(measure);
  [document.body, endSheet].concat(slides).forEach(function (el) {
    watcher.observe(el);
  });
  window.addEventListener("resize", measure);
  measure();
  wa.classList.toggle("away", window.scrollY < M.h * T.end);

  // Parou numa parte e ainda há caminho? Uma aba sobe da borda de baixo para avisar
  function waitHint(ms) {
    hint.classList.remove("on");
    clearTimeout(idle);
    idle = setTimeout(showHint, ms || 1100);
  }
  function showHint() {
    var y = window.scrollY,
      at = function (v) {
        return Math.abs(v - y) < 8;
      },
      more = y < M.stops[5] + 8 || M.stops.slice(6, -1).some(at);
    if (
      M.free.some(function (f) {
        return y < f[1] - 8 && y > f[0] - 8;
      })
    )
      more = false; // no meio da leitura, o próprio texto já continua
    if (gliding || touch || header.classList.contains("menu-open")) return waitHint();
    hintText.textContent = y < M.h * 0.3 ? "Role para subir" : "Continue rolando";
    hint.classList.toggle("on", more);
  }

  /* ---------- Rolagem com paradas ----------
     Um gesto (toque, roda ou tecla) leva no máximo até a próxima parada, por mais forte que seja, e a página ajuda
     a chegar exatamente nela, subindo ou descendo. Quem já está quase lá é tratado como quem chegou: o gesto
     seguinte sempre avança. Dentro de uma seção mais alta que a tela a leitura é livre até perto das pontas.
     Com "menos movimento", a rolagem é a comum. */
  var gliding = 0,
    goal = null,
    speed = 0,
    since = 0;
  function measureStops() {
    M.bottom = root.scrollHeight - window.innerHeight;
    M.stops = [0, 0.85, 1.5]
      .concat(
        [0, 5, 8, 13].map(function (i) {
          return mix(T.ages[0], T.ages[1], i / 13);
        }),
      )
      .map(function (t) {
        return Math.round(t * M.h);
      }); // 5, 10, 13 e 18 anos: uma parada por turma
    M.free = [];
    M.grows.forEach(function (top, i) {
      var end = Math.round((M.grows[i + 1] || M.summit) - window.innerHeight);
      top = Math.round(top);
      M.stops.push(top);
      if (end - top > parseFloat(getComputedStyle(grows[i]).paddingBottom) - 56) {
        M.stops.push(end);
        M.free.push([top, end]);
      } // passa da tela mais do que a margem de baixo: há texto para ler
    });
    M.stops.push(M.bottom);
  }
  function release() {
    cancelAnimationFrame(gliding);
    gliding = 0;
    speed = 0;
  }
  // De onde o gesto parte: o destino, se a página já está chegando nele; a parada, se está encostada nela
  function origin(y, to) {
    if (to !== null && Math.abs(to - y) < M.h * 0.35) return to;
    var near = M.stops.reduce(function (a, b) {
      return Math.abs(b - y) < Math.abs(a - y) ? b : a;
    });
    return Math.abs(near - y) < M.h * 0.08 ? near : y;
  }
  function limits(y) {
    // as paradas antes e depois deste ponto
    var lo = 0,
      hi = M.bottom;
    M.stops.forEach(function (s) {
      if (s > y + 4) hi = Math.min(hi, s);
      // subindo, uma seção que quase cabe na tela aparece pelo começo, como na descida
      if (
        s < y - 4 &&
        !M.free.some(function (f) {
          return f[1] === s && f[1] - f[0] < M.h * 0.5;
        })
      )
        lo = Math.max(lo, s);
    });
    return { lo: lo, hi: hi };
  }
  function reading(y, dir) {
    return M.free.some(function (f) {
      return y >= f[0] - 4 && y <= f[1] + 4 && (dir > 0 ? y < f[1] - 4 : y > f[0] + 4);
    });
  }
  // Na leitura, quem ia parar perto da ponta da seção é levado até ela
  function assist(y, dir, lim, reach) {
    y = clamp(y, lim.lo, lim.hi);
    return dir > 0 ? (lim.hi - y < M.h * reach ? lim.hi : y) : y - lim.lo < M.h * reach ? lim.lo : y;
  }
  // Mola sem repique: parte da velocidade do gesto e desacelera até o destino. Viagens longas levam mais tempo, no mesmo ritmo das curtas
  function glide(to, v, rate) {
    release();
    to = clamp(Math.round(to), 0, M.bottom);
    goal = to;
    since = performance.now();
    if (still.matches) {
      window.scrollTo({ top: to, behavior: "instant" });
      return;
    }
    var d = window.scrollY - to,
      t0 = performance.now(),
      v0 = clamp(v || 0, -2.2 * M.h, 2.2 * M.h);
    if (Math.abs(d) < 1) {
      goal = null;
      return;
    }
    if (v0 * d > 0) v0 = 0; // o gesto ia para o outro lado
    var w = Math.max(rate || Math.min(5.4, (5 * M.h) / Math.abs(d)), Math.abs(v0 / d)),
      k = v0 + w * d;
    (function step(now) {
      var t = Math.max(0, now - t0) / 1000,
        e = Math.exp(-w * t),
        x = (d + k * t) * e;
      speed = (k - w * (d + k * t)) * e;
      if (t > 0 && Math.abs(x) < 1.5 && Math.abs(speed) < 40) {
        release();
        goal = null;
        window.scrollTo({ top: to, behavior: "instant" });
        return;
      }
      if (wheel.next && Math.abs(x) < M.h * 0.35) {
        var on = limits(to),
          way = wheel.next;
        wheel.next = 0;
        glide(way > 0 ? on.hi : on.lo, speed);
        return;
      } // gesto feito durante a viagem
      window.scrollTo({ top: to + x, behavior: "instant" });
      gliding = requestAnimationFrame(step);
    })(t0);
  }
  // Deixa a rolagem comum para zoom, menu aberto e caixas que rolam por dentro
  function ours(target, dir) {
    if (
      still.matches ||
      header.classList.contains("menu-open") ||
      (window.visualViewport && visualViewport.scale > 1.05)
    )
      return false;
    if (
      endSheet.contains(target) &&
      endSheet.scrollHeight > endSheet.clientHeight + 2 &&
      (dir > 0 ? endSheet.scrollTop + endSheet.clientHeight < endSheet.scrollHeight - 2 : endSheet.scrollTop > 2)
    )
      return false;
    return true;
  }

  // Toque: a página acompanha o dedo, com resistência ao encostar na parada
  var touch = null;
  window.addEventListener(
    "touchstart",
    function (e) {
      var p = e.touches[0];
      if (e.touches.length > 1 || still.matches) {
        touch = null;
        return;
      }
      touch = {
        x: p.clientX,
        y: p.clientY,
        from: window.scrollY,
        goal: goal,
        mode: "",
        log: [],
        again: performance.now() - since > 220,
      };
      touch.start = origin(touch.from, goal);
      release();
      goal = null;
      wheel.next = 0;
      hint.classList.remove("on");
    },
    { passive: true },
  );
  window.addEventListener(
    "touchmove",
    function (e) {
      if (!touch || touch.mode === "native") return;
      var p = e.touches[0],
        dx = p.clientX - touch.x,
        dy = touch.y - p.clientY;
      if (!touch.mode) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        var pull = dy < 0 && touch.from <= 1; // puxar para atualizar
        if (e.touches.length > 1 || Math.abs(dx) > Math.abs(dy) || pull || !e.cancelable || !ours(e.target, dy)) {
          touch.mode = "native";
          return;
        }
        touch.mode = "ours";
        if (touch.goal !== null && touch.again && (touch.goal - touch.from) * dy > 0) touch.start = touch.goal; // outro gesto durante a viagem: continua a partir do destino
        touch.lim = limits(touch.start);
        touch.y = p.clientY;
        dy = 0;
      }
      e.preventDefault();
      var y = touch.from + dy,
        lo = touch.lim.lo,
        hi = touch.lim.hi,
        give = function (over) {
          return 34 * (1 - Math.exp(-over / 160));
        };
      if (y > hi) y = hi + (hi < M.bottom ? give(y - hi) : 0);
      else if (y < lo) y = lo - (lo > 0 ? give(lo - y) : 0);
      window.scrollTo({ top: y, behavior: "instant" });
      touch.log.push([e.timeStamp, p.clientY]);
      while (touch.log.length > 2 && e.timeStamp - touch.log[0][0] > 90) touch.log.shift();
    },
    { passive: false },
  );
  function letGo(e) {
    var g = touch;
    if (!g || e.touches.length) return;
    touch = null;
    if (g.mode === "native") return;
    if (!g.mode) {
      if (g.goal !== null) glide(g.goal);
      else waitHint();
      return;
    } // só encostou: segue para onde ia
    var a = g.log[0],
      b = g.log[g.log.length - 1],
      y = window.scrollY,
      moved = y - g.start,
      lo = g.lim.lo,
      hi = g.lim.hi;
    var v = a && b[0] > a[0] && e.timeStamp - b[0] < 60 ? ((a[1] - b[1]) / (b[0] - a[0])) * 1000 : 0,
      dir = y < g.from ? -1 : 1; // px por segundo
    if (y >= hi || y <= lo) {
      glide(y >= hi ? hi : lo, 0, 12);
      return;
    }
    if (reading(g.start, dir)) {
      if (v * dir < 0) dir = -dir;
      var land = assist(y + (Math.abs(v) > 60 ? v * 0.45 : 0), dir, g.lim, Math.abs(v) > 60 ? 0.3 : 0.15);
      if (Math.abs(land - y) > 2) glide(land, v, land === hi || land === lo ? 4 : 2.2);
      return;
    }
    var go =
      v * dir > 320 && Math.abs(y - g.from) > 24
        ? true
        : v * dir < -200
          ? false
          : Math.abs(moved) > Math.min((dir > 0 ? hi - g.start : g.start - lo) * 0.25, M.h * 0.14);
    var back =
      M.stops.indexOf(g.start) >= 0 || reading(g.start, -dir) ? g.start : g.goal !== null ? g.goal : dir > 0 ? lo : hi;
    glide(go ? (dir > 0 ? hi : lo) : back, v);
  }
  window.addEventListener("touchend", letGo, { passive: true });
  window.addEventListener("touchcancel", letGo, { passive: true });

  // Roda e trackpad: o embalo que sobra depois de chegar não conta como um gesto novo
  var wheel = {
    at: 0,
    last: 0,
    peak: 0,
    low: Infinity,
    speed: 0,
    sum: 0,
    done: false,
    lim: null,
    aim: 0,
    next: 0,
    start: 0,
  };
  function fresh(now, d, notched) {
    var w = wheel,
      gap = now - w.at,
      again = gap > (notched ? 300 : 200) || d * w.last < 0;
    w.at = now;
    w.last = d;
    if (again) {
      w.speed = w.peak = 0;
      w.low = Infinity;
      w.speed = Math.abs(d);
      return true;
    }
    // Velocidade média, em px por quadro: não se engana quando o navegador junta vários eventos em um só
    w.speed += ((Math.abs(d) / Math.max(gap, 4)) * 16 - w.speed) * (1 - Math.exp(-Math.max(gap, 4) / 70));
    w.peak = Math.max(w.peak, w.speed);
    if (w.speed < w.peak * 0.55) w.low = Math.min(w.low, w.speed);
    if (notched || w.speed < w.low * 2 + 10) return false; // a roda comum gira em saltos irregulares: só a pausa conta
    w.peak = w.speed;
    w.low = Infinity;
    return true; // no meio do embalo, um impulso bem mais forte é um gesto novo
  }
  window.addEventListener(
    "wheel",
    function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY || !ours(e.target, e.deltaY)) return;
      e.preventDefault();
      if (touch) return;
      var now = e.timeStamp,
        d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight : 1),
        w = wheel,
        y = window.scrollY;
      if (fresh(now, d, e.deltaMode === 1 || (e.wheelDeltaY && e.wheelDeltaY % 120 === 0))) {
        // Outro gesto no começo da viagem fica guardado e continua dela; perto do fim, já vale como novo
        var far = gliding && goal !== null && !w.free && (goal - y) * d > 0 && Math.abs(goal - y) > M.h * 0.35;
        w.sum = 0;
        w.done = far;
        if (far) {
          if (now - w.start > 260) w.next = d > 0 ? 1 : -1;
          return;
        }
        var o = origin(y, goal);
        w.next = 0;
        w.start = now;
        w.free = reading(o, d);
        w.lim = limits(o);
        w.aim = o;
      }
      if (w.done) return;
      if (w.free) {
        w.aim = assist(w.aim + d, d, w.lim, 0.25);
        glide(w.aim, speed, 11);
        if (w.aim === w.lim.hi || w.aim === w.lim.lo) {
          w.done = true;
          w.free = false;
        }
      } else {
        w.sum += d;
        if (Math.abs(w.sum) < 24) return;
        w.done = true;
        w.start = now;
        glide(w.sum > 0 ? w.lim.hi : w.lim.lo, speed);
      }
    },
    { passive: false },
  );

  window.addEventListener("keydown", function (e) {
    var dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": e.shiftKey ? -1 : 1 }[e.key];
    if (!dir) {
      if (e.key === "Tab" || e.key === "Home" || e.key === "End") {
        release();
        goal = null;
      }
      return;
    }
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest("input, iframe") ||
      (e.key === " " && e.target.closest("button, a")) ||
      !ours(e.target, dir)
    )
      return;
    e.preventDefault();
    var y = window.scrollY,
      o = origin(y, goal),
      lim = limits(o),
      free = reading(o, dir);
    if (!free) {
      if (!e.repeat || !gliding) glide(dir > 0 ? lim.hi : lim.lo, speed);
      return;
    }
    glide(assist(o + dir * (e.key.indexOf("Arrow") ? M.h * 0.8 : 110), dir, lim, 0.15), speed, 9);
  });

  waitHint(2600);

  // Links para dentro do palco levam ao momento certo da linha do tempo
  var SPOTS = { "#inicio": 0, "#diferenciais": 0.85, "#turmas": T.ages[0] },
    PLACES = ["#horarios", "#professora", "#comecar"];
  function visit(hash, how) {
    if (hash in SPOTS) jump(SPOTS[hash], how);
    else if (hash === "#contato") {
      release();
      goal = null;
      window.scrollTo({ top: M.bottom, behavior: how });
    } else if (PLACES.indexOf(hash) >= 0) {
      release();
      goal = null;
      window.scrollTo({ top: Math.round(M.grows[PLACES.indexOf(hash)]), behavior: how });
    } else return false;
    return true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var hash = a.getAttribute("href");
    if (visit(hash, still.matches ? "instant" : "smooth")) {
      e.preventDefault();
      history.pushState(null, "", hash);
    }
  });
  window.addEventListener("popstate", function () {
    visit(location.hash, "instant");
  });
  window.addEventListener("load", function () {
    measure();
    if (location.hash) visit(location.hash, "instant");
  });
  // Quem navega pelo teclado também chega ao momento certo
  slides[2].addEventListener("focusin", function () {
    var t = window.scrollY / M.h;
    if (t < T.ages[0] - 0.05 || t > T.sheetOut[0]) goToAge(age);
  });
  endSheet.addEventListener("focusin", function () {
    if (window.scrollY < M.summit + M.h * 0.6) visit("#contato", "instant");
  });
  heroText.addEventListener("focusin", function () {
    if (window.scrollY > M.h * 0.3 && window.scrollY < M.h * T.end) jump(0);
  });

  /* ---------- Mapa: só carrega o Google se a pessoa pedir ---------- */
  var mapButton = $(".map-button"),
    map = $(".map");
  mapButton.hidden = false;
  mapButton.addEventListener("click", function () {
    map.innerHTML =
      '<iframe title="Mapa com a localização da STEP English School" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=Rua+Darly+Nerty+Vervloet+266+Centro+Santa+Teresa+ES&amp;output=embed"></iframe>';
    map.hidden = false;
    mapButton.hidden = true;
    $("iframe", map).focus();
  });

  /* ---------- Ouvir os degraus ---------- */
  var caption = $(".caption"),
    nextWord = 0,
    captionTimer;
  function speak(i, x, y) {
    say(scene.say(i), x, y);
  }
  function say(w, x, y) {
    if (navigator.vibrate) navigator.vibrate(8);
    caption.innerHTML = '<strong lang="en"></strong><span></span>';
    $("strong", caption).textContent = w.en;
    $("span", caption).textContent = w.pt;
    // Aparece logo acima do dedo, sem sair da tela
    var half = caption.offsetWidth / 2 + 12;
    caption.style.left = clamp(x, half, Math.max(half, window.innerWidth - half)) + "px";
    caption.style.top = Math.max(76, y - caption.offsetHeight - 28) + "px";
    caption.classList.add("on");
    clearTimeout(captionTimer);
    captionTimer = setTimeout(function () {
      caption.classList.remove("on");
    }, 3200);
    if (!("speechSynthesis" in window)) return;
    var u = new SpeechSynthesisUtterance(w.en),
      voices = speechSynthesis.getVoices();
    u.lang = "en-US";
    u.rate = 0.9;
    u.voice =
      voices.find(function (v) {
        return /en[-_]US/i.test(v.lang);
      }) || null;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }
  function free(target) {
    return (
      target.closest(".stage") &&
      !target.closest("a, button, input, .slide.live, .summit .sheet, .block, h1, .hero-text p")
    );
  }

  /* ---------- Liga o 3D depois do conteúdo ---------- */
  function load(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function flat() {
    scene = null;
    root.classList.remove("has-3d");
    root.classList.add("no-3d");
    listen.hidden = true;
  }
  function start() {
    var fonts = document.fonts
      ? Promise.all([document.fonts.load("800 40px Archivo"), document.fonts.ready])
      : Promise.resolve();
    load("assets/vendor/three.min.js")
      .then(function () {
        return Promise.all([load("scene.js"), fonts]);
      })
      .then(function () {
        scene = window.StepScene.create($("#mundo"), { still: still.matches, onLost: flat });
        root.classList.add("has-3d");
        listen.hidden = false;
        measure();
        listen.addEventListener("click", function () {
          var b = listen.getBoundingClientRect();
          speak(nextWord, b.left + b.width / 2, b.top);
          nextWord = (nextWord + 1) % 8;
        });
        document.addEventListener("click", function (e) {
          if (!scene || !onScreen || !free(e.target)) return;
          if (scene.hitBird(e.clientX, e.clientY)) {
            scene.spin();
            say({ en: "hummingbird", pt: "beija-flor" }, e.clientX, e.clientY);
            return;
          }
          var i = scene.hit(e.clientX, e.clientY);
          if (i >= 0) speak(i, e.clientX, e.clientY);
        });
        if (window.matchMedia("(hover: hover)").matches)
          window.addEventListener(
            "pointermove",
            function (e) {
              if (scene)
                scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
            },
            { passive: true },
          );
        window.stepScene = scene;
      })
      .catch(function (e) {
        console.warn("3D indisponível:", e);
        flat();
      });
  }
  still.addEventListener("change", function () {
    location.reload();
  });
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
