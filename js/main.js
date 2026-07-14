/* ============================================================
   BMS SERVICE — Interações da página
   - Header: transparente no topo, sólido ao rolar, recolhe ao
     descer e reaparece ao subir; scrollspy marca a seção ativa
   - Menu mobile animado (hambúrguer)
   - Animações de entrada com stagger (IntersectionObserver)
   - Contadores animados nos números institucionais
   - Destaque de palavra-chave no título do hero
   - Vídeo do hero: desliga legendas automáticas do YouTube
   - Ano automático no rodapé
   Sem dependências externas. Respeita prefers-reduced-motion.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============================================================
     PRELOADER — some no load (mín. ~0,3s), teto rígido de ~1,2s.
     Sem dependências externas: funciona mesmo se as libs da v2 falharem.
     (Em prefers-reduced-motion o CSS já o mantém oculto.)
     ============================================================ */
  var preloader = document.getElementById("preloader");
  if (preloader) {
    var t0 = performance.now();
    var hidePreloader = function () {
      if (preloader.classList.contains("is-done")) { return; }
      preloader.classList.add("is-done");
      window.setTimeout(function () {
        if (preloader && preloader.parentNode) { preloader.parentNode.removeChild(preloader); }
      }, 600);
    };
    window.addEventListener("load", function () {
      var elapsed = performance.now() - t0;
      window.setTimeout(hidePreloader, Math.max(0, 300 - elapsed));
    });
    window.setTimeout(hidePreloader, 1200); // teto rígido
  }

  /* ============================================================
     HEADER — estado no scroll + esconder/mostrar
     ============================================================ */
  var header = document.querySelector(".header");
  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav-toggle");
  var lastY = window.scrollY;
  var navOpen = false;

  function updateHeader() {
    if (!header) { return; }
    var y = window.scrollY;

    // Sólido após sair do topo (ou sempre que o menu mobile estiver aberto,
    // para o painel branco não ficar sob uma barra transparente)
    header.classList.toggle("header--scrolled", y > 24 || navOpen);

    // Recolhe ao rolar para baixo (depois da primeira dobra) e volta ao subir
    var goingDown = y > lastY + 4;
    var goingUp = y < lastY - 4;
    if (goingDown && y > 560 && !navOpen) {
      header.classList.add("header--hidden");
    } else if (goingUp || y <= 560) {
      header.classList.remove("header--hidden");
    }
    lastY = y;
  }
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  /* ---------- Menu mobile ---------- */
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      navOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", navOpen ? "true" : "false");
      toggle.setAttribute("aria-label", navOpen ? "Fechar menu de navegação" : "Abrir menu de navegação");
      updateHeader();
    });

    // Fecha o menu ao navegar por um link
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        navOpen = false;
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        updateHeader();
      }
    });

    // Fecha com Esc (acessibilidade)
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navOpen) {
        navOpen = false;
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
        updateHeader();
      }
    });
  }

  /* ---------- Logo: clique volta ao topo da página ----------
     O href="#topo" aponta para o header fixo, e navegadores não rolam
     de forma confiável até elementos fixos — por isso o scroll manual. */
  document.querySelectorAll(".logo").forEach(function (logo) {
    logo.addEventListener("click", function (e) {
      e.preventDefault();
      // Usa o Lenis (scroll suave da v2) quando disponível; senão, nativo
      if (window.__bmsLenis) {
        window.__bmsLenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      }
    });
  });

  /* ============================================================
     SCROLLSPY — marca no menu a seção visível
     ============================================================ */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__link"));
  var sectionsById = {};
  navLinks.forEach(function (link) {
    var id = (link.getAttribute("href") || "").replace("#", "");
    var section = id && document.getElementById(id);
    if (section) { sectionsById[id] = link; }
  });

  if ("IntersectionObserver" in window && Object.keys(sectionsById).length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          navLinks.forEach(function (l) { l.classList.remove("is-active"); });
          var link = sectionsById[entry.target.id];
          if (link) { link.classList.add("is-active"); }
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" }); // ativa quando a seção cruza o centro da tela

    Object.keys(sectionsById).forEach(function (id) {
      spy.observe(document.getElementById(id));
    });
  }

  /* ============================================================
     ANIMAÇÕES DE ENTRADA (reveals) + CONTADORES
     Migrados para o GSAP ScrollTrigger em js/motion.js (v2), para
     sincronizar com o scroll suave do Lenis. Se as libs da v2 não
     carregarem, o conteúdo permanece visível em seu estado final
     (os números já vêm com o valor final no HTML). Nada a fazer aqui.
     ============================================================ */

  /* ---------- Destaque de palavra-chave no hero ---------- */
  // O sublinhado verde varre o texto logo após a entrada do título
  window.addEventListener("load", function () {
    var heroHl = document.querySelector(".hero__title .hl");
    if (heroHl) {
      setTimeout(function () { heroHl.classList.add("hl-on"); }, reduceMotion ? 0 : 900);
    }
  });

  /* ---------- Vídeo do hero: desliga as legendas automáticas ----------
     O YouTube ativa closed captions sozinho quando o vídeo toca sem som.
     Com enablejsapi=1 na URL do iframe, enviamos comandos à API do player
     para descarregar o módulo de legendas. Os comandos são repetidos nos
     primeiros segundos porque o player precisa estar pronto para recebê-los. */
  var heroVideo = document.getElementById("hero-video");
  if (heroVideo) {
    var disableCaptions = function () {
      if (!heroVideo.contentWindow) { return; }
      heroVideo.contentWindow.postMessage(
        JSON.stringify({ event: "listening", id: "hero-video" }), "*"
      );
      ["captions", "cc"].forEach(function (module) {
        heroVideo.contentWindow.postMessage(
          JSON.stringify({ event: "command", func: "unloadModule", args: [module] }),
          "*"
        );
        heroVideo.contentWindow.postMessage(
          JSON.stringify({ event: "command", func: "setOption", args: [module, "track", {}] }),
          "*"
        );
      });
    };

    /* ---------- Vídeo começa no segundo 9 (inclusive a cada loop) ----------
       O loop nativo do YouTube reinicia do 0, então pedimos ao player para
       pular para o segundo 9 assim que fica pronto e sempre que detectamos
       o reinício do loop (o tempo volta do fim para perto do início). */
    var START_AT = 9;
    var lastTime = 0;
    var sendCmd = function (func, args) {
      if (!heroVideo.contentWindow) { return; }
      heroVideo.contentWindow.postMessage(
        JSON.stringify({ event: "command", func: func, args: args || [] }), "*"
      );
    };
    // Pula para o segundo 9 E garante que continue tocando (o ícone de
    // "pausado" do YouTube só some enquanto o vídeo está de fato rodando).
    var seekToStart = function () {
      sendCmd("seekTo", [START_AT, true]);
      sendCmd("playVideo");
    };

    // Reenvia o comando sempre que o player emitir eventos (inclui o
    // reinício do loop, quando o YouTube pode recarregar as legendas)
    window.addEventListener("message", function (e) {
      if (e.origin.indexOf("youtube") === -1) { return; }
      var data;
      try { data = JSON.parse(e.data); } catch (err) { return; }
      if (!data) { return; }

      if (data.event === "onReady") { seekToStart(); }

      // Vídeo de fundo: se por qualquer motivo pausar (estado 2), retoma —
      // assim nenhum botão de play/pause fica visível na tela.
      if (data.event === "onStateChange" && data.info === 2) { sendCmd("playVideo"); }

      if (data.event === "infoDelivery" && data.info && typeof data.info.currentTime === "number") {
        var t = data.info.currentTime;
        // voltou do fim para perto do início => o loop reiniciou: pula p/ o 9
        if (lastTime > START_AT + 1 && t < START_AT - 1) { seekToStart(); }
        lastTime = t;
      }

      if (data.event === "onReady" || data.event === "onStateChange" || data.event === "infoDelivery") {
        disableCaptions();
      }
    });

    // Verificação contínua leve (a cada 3s): cobre carregamento lento do
    // player e preferências de legenda salvas na conta/navegador do visitante
    setInterval(disableCaptions, 3000);
    heroVideo.addEventListener("load", disableCaptions);
    disableCaptions();
  }

  /* ---------- Ano automático no rodapé ---------- */
  var anoEl = document.getElementById("ano-atual");
  if (anoEl) {
    anoEl.textContent = String(new Date().getFullYear());
  }

  /* ============================================================
     INTEGRAÇÕES FUTURAS (deixado documentado para o time)
     - Google Analytics / GA4: inserir snippet no <head> do index.html
     - Pixel Meta / LinkedIn Insight: inserir antes de </body>
     - Formulário de contato: substituir os links de mailto/WhatsApp
       da seção #contato por um <form> com envio via API ou serviço
       (ex.: RD Station, HubSpot, e-mail transacional).
     - Vídeo novo: trocar o ID do YouTube nas duas posições da URL
       do iframe #hero-video no index.html.
     ============================================================ */
})();
