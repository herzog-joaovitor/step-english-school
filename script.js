// Menu: aparece (botão de 3 linhas) só quando os links não cabem no topo da tela.
(function () {
  var header = document.querySelector(".site-header");
  var wrap = header && header.querySelector(".wrap");
  var brand = header && header.querySelector(".brand");
  var list = header && header.querySelector(".nav-list");
  var toggle = header && header.querySelector(".nav-toggle");
  var nav = document.getElementById("menu");
  if (!header || !wrap || !brand || !list || !toggle || !nav) return;

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    nav.classList.toggle("is-open", open);
  }

  // Mede o espaço: se os links em linha não cabem ao lado da logo, recolhe o menu.
  function update() {
    var wasCollapsed = header.classList.contains("is-collapsed");
    header.classList.remove("is-collapsed");
    var styles = getComputedStyle(wrap);
    var available = wrap.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
    var needed = brand.offsetWidth + list.scrollWidth + 32;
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

  update();
  window.addEventListener("resize", update);
  window.addEventListener("load", update);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
})();
