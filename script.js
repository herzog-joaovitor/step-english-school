// Menu: aparece (botão de 3 linhas) só quando os links não cabem no topo da tela.
(function () {
  var header = document.querySelector(".site-header");
  var wrap = header && header.querySelector(".wrap");
  var brand = header && header.querySelector(".brand");
  var list = header && header.querySelector(".nav-list");
  var toggle = header && header.querySelector(".nav-toggle");
  var nav = document.getElementById("menu");
  var cta = header && header.querySelector(".nav-cta");
  if (!header || !wrap || !brand || !list || !cta || !toggle || !nav) return;

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    header.classList.toggle("is-open", open);
  }

  // Mede o espaço: os links ficam centralizados, então cada lado precisa caber a logo ou o botão.
  function update() {
    var wasCollapsed = header.classList.contains("is-collapsed");
    header.classList.remove("is-collapsed");
    var styles = getComputedStyle(wrap);
    var available = wrap.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
    var needed = list.offsetWidth + 2 * (Math.max(brand.offsetWidth, cta.offsetWidth) + 32);
    var collapse = needed > available;
    header.classList.toggle("is-collapsed", collapse);
    if (collapse !== wasCollapsed) setOpen(false);
  }

  toggle.addEventListener("click", function () {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  // No topo da página o cabeçalho é transparente; ao rolar vira a barra de vidro.
  // As cores da logo e dos links seguem o que está atrás do meio da barra:
  // o que tem a classe "dark" é escuro, o resto (como a tabela de horários) é claro.
  function onScroll() {
    header.classList.toggle("is-top", window.scrollY < 24);
    var y = header.getBoundingClientRect().top + brand.offsetHeight / 2 + 8;
    var light = false;
    document.querySelectorAll("main > section, .schedule-card, .group-top").forEach(function (el) {
      var box = el.getBoundingClientRect();
      if (box.top <= y && box.bottom > y) light = !el.classList.contains("dark");
    });
    header.classList.toggle("is-light", light);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  document.addEventListener("DOMContentLoaded", onScroll);

  update();
  window.addEventListener("resize", update);
  window.addEventListener("load", update);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
})();
