"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);


// Décalages déterministes pour la convergence des lettres (« Rendez-vous le 25 décembre »)
const SCATTER_OFFSETS = [
  { x: -38, y: -42, r: -18 },
  { x: 24, y: -56, r: 14 },
  { x: -18, y: 46, r: -12 },
  { x: 42, y: -28, r: 20 },
  { x: -30, y: 38, r: -15 },
  { x: 16, y: -48, r: 11 },
  { x: -44, y: 22, r: -22 },
  { x: 34, y: 44, r: 16 },
  { x: -22, y: -36, r: -9 },
  { x: 28, y: 32, r: 18 },
];

/**
 * Orchestre le StoryScroll sous le hero avec Lenis + GSAP ScrollTrigger,
 * inspiré de la grammaire d'animation de référence (lignes qui s'étendent,
 * losange rotatif, parallaxe croisée, chemin courbe + playhead losange,
 * compteur odomètre, cartes empilées épinglées, lettres dispersées qui convergent,
 * bandes verticales en masque et grand zoom vers l'épilogue/footer).
 */
export function StoryScroll() {
  useEffect(() => {
    // Voile sous l'en-tête fixe : actif seulement une fois le hero dépassé,
    // pour que le hero reste strictement inchangé.
    const storyFlowEl = document.getElementById("story-flow");
    let veilRaf = 0;
    const updateVeil = () => {
      veilRaf = 0;
      if (!storyFlowEl) return;
      const past = storyFlowEl.getBoundingClientRect().top < 88;
      document.body.classList.toggle("past-hero", past);
    };
    const onVeilScroll = () => {
      if (!veilRaf) veilRaf = window.requestAnimationFrame(updateVeil);
    };
    updateVeil();
    window.addEventListener("scroll", onVeilScroll, { passive: true });
    window.addEventListener("resize", onVeilScroll, { passive: true });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const removeVeil = () => {
      if (veilRaf) window.cancelAnimationFrame(veilRaf);
      window.removeEventListener("scroll", onVeilScroll);
      window.removeEventListener("resize", onVeilScroll);
      document.body.classList.remove("past-hero");
    };

    if (reduced) {
      document.documentElement.classList.add("reduced-motion");
      return removeVeil;
    }

    const datesSection = document.getElementById("dates");
    if (datesSection) {
      datesSection.classList.add("gsap-dates-pinned");
    }

    // 1. Lenis smooth scroll synchronisé avec GSAP ScrollTrigger
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Ancres douces (#accueil, #defi, #dates, #resultats, #inscription)
    const onAnchorClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!target) return;
      const hash = target.getAttribute("href");
      if (!hash || hash === "#") return;
      const dest = document.querySelector<HTMLElement>(hash);
      if (!dest) return;
      event.preventDefault();
      lenis.scrollTo(dest, { offset: 0, duration: 1.25 });
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }
    };
    document.addEventListener("click", onAnchorClick);

    const ctx = gsap.context(() => {
      // Lignes horizontales qui s'étendent depuis le centre ou de gauche à droite
      // Petits losanges glacés qui tournent en continu au scroll (référence 00:27–00:34)
      gsap.utils.toArray<HTMLElement>("[data-anim='spin-diamond']").forEach((el) => {
        gsap.to(el, {
          rotation: 360,
          ease: "none",
          scrollTrigger: {
            trigger: el.closest("section") || el,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      });

      // --- CHAPITRE 01 : LE DÉFI ---
      const ch1Head = document.querySelector<HTMLElement>("[data-anim='ch1-head']");
      if (ch1Head) {
        gsap.fromTo(
          ch1Head.children,
          { y: 42, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ch1Head,
              start: "top 82%",
              toggleActions: "play none none reverse",
            },
          },
        );
      }

      const ch1Rail = document.querySelector<HTMLElement>("[data-anim='ch1-rail']");
      const ch1List = document.querySelector<HTMLElement>("[data-anim='ch1-list']");
      if (ch1Rail && ch1List) {
        gsap.fromTo(
          ch1Rail,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: ch1List,
              start: "top 78%",
              end: "bottom 65%",
              scrub: 0.4,
            },
          },
        );
      }

      gsap.utils.toArray<HTMLElement>("[data-anim='rule-item']").forEach((item, index) => {
        const card = item.querySelector<HTMLElement>("[data-anim='rule-card']");
        const dot = item.querySelector<HTMLElement>("[data-anim='rule-dot']");
        if (card) {
          gsap.fromTo(
            card,
            { x: index % 2 === 0 ? 48 : -36, y: 42, opacity: 0, scale: 0.93 },
            {
              x: 0,
              y: 0,
              opacity: 1,
              scale: 1,
              ease: "power2.out",
              scrollTrigger: {
                trigger: item,
                start: "top 92%",
                end: "top 58%",
                scrub: 0.65,
              },
            },
          );
        }
        if (dot) {
          gsap.fromTo(
            dot,
            { scale: 0, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              ease: "back.out(2)",
              scrollTrigger: {
                trigger: item,
                start: "top 86%",
                end: "top 64%",
                scrub: 0.5,
              },
            },
          );
        }
      });

      gsap.utils.toArray<HTMLElement>("[data-anim='rule-line']").forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: line,
              start: "top 92%",
              end: "top 60%",
              scrub: 0.5,
            },
          },
        );
      });

      // --- CHAPITRE 02 : MANIFESTE ---
      // Épinglé : la ligne 1 monte doucement par masque, pause de scroll, puis la ligne 2 monte.
      // Aucun flou : les deux lignes restent nettes et pleinement opaques une fois affichées.
      const manifesto = document.querySelector<HTMLElement>("[data-anim='manifesto']");
      if (manifesto) {
        const line1 = manifesto.querySelector<HTMLElement>("[data-anim='manifesto-line-1']");
        const line2 = manifesto.querySelector<HTMLElement>("[data-anim='manifesto-line-2']");

        if (line1) gsap.set(line1, { yPercent: 115, autoAlpha: 1, filter: "none" });
        if (line2) gsap.set(line2, { yPercent: 115, autoAlpha: 1, filter: "none" });

        const mm = gsap.timeline({
          scrollTrigger: {
            trigger: manifesto,
            start: "top top",
            end: "+=220%",
            pin: true,
            scrub: 1,
            anticipatePin: 1,
          },
        });
        mm.to({}, { duration: 0.25 });
        if (line1) mm.to(line1, { yPercent: 0, duration: 1, ease: "power2.out" });
        // Pause de respiration : la ligne 1 reste seule, entièrement visible
        mm.to({}, { duration: 0.9 });
        if (line2) mm.to(line2, { yPercent: 0, duration: 1.1, ease: "power2.out" });
        // Maintien final : les deux lignes nettes et lisibles ensemble
        mm.to({}, { duration: 1 });
      }

      // --- CHAPITRE 03 : QUATRE JOURS, UNE HISTOIRE ---
      // Un seul panneau au centre à la fois (titre, puis 22, 23, 24, 25).
      // Au scroll, rythme posé et fluide : le panneau actif glisse visiblement vers la gauche
      // en s'effaçant pendant que le suivant arrive visiblement depuis la droite. Aucun flou.
      if (datesSection) {
        const panels = gsap.utils.toArray<HTMLElement>("[data-anim='dates-panel']", datesSection);

        if (panels.length === 5) {
          panels.forEach((panel, index) => {
            gsap.set(panel, {
              autoAlpha: index === 0 ? 1 : 0,
              xPercent: index === 0 ? 0 : 28,
              scale: index === 0 ? 1 : 0.94,
            });
          });

          const datesTl = gsap.timeline({
            scrollTrigger: {
              trigger: datesSection,
              start: "top top",
              end: "+=480%",
              pin: true,
              scrub: 1.35,
              anticipatePin: 1,
            },
          });

          for (let i = 0; i < panels.length - 1; i++) {
            // Pause de lecture confortable sur le panneau actif
            datesTl.to({}, { duration: 0.75 });
            // Sortie ample et lisible vers la gauche
            datesTl.to(panels[i], {
              autoAlpha: 0,
              xPercent: -28,
              scale: 0.94,
              duration: 1.1,
              ease: "power2.inOut",
            });
            // Entrée fluide du suivant depuis la droite (on voit l'un sortir et l'autre entrer)
            datesTl.to(
              panels[i + 1],
              {
                autoAlpha: 1,
                xPercent: 0,
                scale: 1,
                duration: 1.1,
                ease: "power2.out",
              },
              "-=0.65",
            );
          }

          // Maintien final sur le 25 décembre
          datesTl.to({}, { duration: 0.85 });
        }
      }

      // --- CHAPITRE 04 : RÉSULTATS & JURY ---
      // Lettres dispersées qui convergent vers « Rendez-vous le 25 décembre » (référence 00:44–00:48)
      const scatterChars = gsap.utils.toArray<HTMLElement>("[data-anim='scatter-char']");
      if (scatterChars.length > 0) {
        gsap.fromTo(
          scatterChars,
          {
            x: (i) => SCATTER_OFFSETS[i % SCATTER_OFFSETS.length].x,
            y: (i) => SCATTER_OFFSETS[i % SCATTER_OFFSETS.length].y,
            rotation: (i) => SCATTER_OFFSETS[i % SCATTER_OFFSETS.length].r,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            rotation: 0,
            opacity: 1,
            stagger: 0.015,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "[data-anim='scatter-title']",
              start: "top 90%",
              end: "top 52%",
              scrub: 0.65,
            },
          },
        );
      }

      const ch4Right = document.querySelector<HTMLElement>("[data-anim='ch4-right']");
      if (ch4Right) {
        gsap.fromTo(
          ch4Right,
          { x: 40, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: ch4Right,
              start: "top 88%",
              end: "top 56%",
              scrub: 0.6,
            },
          },
        );
      }

      // Bandes verticales en masque décalé (référence 00:54–01:02)
      const curtainStrips = gsap.utils.toArray<HTMLElement>("[data-anim='curtain-strip']");
      if (curtainStrips.length > 0) {
        gsap.fromTo(
          curtainStrips,
          { scaleY: 0, opacity: 0 },
          {
            scaleY: 1,
            opacity: 1,
            stagger: 0.08,
            ease: "power2.out",
            scrollTrigger: {
              trigger: "[data-anim='criteria-wrap']",
              start: "top 88%",
              end: "top 52%",
              scrub: 0.6,
            },
          },
        );
      }

      const criteriaCards = gsap.utils.toArray<HTMLElement>("[data-anim='criterion-card']");
      if (criteriaCards.length > 0) {
        gsap.fromTo(
          criteriaCards,
          { y: 70, opacity: 0, scale: 0.92, rotation: (i) => (i % 2 === 0 ? -1.4 : 1.4) },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            rotation: 0,
            stagger: 0.14,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "[data-anim='criteria-grid']",
              start: "top 90%",
              end: "top 52%",
              scrub: 0.65,
            },
          },
        );

        criteriaCards.forEach((card) => {
          const num = card.querySelector<HTMLElement>(".criterion-index");
          if (num) {
            gsap.fromTo(
              num,
              { y: 20 },
              {
                y: -16,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              },
            );
          }
        });
      }

      const criteriaNote = document.querySelector<HTMLElement>("[data-anim='criteria-note']");
      if (criteriaNote) {
        gsap.fromTo(
          criteriaNote,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: "power2.out",
            scrollTrigger: {
              trigger: criteriaNote,
              start: "top 92%",
              toggleActions: "play none none reverse",
            },
          },
        );
      }

      // --- ÉPILOGUE : GRAND ZOOM DEPUIS LE BAS VERS LE FOOTER (référence 01:03–01:11) ---
      const juryTitle = document.querySelector<HTMLElement>("[data-anim='jury-title']");
      if (juryTitle) {
        gsap.fromTo(
          juryTitle,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: juryTitle,
              start: "top 90%",
              end: "top 55%",
              scrub: 0.7,
            },
          },
        );
      }

      // --- CHAPITRE 05 : FAQ ---
      const faqList = document.querySelector<HTMLElement>("[data-anim='faq-list']");
      const faqItemsEls = gsap.utils.toArray<HTMLElement>("[data-anim='faq-item']");
      if (faqList && faqItemsEls.length) {
        gsap.fromTo(
          faqItemsEls,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: "power2.out",
            scrollTrigger: {
              trigger: faqList,
              start: "top 84%",
              toggleActions: "play none none reverse",
            },
          },
        );
      }

      const finale = document.querySelector<HTMLElement>("[data-anim='finale-card']");
      if (finale) {
        gsap.fromTo(
          finale,
          { y: 96, scale: 0.84, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: finale,
              start: "top 95%",
              end: "top 48%",
              scrub: 0.7,
            },
          },
        );
      }
    });

    ScrollTrigger.refresh();

    return () => {
      removeVeil();
      document.removeEventListener("click", onAnchorClick);
      ctx.revert();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      if (datesSection) {
        datesSection.classList.remove("gsap-dates-pinned");
      }
    };
  }, []);

  return null;
}
