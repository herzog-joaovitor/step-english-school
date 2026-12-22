/* STEP English School — script.js
   Menu, seletor de idade e a ligação entre a rolagem e a escada 3D (scene.js). */
(function () {
  "use strict";
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var portrait = window.matchMedia("(max-aspect-ratio: 1/1)");
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t * t * (3 - 2 * t); };

  /* ---------- Menu ---------- */
  var header = $(".site-header"), toggle = $(".nav-toggle"), nav = $("#menu"), links = $$("#menu li a"), marker = $(".nav-marker");
  var behind = [$("main"), $(".wa-float"), $(".skip-link"), $(".cue")];
  function setMenu(open) {
    if (open === (toggle.getAttribute("aria-expanded") === "true")) return;
    toggle.setAttribute("aria-expanded", String(open)); $(".nav-label", toggle).textContent = open ? "Fechar" : "Menu";
    header.classList.toggle("menu-open", open); root.style.overflow = open ? "hidden" : "";
    behind.forEach(function (el) { el.inert = open; }); // com o menu aberto, o teclado fica nele
  }
  toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
  $(".scrim").addEventListener("click", function () { setMenu(false); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setMenu(false); toggle.focus(); }
  });
  // Marca a seção atual e escurece o cabeçalho quando o que está atrás é noite
  var current = null;
  function setCurrent(hash, night) {
    header.classList.toggle("is-night", night);
    if (hash === current) return; current = hash;
    links.forEach(function (a) { if (a.getAttribute("href") === hash) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    placeMarker();
  }
  function placeMarker() {
    var a = $("#menu li a[aria-current]");
    if (a) marker.style.setProperty("--mx", a.parentNode.offsetLeft + "px");
    marker.style.setProperty("--mw", a ? a.offsetWidth / 100 : 0);
  }
  portrait.addEventListener("change", function () { setMenu(false); measure(); });
  window.matchMedia("(max-width: 62rem)").addEventListener("change", function () { setMenu(false); });

  /* ---------- Linha do tempo ----------
     Tudo o que acontece no palco, medido em alturas de tela roladas. */
  var T = {
    heroOut: [0.03, 0.42], sheetIn: [0.28, 0.72], swap1: [1.02, 1.34], swap2: [1.68, 2.0],
    ages: [2.1, 4.1], sheetOut: [4.3, 4.68], end: 4.7
  };

  /* ---------- Idade: o controle e a rolagem são a mesma coisa ---------- */
  var slider = $("#idade"), number = $(".age-number"), age = 0;
  var BANDS = { kids: "turma Kids", teens: "turma Teens", adultos: "turma Adultos" };
  var ORDER = ["kids", "teens", "adultos"];
  function bandOf(a) { return a < 13 ? "kids" : a < 18 ? "teens" : "adultos"; }
  function showAge(a) {
    if (a === age) return; var up = a > age; age = a;
    var band = bandOf(a), text = a === 18 ? "18 anos ou mais" : a + " anos";
    slider.value = a; slider.setAttribute("aria-valuetext", text + ", " + BANDS[band]);
    number.textContent = a === 18 ? "18+" : a;
    if (!still.matches && number.animate) number.animate([{ transform: "translateY(" + (up ? "" : "-") + "28%)", opacity: .2 }, { transform: "none", opacity: 1 }], { duration: 220, easing: "cubic-bezier(.2,.9,.3,1)" });
    $$(".classes article").forEach(function (el) {
      var on = el.dataset.band === band; el.classList.toggle("on", on);
      el.classList.toggle("before", ORDER.indexOf(el.dataset.band) < ORDER.indexOf(band)); if (!on) return;
      var link = $("[data-wa]", el);
      link.href = "https://wa.me/5527998390587?text=" + encodeURIComponent("Olá! Quero saber mais sobre a turma " + link.dataset.wa + ". O aluno tem " + text + ".");
    });
    $$(".age-bands button").forEach(function (b) { b.setAttribute("aria-pressed", String(bandOf(+b.dataset.age) === band)); });
  }
  function goToAge(a) {
    showAge(a);
    jump(mix(T.ages[0], T.ages[1], (a - 5) / 13));
  }
  slider.addEventListener("input", function () { goToAge(+slider.value); });
  $$(".age-bands button").forEach(function (b) { b.addEventListener("click", function () { goToAge(+b.dataset.age); }); });

  /* ---------- Enquadramentos da câmera ----------
     p: degrau · back/up/r: posição da câmera · ahead/lift/lr: para onde olha
     ox: desloca a imagem para o lado (fração da tela) · px/py/ps: objetos de cada turma
     sx/sy: sol e lua. Em pé, o deslocamento vertical é calculado pelo espaço que o painel deixa livre. */
  function shots(base, list) { Object.keys(list).forEach(function (k) { list[k] = Object.assign({}, base, list[k]); }); return list; }
  var WIDE = shots({ back: 6.3, up: 3, r: 9.6, ahead: 5, lift: 1.6, lr: 7, ox: .24, oy: 0, fov: 36, px: 1.6, py: -1.75, ps: .72, sx: -.1, sy: .16 }, {
    hero:   { p: 0, back: 7, up: 2.6, lift: 1.7, lr: 7.2, ox: .29, oy: .03 },
    climb1: { p: 4 }, climb2: { p: 8.5, up: 1.9, r: 10, lift: 1.9 },
    age0:   { p: 13, back: 5.5, up: 3.2, r: 9.4, lift: 1.5, lr: 6.6, ox: .25, fov: 38 },
    age1:   { p: 26, back: 5.5, up: 3.2, r: 9.4, lift: 1.5, lr: 6.6, ox: .25, fov: 38 },
    leave:  { p: 28.6, back: 7, up: 2.4, r: 10, lift: 2.6, lr: 6.8, ox: .06, fov: 42 },
    top0:   { p: 31, back: 6, r: 9.4, ahead: 6, lift: 3.4, lr: 7.2, ox: .04, fov: 42 },
    top1:   { p: 33.5, back: 6, up: 3.4, r: 9.4, ahead: 6.5, lift: 5.4, lr: 7.4, ox: .22, oy: .03, fov: 42 }
  });
  var TALL = shots({ back: 7.5, up: 3.2, r: 9.3, ahead: 4, lift: 1.4, lr: 7.3, ox: .02, oy: 0, fov: 50, px: 1.7, py: -2.05, ps: .5, sx: .0, sy: .125 }, {
    hero:   { p: 0, back: 8, up: 3.4, r: 9.4, lift: 1.3, lr: 7.3, ox: .1 },
    climb1: { p: 4, ox: .07 }, climb2: { p: 8.5, up: 2.4, lift: 1.5, ox: .07 },
    age0:   { p: 13, back: 6.5, up: 3.6, r: 9, lift: 1.7, lr: 7, ox: 0, fov: 55 },
    age1:   { p: 26, back: 6.5, up: 3.6, r: 9, lift: 1.7, lr: 7, ox: 0, fov: 55 },
    leave:  { p: 28.6, back: 8, up: 2.6, r: 9.4, lift: 2.6, lr: 7.2, fov: 58 },
    top0:   { p: 31, back: 7, r: 8.8, ahead: 5, lift: 3.4, lr: 7.4, fov: 58 },
    top1:   { p: 33.5, back: 6.5, up: 3.8, r: 8.8, ahead: 6.5, lift: 6, lr: 7.4, ox: -.07, fov: 66 }
  });

  var journey = $(".journey"), stage = $(".stage", journey), heroText = $(".hero-text"), heroItems = $$(".hero-text > *"), listen = $(".listen");
  var sheet = $(".journey .sheet"), slides = $$(".journey .slide"), summit = $("#contato"), endSheet = $(".summit .sheet"), endInner = $$(".summit .sheet-body > *"), wa = $(".wa-float");
  var grows = $$(".night, .start"), stairs = $$(".stair li"), scene = null, onScreen = true;
  var cue = $(".cue"), cueText = $("span", cue), idle = 0;
  var M = {}, view = window.innerHeight, sy = window.scrollY, raf = 0, last = 0;

  function measure() {
    var y = window.scrollY, top = function (el) { return el.getBoundingClientRect().top + y; };
    M.h = $(".hero").offsetHeight; M.canvas = $(".world").offsetHeight; M.cue = cue.offsetHeight; M.w = stage.offsetWidth; M.head = $(".site-header").offsetHeight;
    journey.style.height = Math.round(T.end * M.h + stage.offsetHeight) + "px";
    M.slides = slides.map(function (el) { return el.offsetHeight; });
    M.max = Math.max.apply(null, M.slides); sheet.style.height = M.max + "px";
    M.notch = parseFloat(getComputedStyle(sheet).fontSize) * clamp(M.w * .02 / 16, 1, 1.5);
    var e = parseFloat(getComputedStyle(root).fontSize); M.notch = clamp(M.w * .02, e, e * 1.5);
    M.sheetW = sheet.offsetWidth; M.gutter = portrait.matches ? 0 : heroText.offsetLeft;
    M.pad = parseFloat(getComputedStyle(header).paddingLeft); M.heroEnd = heroText.offsetTop + heroText.offsetHeight;
    M.summit = top(summit); M.last = root.scrollHeight - Math.min(M.h, window.innerHeight); M.endH = endSheet.offsetHeight;
    M.grows = grows.map(top); M.teacher = top($("#professora")); placeMarker(); M.stairs = stairs.length ? top(stairs[0].parentNode) : 0;
    wake();
  }
  function jump(t, how) { window.scrollTo({ top: Math.round(t * M.h) + 1, behavior: how || "instant" }); }

  // Trecho da linha do tempo, de 0 a 1. Com "menos movimento", troca de uma vez.
  function seg(t, range) { var v = clamp((t - range[0]) / (range[1] - range[0]), 0, 1); return still.matches ? +(v > .5) : v; }

  // O painel se monta em quatro colunas, como degraus, e assenta com o canto recortado
  function buildSheet(el, h, enter, w, anchor) {
    var n = M.notch, off = [0, 1, 2, 3].map(function (i) { return (1 - ease(clamp(enter * 1.75 - i * .25, 0, 1))) * h; });
    var xs = [0, w - 3 * n, w - 2 * n, w - n, w], pts = [];
    for (var i = 0; i < 4; i++) { var y = Math.min(h, i * n + off[i]); pts.push(xs[i] + "px " + y + "px", xs[i + 1] + "px " + y + "px"); }
    pts.push(w + "px " + h + "px", "0 " + h + "px");
    el.style.clipPath = "polygon(" + pts.join(",") + ")";
    el.style.transform = "translate3d(" + M.gutter + "px," + anchor + "px,0)";
    el.style.visibility = enter > 0 ? "visible" : "hidden";
    return off[0]; // quanto o texto ainda está abaixo do lugar
  }
  // O texto sobe junto com a escada: um conteúdo empurra o outro para fora do painel
  function lift(el, y, h) { el.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)"; el.style.opacity = 1 - .85 * ease(clamp(Math.abs(y) / h, 0, 1)); }

  function paint(y) {
    var t = y / M.h, tall = portrait.matches;
    // Início: cada linha sai um pouco depois da outra
    var out = seg(t, T.heroOut);
    heroItems.forEach(function (el, i) {
      var v = ease(clamp(out * 1.5 - i * .2, 0, 1)); el.style.opacity = 1 - v; el.style.transform = "translate3d(0," + (-v * 56).toFixed(2) + "px,0)";
    });
    heroText.style.visibility = out < 1 ? "" : "hidden";
    listen.style.opacity = 1 - clamp(out * 3, 0, 1); listen.style.visibility = out < .34 ? "" : "hidden";

    // Painel: uma altura só, que vai de um conteúdo ao outro
    var a = seg(t, T.swap1), b = seg(t, T.swap2), enter = seg(t, T.sheetIn) * (1 - seg(t, T.sheetOut));
    var h = mix(mix(M.slides[0], M.slides[1], ease(a)), M.slides[2], ease(b));
    var rise = buildSheet(sheet, h, enter, M.sheetW, tall ? view - h : M.head + (M.h - M.head - h) / 2);
    var ea = ease(a), eb = ease(b), h0 = M.slides[0], h1 = M.slides[1];
    lift(slides[0], rise - ea * h0, h0); lift(slides[1], rise + (1 - ea) * h0 - eb * h1, h0); lift(slides[2], rise + (1 - eb) * h1 + (1 - ea) * h0, h1);
    var agesOn = b > .75 && t < T.sheetOut[1]; slides[2].classList.toggle("live", agesOn);
    sheet.dataset.band = b > .5 ? bandOf(age) : "";

    // Último painel
    var s = still.matches ? +(y > M.summit + M.h * .3) : clamp((y - M.summit - M.h * .12) / (M.h * .5), 0, 1);
    var endTop = tall ? view - M.endH : M.head + (M.h - M.head - M.endH) / 2;
    var endRise = buildSheet(endSheet, M.endH, s, M.sheetW, endTop);
    endInner.forEach(function (el) { el.style.transform = endRise ? "translate3d(0," + endRise.toFixed(2) + "px,0)" : ""; });

    // Escadas entre as seções
    grows.forEach(function (el, i) { el.style.setProperty("--grow", still.matches ? 1 : ease(clamp((y + M.h - M.grows[i]) / (M.h * .75), 0, 1)).toFixed(4)); });
    stairs.forEach(function (el, i) { el.style.setProperty("--in", still.matches || tall ? 1 : ease(clamp((y + M.h - M.stairs) / (M.h * .5) - .25 - i * .22, 0, 1)).toFixed(4)); });

    var line = y + M.head + 1, mid = y + M.h * .4, night = (t > T.ages[0] + 1 && age === 18 && t < T.end + 1) || (line >= M.grows[0] + M.h * .1 && line < M.teacher);
    setCurrent(t < .45 ? "" : t < T.swap2[1] - .1 ? "#diferenciais" : t < T.end + .5 ? "#turmas" : mid < M.teacher ? "#horarios" : mid < M.grows[1] ? "#professora" : y > M.summit - M.h * .5 ? "#contato" : "", night);

    // Cabeçalho: escada aberta só no topo da página
    header.style.setProperty("--open", still.matches ? +(y < 24) : (1 - ease(clamp(y / (M.h * .2), 0, 1))).toFixed(4));

    // Área livre, em pixels, que nenhum texto cobre. A câmera e o beija-flor usam só este espaço.
    var inJourney = y < M.h * (T.end + .5), e = ease(inJourney ? enter : s), panelH = inJourney ? h : M.endH, gone = ease(clamp(out * 2 - 1, 0, 1)), free = { left: 0, top: M.head, right: M.w, bottom: view };
    if (tall) { free.top = mix(M.heroEnd, M.head, gone); free.bottom = view - panelH * e; free.props = free.bottom - M.cue * e; }
    else free.left = Math.max((M.gutter + heroText.offsetWidth) * (1 - gone), (M.gutter + M.sheetW) * e);

    // Convite: no início e sempre que ainda há caminho pela frente
    var more = t < T.end - .1 || (y > M.summit - M.h * .5 && y < M.summit + M.h * .5);
    cue.classList.toggle("on", more);
    if (more) {
      cueText.textContent = t < .3 ? "Role para subir" : "Continue"; if (t < .02) cue.classList.add("say");
      var cy = view - M.cue - 18, cx = tall ? M.w - cue.offsetWidth - Math.max(12, M.pad * (1 - e)) : M.w - cue.offsetWidth - M.pad;
      cue.style.transform = "translate3d(" + cx.toFixed(1) + "px," + (tall ? mix(cy, view - panelH - M.cue + 4, e) : cy).toFixed(1) + "px,0)";
    }

    if (!scene) return;
    var shot = shotAt(y);
    if (tall) { // o canvas é mais alto que a tela visível quando a barra de endereço aparece: a conta usa a altura dele
      shot.oy += (free.top + free.bottom) / 2 / M.canvas - .5;
      shot.fov = 2 * Math.atan(Math.tan(shot.fov * Math.PI / 360) * clamp(.43 / Math.max(.15, (free.bottom - free.top) / M.canvas), 1, 1.5)) * 180 / Math.PI;
    }
    scene.setFree(free); scene.setShot(shot);
    scene.setFocus(t > T.swap2[1] - .2 && t < T.sheetOut[0] + .25 ? scene.firstAge + age - 5 : -1);
  }
  function shotAt(y) {
    var set = portrait.matches ? TALL : WIDE, H = M.h, i = 0;
    var keys = [[0, "hero"], [.85 * H, "climb1"], [1.5 * H, "climb2"], [T.ages[0] * H, "age0"], [T.ages[1] * H, "age1"], [(T.end + .6) * H, "leave"], [M.summit - H * .6, "top0"], [M.summit + H * .6, "top1"]];
    while (i < keys.length - 2 && keys[i + 1][0] <= y) i++;
    var a = keys[i], b = keys[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), from = set[a[1]], to = set[b[1]], out = {};
    if (still.matches) t = a[1] === "age0" ? Math.round(t * 13) / 13 : Math.round(t); // corta de um quadro para outro, sem viagem
    else if (a[1] !== "age0") t = mix(t, ease(t), .5);
    Object.keys(from).forEach(function (k) { out[k] = mix(from[k], to[k], t); });
    return out;
  }

  /* ---------- Um único laço move o texto e a câmera juntos ---------- */
  function frame(now) {
    raf = 0; var ms = last ? now - last : 16, y = clamp(window.scrollY, 0, Math.max(0, M.last)); last = now;
    if (Math.abs(y - sy) > M.h * 5) sy = y + (y > sy ? -1 : 1) * M.h * .6; // salto longo: não atravessa a página inteira
    sy = still.matches ? y : mix(sy, y, 1 - Math.exp(-12 * Math.min(ms, 50) / 1000));
    view = still.matches ? window.innerHeight : mix(view, window.innerHeight, 1 - Math.exp(-14 * Math.min(ms, 50) / 1000)); // acompanha a barra de endereço
    var settled = Math.abs(y - sy) < .3 && Math.abs(view - window.innerHeight) < .5; if (settled) { sy = y; view = window.innerHeight; }
    showAge(5 + Math.round(clamp((y / M.h - T.ages[0]) / (T.ages[1] - T.ages[0]), 0, 1) * 13));
    paint(sy);
    if (scene && onScreen) scene.frame(ms);
    if (!settled || (scene && onScreen && !still.matches && !document.hidden)) raf = requestAnimationFrame(frame); else last = 0;
  }
  function wake() { if (!raf && M.h) raf = requestAnimationFrame(frame); }
  window.addEventListener("scroll", function () {
    var y = window.scrollY, away = y < M.h * (T.end + .4) || y > M.summit - M.h * .6;
    wa.classList.toggle("away", away); // some onde já existe um botão de WhatsApp na tela
    cue.classList.remove("say"); clearTimeout(idle); idle = setTimeout(function () { cue.classList.add("say"); wake(); }, 1300); // parou? convida a continuar
    onScreen = y < M.h * (T.end + 1.05) || y > M.summit - M.h * 1.05; // coberta, a escada não é desenhada
    wake();
  }, { passive: true });
  document.addEventListener("visibilitychange", wake);
  var watcher = new ResizeObserver(measure); [document.body, endSheet].concat(slides).forEach(function (el) { watcher.observe(el); });
  window.addEventListener("resize", measure);
  measure(); wa.classList.toggle("away", window.scrollY < M.h * T.end);

  // Tocar no convite leva à próxima parada
  cue.hidden = false;
  new ResizeObserver(wake).observe(cue);
  cue.addEventListener("click", function () {
    var t = window.scrollY / M.h, how = still.matches ? "instant" : "smooth", stops = [.85, 1.5, T.ages[0], mix(T.ages[0], T.ages[1], 8.1 / 13), T.ages[1]];
    var next = stops.find(function (v) { return v > t + .06; });
    if (next) jump(next, how); else if (t < T.end + .5) $("#horarios").scrollIntoView({ behavior: how }); else visit("#contato", how);
  });

  // Links para dentro do palco levam ao momento certo da linha do tempo
  var SPOTS = { "#inicio": 0, "#diferenciais": .85, "#turmas": T.ages[0] };
  function visit(hash, how) {
    if (hash in SPOTS) jump(SPOTS[hash], how);
    else if (hash === "#contato") window.scrollTo({ top: M.last, behavior: how });
    else return false;
    return true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a) return;
    var hash = a.getAttribute("href"); if (visit(hash, still.matches ? "instant" : "smooth")) { e.preventDefault(); history.pushState(null, "", hash); }
  });
  window.addEventListener("popstate", function () { visit(location.hash, "instant"); });
  window.addEventListener("load", function () { measure(); if (location.hash) visit(location.hash, "instant"); });
  // Quem navega pelo teclado também chega ao momento certo
  slides[2].addEventListener("focusin", function () { var t = window.scrollY / M.h; if (t < T.ages[0] - .05 || t > T.sheetOut[0]) goToAge(age); });
  endSheet.addEventListener("focusin", function () { if (window.scrollY < M.summit + M.h * .6) visit("#contato", "instant"); });
  heroText.addEventListener("focusin", function () { if (window.scrollY > M.h * .3 && window.scrollY < M.h * T.end) jump(0); });

  /* ---------- Mapa: só carrega o Google se a pessoa pedir ---------- */
  var mapButton = $(".map-button"), map = $(".map");
  mapButton.hidden = false;
  mapButton.addEventListener("click", function () {
    map.innerHTML = '<iframe title="Mapa com a localização da STEP English School" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=Rua+Darly+Nerty+Vervloet+266+Centro+Santa+Teresa+ES&amp;output=embed"></iframe>';
    map.hidden = false; mapButton.hidden = true; $("iframe", map).focus();
  });

  /* ---------- Ouvir os degraus ---------- */
  var caption = $(".caption"), nextWord = 0, captionTimer;
  function speak(i, x, y) { say(scene.say(i), x, y); }
  function say(w, x, y) {
    if (navigator.vibrate) navigator.vibrate(8);
    caption.innerHTML = '<strong lang="en"></strong><span></span>';
    $("strong", caption).textContent = w.en; $("span", caption).textContent = w.pt;
    // Aparece logo acima do dedo, sem sair da tela
    var half = caption.offsetWidth / 2 + 12;
    caption.style.left = clamp(x, half, Math.max(half, window.innerWidth - half)) + "px";
    caption.style.top = Math.max(76, y - caption.offsetHeight - 28) + "px";
    caption.classList.add("on"); clearTimeout(captionTimer);
    captionTimer = setTimeout(function () { caption.classList.remove("on"); }, 3200);
    if (!("speechSynthesis" in window)) return;
    var u = new SpeechSynthesisUtterance(w.en), voices = speechSynthesis.getVoices();
    u.lang = "en-US"; u.rate = .9;
    u.voice = voices.find(function (v) { return /en[-_]US/i.test(v.lang); }) || null;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  function free(target) { return target.closest(".stage") && !target.closest("a, button, input, .slide.live, .summit .sheet, .block, h1, .hero-text p"); }

  /* ---------- Liga o 3D depois do conteúdo ---------- */
  function load(src) {
    return new Promise(function (ok, fail) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  }
  function flat() { scene = null; root.classList.remove("has-3d"); root.classList.add("no-3d"); listen.hidden = true; }
  function start() {
    var fonts = document.fonts ? Promise.all([document.fonts.load('800 40px Archivo'), document.fonts.ready]) : Promise.resolve();
    load("assets/vendor/three.min.js").then(function () { return Promise.all([load("scene.js"), fonts]); }).then(function () {
      scene = window.StepScene.create($("#mundo"), { still: still.matches, onLost: flat });
      root.classList.add("has-3d"); listen.hidden = false; measure();
      listen.addEventListener("click", function () { var b = listen.getBoundingClientRect(); speak(nextWord, b.left + b.width / 2, b.top); nextWord = (nextWord + 1) % 8; });
      document.addEventListener("click", function (e) {
        if (!scene || !onScreen || !free(e.target)) return;
        if (scene.hitBird(e.clientX, e.clientY)) { scene.spin(); say({ en: "hummingbird", pt: "beija-flor" }, e.clientX, e.clientY); return; }
        var i = scene.hit(e.clientX, e.clientY); if (i >= 0) speak(i, e.clientX, e.clientY);
      });
      if (window.matchMedia("(hover: hover)").matches) window.addEventListener("pointermove", function (e) {
        if (scene) scene.setPointer(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1);
      }, { passive: true });
      window.stepScene = scene;
    }).catch(function (e) { console.warn("3D indisponível:", e); flat(); });
  }
  still.addEventListener("change", function () { location.reload(); });
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();
