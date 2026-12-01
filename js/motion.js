/* ============================================================
   BMS SERVICE — Camada de movimento v2  (branch feature/v2-motion)
   FASE 1 — Fundamentos (quick wins, baixo risco):
   - Scroll suave global (Lenis), sincronizado com o ScrollTrigger
   - Reveals de entrada + counters via GSAP ScrollTrigger
   - Botões magnéticos (apenas desktop / ponteiro fino)
   (O hover premium dos cards e o pause-on-hover do carrossel são CSS.)

   Carregado APÓS as libs (GSAP, ScrollTrigger, Lenis) com `defer`,
   por isso a ordem de execução é garantida.

   Degradação segura — este arquivo nunca "quebra" a página:
   - sem as libs (CDN offline)  -> conteúdo fica visível em estado final
   - prefers-reduced-motion      -> nenhuma animação, estado final estático
   Nenhum texto, ordem de seção ou funcionalidade existente é alterado.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var hasGSAP = !!(window.gsap && window.ScrollTrigger);

  /* ============================================================
     1) SCROLL SUAVE (Lenis)
     Desliga em prefers-reduced-motion. Quando o GSAP está presente,
     o loop do Lenis é conduzido pelo ticker do GSAP e o ScrollTrigger
     é atualizado a cada scroll (integração recomendada).
     ============================================================ */
  var lenis = null;
  if (!reduceMotion && window.Lenis) {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      touchMultiplier: 1.6
    });

    // Exposto para o main.js reaproveitar no clique da logo (voltar ao topo)
    window.__bmsLenis = lenis;

    if (hasGSAP) {
      lenis.on("scroll", window.ScrollTrigger.update);
      window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      var rafLoop = function (time) { lenis.raf(time); requestAnimationFrame(rafLoop); };
      requestAnimationFrame(rafLoop);
    }

    /* Âncoras internas passam a rolar pelo Lenis, respeitando a altura
       do header fixo. A logo é ignorada (tem tratamento próprio no main.js). */
    var headerH = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 72;
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      if (link.classList.contains("logo")) { return; }
      link.addEventListener("click", function (e) {
        var href = link.getAttribute("href");
        if (!href || href === "#") { return; }
        var target = href === "#topo" ? 0 : document.querySelector(href);
        if (target === null) { return; }
        e.preventDefault();
        lenis.scrollTo(target, { offset: target === 0 ? 0 : -(headerH + 8) });
      });
    });
  }

  /* ============================================================
     2) REVEALS + COUNTERS (GSAP ScrollTrigger)
     Substitui o IntersectionObserver do main.js por reveals conduzidos
     pelo ScrollTrigger — sincronizados com o Lenis. Cada elemento entra
     com fade + slide-up e leve stagger entre irmãos. O padrão gsap.from
     garante que conteúdo já visível no load (deep-link) não fique preso.
     ============================================================ */
  if (hasGSAP && !reduceMotion) {
    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    var revealSelector =
      ".section__eyebrow, .section__title, .section__lead, " +
      ".card, .pain-card, .stat, .case-featured, .video-placeholder, " +
      ".project-item, .check-list li, .clients__label, " +
      ".cta-final__title, .cta-final__text, .cta-final__actions";

    var revealEls = gsap.utils.toArray(revealSelector);

    /* Reveal por elemento com gsap.from + ScrollTrigger. Vantagem sobre o
       batch imperativo: se a página abre já rolada além do elemento
       (deep-link para uma âncora, reload no meio, tela muito alta), o
       ScrollTrigger completa o tween no refresh e o conteúdo NUNCA fica
       preso invisível. Stagger leve por posição entre irmãos reveláveis. */
    revealEls.forEach(function (el) {
      var delay = 0;
      if (el.parentElement) {
        var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) {
          return revealEls.indexOf(c) !== -1;
        });
        var i = sibs.indexOf(el);
        if (i > 0) { delay = Math.min(i * 0.08, 0.4); }
      }
      gsap.from(el, {
        opacity: 0,
        y: 26,
        duration: 0.7,
        ease: "power3.out",
        delay: delay,
        scrollTrigger: { trigger: el, start: "top 88%", once: true }
      });
    });

    /* Sublinhado verde (.hl) do título do CTA final: aciona a classe
       is-visible ao entrar na tela — e também no refresh, cobrindo o
       deep-link direto para #contato. (O .hl do hero fica no main.js.) */
    var ctaTitle = document.querySelector(".cta-final__title");
    if (ctaTitle) {
      window.ScrollTrigger.create({
        trigger: ctaTitle,
        start: "top 85%",
        onEnter: function () { ctaTitle.classList.add("is-visible"); },
        onRefresh: function (self) { if (self.progress > 0) { ctaTitle.classList.add("is-visible"); } }
      });
    }

    /* Counters institucionais: contam de 0 ao valor final ao entrar na tela.
       Em deep-link direto para a seção, os números já exibem o valor final
       (texto estático do HTML), então nunca ficam zerados. */
    gsap.utils.toArray(".stat__number[data-count]").forEach(function (el) {
      window.ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: function () { animateCount(el); }
      });
    });

    // Recalcula posições após o layout assentar (fontes, imagens lazy)
    window.addEventListener("load", function () { window.ScrollTrigger.refresh(); });
  }

  /* Contador com easing, formatado em pt-BR (mantém o "+" do HTML) */
  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (!target) { return; }
    var duration = 1400;
    var start = null;
    function frame(ts) {
      if (!start) { start = ts; }
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      el.textContent = "+" + Math.round(target * eased).toLocaleString("pt-BR");
      if (p < 1) { requestAnimationFrame(frame); }
    }
    requestAnimationFrame(frame);
  }

  /* ============================================================
     3) BOTÕES MAGNÉTICOS
     Apenas desktop com ponteiro fino e sem prefers-reduced-motion.
     O botão segue levemente o cursor e retorna com elasticidade.
     Aplicado aos CTAs do hero e ao CTA do header.
     ============================================================ */
  if (!reduceMotion && finePointer) {
    var strength = 0.32;
    document.querySelectorAll(".hero__actions .btn, .header__cta").forEach(function (el) {
      el.classList.add("is-magnetic");
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var mx = e.clientX - (r.left + r.width / 2);
        var my = e.clientY - (r.top + r.height / 2);
        if (hasGSAP) {
          window.gsap.to(el, { x: mx * strength, y: my * strength, duration: 0.4, ease: "power3.out" });
        } else {
          el.style.transform = "translate(" + (mx * strength) + "px," + (my * strength) + "px)";
        }
      });
      el.addEventListener("mouseleave", function () {
        if (hasGSAP) {
          window.gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
        } else {
          el.style.transform = "";
        }
      });
    });
  }

  /* ============================================================
     FASE 2 — SALTO DE AUTORIDADE
     Metodologia pinada · tipografia cinética do hero · chatbot
     animado · cases em scroll horizontal.
     Tudo exige GSAP e !prefers-reduced-motion; degrada para o layout
     estático da v1 quando ausente. gsap.matchMedia separa desktop/mobile
     e limpa (unpin, clearProps) automaticamente no resize.
     ============================================================ */
  if (hasGSAP && !reduceMotion) {
    var g = window.gsap;
    var mm = g.matchMedia();

    /* ---------- 3.2 HERO — tipografia cinética (H1 por palavra) ----------
       Divide o H1 em palavras, preservando o <span class="hl"> inteiro
       (mantém o sublinhado verde contínuo). Só o H1 é assumido pelo GSAP;
       os demais elementos do hero seguem com a entrada em CSS da v1. */
    (function () {
      var h1 = document.querySelector(".hero__title");
      if (!h1 || h1.dataset.split === "1") { return; }

      var units = [];
      var frag = document.createDocumentFragment();
      Array.prototype.forEach.call(h1.childNodes, function (node) {
        if (node.nodeType === 3) {                       // texto: quebra em palavras
          node.textContent.split(/(\s+)/).forEach(function (part) {
            if (part === "") { return; }
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span");
            w.className = "hero-word";
            w.textContent = part;
            frag.appendChild(w);
            units.push(w);
          });
        } else if (node.nodeType === 1) {                // o .hl entra como unidade única
          var wrap = document.createElement("span");
          wrap.className = "hero-word hero-word--inline";
          wrap.appendChild(node.cloneNode(true));
          frag.appendChild(wrap);
          units.push(wrap);
        }
      });
      h1.textContent = "";
      h1.appendChild(frag);
      h1.dataset.split = "1";
      h1.style.animation = "none";                       // desliga a entrada CSS só do H1
      h1.style.opacity = "1";
      h1.style.transform = "none";

      g.from(units, {
        yPercent: 60,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.05,
        delay: 0.25                                      // alinha com o ritmo da entrada CSS
      });
    })();

    /* ---------- 3.8 SOFTWARE E IA — chatbot animado ----------
       As bolhas surgem em sequência, com indicador de "digitando" entre
       elas, em loop discreto apenas enquanto a seção está visível. */
    (function () {
      var chat = document.querySelector(".mock-chat--float");
      if (!chat) { return; }
      var bubbles = g.utils.toArray(".mock-chat__bubble", chat);
      if (!bubbles.length) { return; }

      // Indicador de digitação (três pontos), injetado — decorativo.
      // Fica no fluxo (como uma bolha do bot) e aparece ANTES de cada
      // mensagem, do jeito de um chat real.
      var typing = document.createElement("div");
      typing.className = "mock-chat__typing";
      typing.setAttribute("aria-hidden", "true");
      typing.innerHTML = "<span></span><span></span><span></span>";
      chat.appendChild(typing);

      // As bolhas começam ocultas SEM reservar espaço (display none): o
      // cartão "cresce" a cada mensagem, como uma conversa de verdade — e
      // a conversa completa fica visível por vários segundos antes de repetir.
      g.set(bubbles, { opacity: 0, y: 12, display: "none" });
      g.set(typing, { opacity: 0, display: "none" });

      var tl = g.timeline({ repeat: -1, repeatDelay: 3, paused: true });
      bubbles.forEach(function (b, i) {
        tl.set(typing, { display: "inline-flex", opacity: 0 })
          .to(typing, { opacity: 1, duration: 0.2 })
          .to({}, { duration: 0.9 })                     // "digitando…"
          .to(typing, { opacity: 0, duration: 0.15 })
          .set(typing, { display: "none" })
          .set(b, { display: "" })
          .to(b, { opacity: 1, y: 0, duration: 0.35, ease: "back.out(1.5)" });
        if (i < bubbles.length - 1) { tl.to({}, { duration: 0.6 }); }
      });
      tl.to({}, { duration: 4 })                         // segura a conversa COMPLETA
        .set(bubbles, { opacity: 0, y: 12, display: "none" });

      // Toca só quando visível (economia de CPU / bateria); onRefresh cobre
      // o deep-link direto para a seção.
      window.ScrollTrigger.create({
        trigger: "#software-ia",
        start: "top 70%",
        end: "bottom 30%",
        onEnter: function () { tl.play(); },
        onEnterBack: function () { tl.play(); },
        onLeave: function () { tl.pause(); },
        onLeaveBack: function () { tl.pause(); },
        onRefresh: function (self) { if (self.isActive) { tl.play(); } }
      });
    })();

    /* Metodologia: revertida ao comportamento anterior (grid estático com
       reveal em stagger, números fixos) — os pilares voltam a ser tratados
       pelo reveal genérico da Fase 1. Cases: agora é um grid estático estilo
       "lusion" (ver css) — sem scroll horizontal. */

    /* ============================================================
       FASE 3 — REFINAMENTO
       ============================================================ */

    /* ---------- 3.1 Cursor customizado (desktop / ponteiro fino) ----------
       Um ponto que segue o cursor e cresce sobre elementos clicáveis.
       Desativado no mobile e em prefers-reduced-motion. */
    if (finePointer) {
      var dot = document.createElement("div");
      dot.className = "cursor-dot";
      dot.setAttribute("aria-hidden", "true");
      document.body.appendChild(dot);
      g.set(dot, { xPercent: -50, yPercent: -50, opacity: 0 });

      var xTo = g.quickTo(dot, "x", { duration: 0.18, ease: "power3" });
      var yTo = g.quickTo(dot, "y", { duration: 0.18, ease: "power3" });
      var seen = false;
      window.addEventListener("mousemove", function (e) {
        if (!seen) { seen = true; g.to(dot, { opacity: 1, duration: 0.3 }); }
        xTo(e.clientX);
        yTo(e.clientY);
      }, { passive: true });
      document.addEventListener("mouseleave", function () { g.to(dot, { opacity: 0, duration: 0.2 }); });

      var interactive = "a, button, .btn, [role='button'], input, textarea, select, label";
      document.querySelectorAll(interactive).forEach(function (el) {
        el.addEventListener("mouseenter", function () { dot.classList.add("is-lg"); });
        el.addEventListener("mouseleave", function () { dot.classList.remove("is-lg"); });
      });
    }

    /* ---------- 3.2 Hero mobile — parallax leve do gradiente ----------
       Só quando o embed foi trocado pelo gradiente (classe hero--poster,
       aplicada no main.js em telas pequenas). Desloca a camada de mídia
       de forma sutil ao rolar, dando profundidade sem peso. */
    var posterHero = document.querySelector(".hero--poster");
    if (posterHero) {
      g.to(posterHero.querySelector(".hero__media"), {
        yPercent: 16,
        ease: "none",
        scrollTrigger: {
          trigger: posterHero,
          start: "top top",
          end: "bottom top",
          scrub: true
        }
      });
    }

    /* ============================================================
       AJUSTES DE ITERAÇÃO (feedback do Bruno)
       ============================================================ */

    /* ---------- Fotos com "reveal" estilo Awwwards ----------
       Cada foto é envolvida por um wrapper com overflow hidden; ao entrar
       na tela, um wipe (clip-path) revela a imagem de cima para baixo com
       leve escala. O hover (zoom) fica por conta do CSS no wrapper. */
    g.utils.toArray(".about__photo, .projects__photo, .software__photo, .case-card__photo").forEach(function (img) {
      if (img.parentElement && img.parentElement.classList.contains("media-reveal")) { return; }
      var w = document.createElement("div");
      w.className = "media-reveal";
      img.parentNode.insertBefore(w, img);
      w.appendChild(img);
      g.fromTo(w,
        { clipPath: "inset(0 0 100% 0)" },
        {
          clipPath: "inset(0 0 0% 0)",
          duration: 1.05,
          ease: "power3.out",
          scrollTrigger: { trigger: w, start: "top 85%", once: true }
        }
      );
      g.fromTo(img,
        { scale: 1.18 },
        {
          scale: 1,
          duration: 1.2,
          ease: "power3.out",
          scrollTrigger: { trigger: w, start: "top 85%", once: true },
          onComplete: function () { g.set(img, { clearProps: "transform" }); }
        }
      );
    });

    /* ---------- Transição de camadas entre seções (ref. Noomo, versão leve) ----------
       Cada seção "passa" como uma camada: o conteúdo entra de baixo ganhando
       nitidez e assenta no centro; ao sair pelo topo, sobe e desbota de leve.
       Aplicado ao .container (o FUNDO da seção não mexe → sem flashes entre
       camadas). A opacidade nunca cai abaixo de 0,72, então o texto continua
       legível o tempo todo. Convive com os reveals de conteúdo já existentes.
       #depoimentos fica FORA: a opacidade < 1 clareava os vídeos (fundo cinza). */
    ["#quem-somos", "#solucoes", "#metodologia", "#projetos", "#software-ia",
     "#dores", "#contato"].forEach(function (sel) {
      var sec = document.querySelector(sel);
      if (!sec) { return; }
      var inner = sec.querySelector(":scope > .container");
      if (!inner) { return; }
      g.timeline({
        scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: 0.6 }
      })
        .fromTo(inner,
          { yPercent: 6, scale: 0.985, opacity: 0.72 },
          { yPercent: 0, scale: 1, opacity: 1, ease: "power1.out" })
        .to(inner, { yPercent: 0, scale: 1, opacity: 1, duration: 0.5 })
        .to(inner, { yPercent: -5, scale: 0.99, opacity: 0.72, ease: "power1.in" });
    });

    /* ---------- Cases — galeria horizontal espalhada (ref. Lando Norris) ----------
       Desktop: a seção "prende" e as fotos deslizam lateralmente ao rolar,
       em tamanhos/alturas variados (colagem editorial, ver css .cases--gallery).
       Mobile: permanece o grid vertical. */
    // Helper: transforma a grade de uma seção numa galeria horizontal pinada.
    // Envolve a grade num wrapper (só a galeria ocupa a tela; o título e o
    // que vem antes continuam rolando normalmente). Reutilizado em Cases e
    // Depoimentos.
    function setupGallery(sectionSel, gridSel, galleryClass) {
      var section = document.querySelector(sectionSel);
      if (!section) { return function () {}; }
      var grid = section.querySelector(gridSel);
      if (!grid) { return function () {}; }

      section.classList.add(galleryClass);
      var pin = document.createElement("div");
      pin.className = "gallery-pin";
      grid.parentNode.insertBefore(pin, grid);
      pin.appendChild(grid);

      var getDist = function () { return Math.max(0, grid.scrollWidth - pin.clientWidth); };

      var tween = g.to(grid, {
        x: function () { return -getDist(); },
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          start: "top top",
          end: function () { return "+=" + getDist(); },
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true
        }
      });

      return function () {
        section.classList.remove(galleryClass);
        if (tween.scrollTrigger) { tween.scrollTrigger.kill(); }
        tween.kill();
        g.set(grid, { clearProps: "all" });
        if (pin.parentNode) {
          pin.parentNode.insertBefore(grid, pin);
          pin.parentNode.removeChild(pin);
        }
      };
    }

    mm.add("(min-width: 1024px)", function () {
      return setupGallery("#cases", ".cases__grid", "cases--gallery");
    });

    /* ---------- Soluções — hover mais dinâmico (tilt 3D + spotlight) ----------
       Só no desktop/ponteiro fino. O cartão inclina levemente seguindo o
       cursor, sobe um pouco e ganha um brilho radial que acompanha o mouse. */
    if (finePointer) {
      g.utils.toArray("#solucoes .level-card").forEach(function (card) {
        var rx = g.quickTo(card, "rotationX", { duration: 0.4, ease: "power2" });
        var ry = g.quickTo(card, "rotationY", { duration: 0.4, ease: "power2" });
        var yq = g.quickTo(card, "y", { duration: 0.4, ease: "power2" });
        card.addEventListener("mousemove", function (e) {
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - 0.5;
          var py = (e.clientY - r.top) / r.height - 0.5;
          ry(px * 8);
          rx(-py * 8);
          yq(-6);
        });
        card.addEventListener("mouseleave", function () { rx(0); ry(0); yq(0); });
      });
    }
  }

  /* ============================================================
     DEPOIMENTOS — carrossel "coverflow" 3D
     O item central cresce; os laterais recuam em 3D (rotateY + escala +
     profundidade), como um círculo. Navegação por setas, clique nos
     laterais, teclado (←/→) e arraste. Independe de GSAP (usa transições
     CSS). Em prefers-reduced-motion NÃO é ativado — fica o grid estático.
     ============================================================ */
  if (!reduceMotion) {
    (function () {
      var root = document.querySelector(".coverflow");
      if (!root) { return; }
      var stage = root.querySelector(".coverflow__stage");
      if (!stage) { return; }
      var items = Array.prototype.slice.call(stage.querySelectorAll(".coverflow__item"));
      var n = items.length;
      if (n < 2) { return; }

      // Carrossel LINEAR (sem dar a volta): abre no VIDEO 01 em destaque,
      // com 02 e 03 à direita; avançar segue 01 → 02 → 03 → 04 → 05.
      var active = 0;
      var step = 300;
      var dragged = false;
      var startX = null;
      root.classList.add("is-ready");

      function measure() { step = Math.min(300, Math.round(root.clientWidth * 0.44)); }

      function layout() {
        items.forEach(function (item, i) {
          var o = i - active;
          var abs = Math.abs(o);
          var visible = abs <= 2;
          var scale = abs === 0 ? 1 : (abs === 1 ? 0.8 : 0.62);
          var ry = -o * 30;
          var tz = -abs * 160;
          var opacity = visible ? (abs === 0 ? 1 : abs === 1 ? 0.8 : 0.4) : 0;
          item.style.transform =
            "translate(-50%, -50%) translateX(" + (o * step) + "px) translateZ(" + tz +
            "px) rotateY(" + ry + "deg) scale(" + scale + ")";
          item.style.opacity = String(opacity);
          item.style.zIndex = String(100 - abs);
          item.style.pointerEvents = visible ? "auto" : "none";
          item.setAttribute("aria-hidden", abs === 0 ? "false" : "true");
          item.classList.toggle("is-active", abs === 0);
          if (prev) { prev.disabled = active === 0; }
          if (next) { next.disabled = active === n - 1; }
          // pausa vídeos que saem do centro
          if (abs !== 0) { resetVideo(item); } // sai do centro: pausa e volta ao botão de play
        });
      }

      function resetVideo(item) {
        var v = item.querySelector("video");
        var b = item.querySelector(".testimonial-play");
        if (!v) { return; }
        if (!v.paused) { v.pause(); }
        v.controls = false;
        if (b) { b.hidden = false; }
      }

      function go(dir) {
        var nx = active + dir;
        if (nx < 0 || nx > n - 1) { return; } // não dá a volta: para no 01 e no 05
        active = nx; layout();
      }
      function setActive(i) { active = ((i % n) + n) % n; layout(); }

      var prev = root.querySelector(".coverflow__arrow--prev");
      var next = root.querySelector(".coverflow__arrow--next");
      if (prev) { prev.addEventListener("click", function () { go(-1); }); }
      if (next) { next.addEventListener("click", function () { go(1); }); }

      // botão de play próprio: só então liga os controles nativos
      items.forEach(function (item) {
        var v = item.querySelector("video");
        var b = item.querySelector(".testimonial-play");
        if (!v || !b) { return; }
        b.addEventListener("click", function (e) {
          if (!item.classList.contains("is-active")) { return; }
          e.stopPropagation();
          b.hidden = true;
          v.controls = true;
          v.play();
        });
        v.addEventListener("ended", function () { resetVideo(item); });
      });

      items.forEach(function (item, i) {
        item.addEventListener("click", function () { if (!dragged && i !== active) { setActive(i); } });
      });

      root.addEventListener("keydown", function (e) {
        if (e.target && e.target.tagName === "VIDEO") { return; }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      });

      // arraste / swipe
      root.addEventListener("pointerdown", function (e) {
        // não interpreta como arraste quando o usuário mexe nos controles do vídeo
        if (e.target && e.target.tagName === "VIDEO") { startX = null; return; }
        startX = e.clientX; dragged = false;
      });
      window.addEventListener("pointermove", function (e) {
        if (startX !== null && Math.abs(e.clientX - startX) > 8) { dragged = true; }
      });
      window.addEventListener("pointerup", function (e) {
        if (startX === null) { return; }
        var dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 50) { go(dx < 0 ? 1 : -1); }
      });

      var rt;
      window.addEventListener("resize", function () {
        clearTimeout(rt);
        rt = setTimeout(function () { measure(); layout(); }, 150);
      });

      // Primeiro posicionamento instantâneo (sem "fly-in" no carregamento);
      // depois religa a transição para as navegações animarem.
      items.forEach(resetVideo); // todos começam sem controles nativos, com o botão de play
      items.forEach(function (it) { it.style.transition = "none"; });
      measure();
      layout();
      void root.offsetWidth; // força reflow
      items.forEach(function (it) { it.style.transition = ""; });
    })();
  }
})();
