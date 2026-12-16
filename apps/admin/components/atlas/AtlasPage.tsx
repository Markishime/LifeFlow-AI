"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Copy,
  Move,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { GeistMono, GeistSans, instrumentSerif } from "../../app/fonts";
import { useSession } from "../../lib/use-session";
import {
  ACCENT,
  BRAND,
  DOCUMENTS,
  EMAIL,
  PLATE_NAMES,
  PRACTICE,
  ROLE,
  TRACE,
  WORKFLOWS,
  pad,
} from "./data";
import { cellAt, centreOn, glideTo } from "./Globe";
import { loadFonts, paintAtlas, setFonts } from "./painter";
import { S, measure, on, updateProgress, type Cell } from "./state";
import { useFitText } from "./useFitText";
import { ManilaClock } from "./ManilaClock";
import { PlateCanvas } from "./PlateCanvas";
import { ContactSheetStandIn } from "./ContactSheetStandIn";
import { FlatGridSection } from "./FlatGridSection";
import { ProjectDialog } from "./ProjectDialog";

gsap.registerPlugin(ScrollTrigger, SplitText);

if (typeof window !== "undefined") {
  void import("./Globe");
}

const Globe = dynamic(() => import("./Globe"), { ssr: false });

const DAY_BG = [230, 224, 211] as const; // #E6E0D3
const NIGHT_BG = [11, 10, 9] as const; // #0B0A09
const DAY_FG = [14, 13, 11] as const; // #0E0D0B
const NIGHT_FG = [233, 228, 216] as const; // #E9E4D8
const DAY_MUTED = [111, 105, 93] as const; // #6F695D
const NIGHT_MUTED = [140, 134, 122] as const; // #8C867A

function mixRgb(a: readonly [number, number, number], b: readonly [number, number, number], t: number) {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function resetRootTheme() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--bg", "#E6E0D3");
  root.style.setProperty("--fg", "#0E0D0B");
  root.style.setProperty("--muted", "#6F695D");
}

export function AtlasPage() {
  const { session } = useSession();
  const destination = session ? "/console" : "/signup";

  const rootRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const loaderNumRef = useRef<HTMLSpanElement>(null);
  const navRoleRef = useRef<HTMLSpanElement>(null);
  const navBrandRef = useRef<HTMLSpanElement>(null);

  const heroStageRef = useRef<HTMLElement>(null);
  const heroNameRef = useRef<HTMLSpanElement>(null);
  const heroNameIntroRef = useRef<HTMLSpanElement>(null);
  const heroNameScrubRef = useRef<HTMLSpanElement>(null);
  const approachBlockRef = useRef<HTMLDivElement>(null);
  const approachLabelRef = useRef<HTMLParagraphElement>(null);
  const statementRef = useRef<HTMLParagraphElement>(null);

  const captionTitleRef = useRef<HTMLSpanElement>(null);
  const indexListRef = useRef<HTMLDivElement>(null);
  const practiceListRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<HTMLElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const footerNameRef = useRef<HTMLSpanElement>(null);
  const footerNameScrubRef = useRef<HTMLSpanElement>(null);

  const tagRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstPlateRef = useRef<HTMLDivElement>(null);
  const backBtnRef = useRef<HTMLButtonElement>(null);

  const lenisRef = useRef<Lenis | null>(null);
  const switchedRef = useRef(false);
  const closingRef = useRef(false);
  const centreCellRef = useRef<Cell>({ I: 0, J: 0 });

  const [atlasCanvas, setAtlasCanvas] = useState<HTMLCanvasElement | null>(null);
  const [atlasVersion, setAtlasVersion] = useState(0);
  const [fontReady, setFontReady] = useState(0);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });

  const [centreProject, setCentreProject] = useState(0);
  const [hoverProject, setHoverProject] = useState(-1);
  const [hoveredIndexRow, setHoveredIndexRow] = useState<number | null>(null);
  const [activeProject, setActiveProject] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  // Split brand name on phones (< 640px) when longer than 7 chars
  const isNarrowHero = viewport.w < 640 && BRAND.length > 7;
  const heroDisplayText = useMemo(() => {
    if (!isNarrowHero) return BRAND;
    const space = BRAND.indexOf(" ");
    return space > 0 ? `${BRAND.slice(0, space)}\n${BRAND.slice(space + 1)}` : BRAND;
  }, [isNarrowHero]);

  useFitText(heroNameRef, [heroDisplayText, viewport.w, viewport.h, fontReady], {
    min: 36,
    max: Math.round(viewport.h * (isNarrowHero ? 0.19 : 0.34)),
  });

  useFitText(footerNameRef, [viewport.w, viewport.h, fontReady], {
    min: 32,
    max: Math.round(viewport.h * 0.3),
  });

  // Viewport + WebGL2 + prefers-reduced-motion + font & progressive atlas painting
  useLayoutEffect(() => {
    setFonts({
      serif: instrumentSerif.style.fontFamily,
      sans: GeistSans.style.fontFamily,
      mono: GeistMono.style.fontFamily,
    });

    const updateSize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      measure();
    };
    updateSize();

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncReduced = () => {
      S.reduced = mq.matches;
      setReduced(mq.matches);
      if (mq.matches) {
        S.intro = 1;
        S.deal = 1;
        S.theme = 0;
        resetRootTheme();
      }
    };
    syncReduced();
    mq.addEventListener("change", syncReduced);

    let webglOk = false;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("webgl") === "0") {
        webglOk = false;
      } else {
        const probe = document.createElement("canvas");
        webglOk = !!probe.getContext("webgl2");
      }
    } catch {
      webglOk = false;
    }
    setHasWebGL(webglOk);

    let cancelled = false;
    const canvas = document.createElement("canvas");
    const cellPx = window.innerWidth < 768 ? 256 : 384;
    canvas.width = cellPx * 8;
    canvas.height = Math.round(cellPx * 1.25) * 6;
    if (webglOk) setAtlasCanvas(canvas);

    void (async () => {
      await loadFonts();
      if (cancelled) return;
      setFontReady((v) => v + 1);
      requestAnimationFrame(() => {
        measure();
        ScrollTrigger.refresh();
      });
      if (webglOk) {
        await paintAtlas(canvas, cellPx, ACCENT, () => {
          if (!cancelled) setAtlasVersion((v) => v + 1);
        });
      }
    })();

    window.addEventListener("resize", updateSize);
    return () => {
      cancelled = true;
      mq.removeEventListener("change", syncReduced);
      window.removeEventListener("resize", updateSize);
      S.paused = false;
      S.open = 0;
      S.openCell = null;
      S.focus = -1;
      resetRootTheme();
    };
  }, []);

  // Scene events: centre caption card & hover tag
  useEffect(() => {
    const offCentre = on("centre", (proj, cell) => {
      centreCellRef.current = cell;
      setCentreProject((prev) => (prev === proj ? prev : proj));
    });
    const offHover = on("hover", (proj) => {
      setHoverProject(proj);
    });
    return () => {
      offCentre();
      offHover();
    };
  }, []);

  // Re-enter caption card title from below whenever centreProject changes
  const firstCaptionRender = useRef(true);
  useEffect(() => {
    if (firstCaptionRender.current) {
      firstCaptionRender.current = false;
      return;
    }
    if (S.reduced || !captionTitleRef.current) return;
    gsap.fromTo(
      captionTitleRef.current,
      { yPercent: 105 },
      { yPercent: 0, duration: 0.7, ease: "expo.out", overwrite: true },
    );
  }, [centreProject]);

  // Open project dialog with 3D flight into plate
  const openFromPlate = useCallback((project: number, cell: Cell) => {
    if (closingRef.current) return;
    lenisRef.current?.stop();
    switchedRef.current = false;
    setHoverProject(-1);

    if (S.reduced) {
      S.open = 0;
      S.openCell = null;
      setActiveProject(project);
      requestAnimationFrame(() => {
        if (dialogRef.current) gsap.set(dialogRef.current, { autoAlpha: 1 });
        S.paused = true;
        backBtnRef.current?.focus({ preventScroll: true });
      });
      return;
    }

    setActiveProject(project);
    requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      const plateEl = firstPlateRef.current;
      if (!dialog || !plateEl) return;

      dialog.scrollTop = 0;
      gsap.set(dialog, { autoAlpha: 0 });
      const texts = dialog.querySelectorAll<HTMLElement>("[data-dialog-text]");
      gsap.set(texts, { opacity: 0, y: 22 });

      const r = plateEl.getBoundingClientRect();
      S.openCell = cell;
      S.openRect = { x: r.left, y: r.top, w: Math.max(1, r.width), h: Math.max(1, r.height) };
      S.paused = false;
      centreOn(cell);

      const tl = gsap.timeline();
      tl.to(S, { open: 1, duration: 1.0, ease: "expo.inOut" }, 0);
      tl.to(dialog, { autoAlpha: 1, duration: 0.35, ease: "power2.out" }, 0.76);
      tl.to(
        texts,
        { opacity: 1, y: 0, duration: 0.8, ease: "expo.out", stagger: 0.07 },
        0.86,
      );
      tl.call(
        () => {
          S.paused = true;
          backBtnRef.current?.focus({ preventScroll: true });
        },
        [],
        1.12,
      );
    });
  }, []);

  // Open project dialog directly (from Index or Flat Grid — fade only, no flight)
  const openDirect = useCallback((project: number) => {
    if (closingRef.current) return;
    lenisRef.current?.stop();
    switchedRef.current = true;
    S.open = 0;
    S.openCell = null;
    setHoverProject(-1);
    setActiveProject(project);

    requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      dialog.scrollTop = 0;

      if (S.reduced) {
        gsap.set(dialog, { autoAlpha: 1 });
        S.paused = true;
        backBtnRef.current?.focus({ preventScroll: true });
        return;
      }

      const texts = dialog.querySelectorAll<HTMLElement>("[data-dialog-text]");
      gsap.set(dialog, { autoAlpha: 0 });
      gsap.set(texts, { opacity: 0, y: 22 });

      const tl = gsap.timeline();
      tl.to(dialog, { autoAlpha: 1, duration: 0.35, ease: "power2.out" }, 0);
      tl.to(
        texts,
        { opacity: 1, y: 0, duration: 0.8, ease: "expo.out", stagger: 0.07 },
        0.1,
      );
      tl.call(
        () => {
          S.paused = true;
          backBtnRef.current?.focus({ preventScroll: true });
        },
        [],
        0.36,
      );
    });
  }, []);

  // Listen to scene `pick` event
  useEffect(() => {
    const offPick = on("pick", (proj, cell) => {
      openFromPlate(proj, cell);
    });
    return () => offPick();
  }, [openFromPlate]);

  // Next / Previous inside dialog
  const navigateDialog = useCallback((delta: -1 | 1) => {
    switchedRef.current = true;
    S.open = 0;
    S.openCell = null;
    setActiveProject((curr) => {
      if (curr === null) return null;
      return (curr + delta + WORKFLOWS.length) % WORKFLOWS.length;
    });

    requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      dialog.scrollTop = 0;
      if (S.reduced) return;
      const steps = dialog.querySelectorAll<HTMLElement>("[data-dialog-step]");
      gsap.fromTo(
        steps,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.05, overwrite: true },
      );
    });
  }, []);

  // Close dialog (flies back if not switched, fades out otherwise)
  const closeDialog = useCallback(() => {
    if (closingRef.current) return;
    const dialog = dialogRef.current;
    if (!dialog) {
      setActiveProject(null);
      lenisRef.current?.start();
      return;
    }

    closingRef.current = true;
    S.paused = false;

    if (S.reduced) {
      S.open = 0;
      S.openCell = null;
      closingRef.current = false;
      setActiveProject(null);
      return;
    }

    const shouldFlyBack = !switchedRef.current && S.open > 0 && hasWebGL;
    gsap.to(dialog, {
      autoAlpha: 0,
      duration: 0.3,
      ease: "power2.in",
      onComplete: () => {
        if (!shouldFlyBack) {
          S.open = 0;
          S.openCell = null;
          closingRef.current = false;
          setActiveProject(null);
          lenisRef.current?.start();
        }
      },
    });

    if (shouldFlyBack) {
      gsap.to(S, {
        open: 0,
        duration: 0.9,
        ease: "expo.inOut",
        onComplete: () => {
          S.openCell = null;
          closingRef.current = false;
          setActiveProject(null);
          lenisRef.current?.start();
        },
      });
    }
  }, [hasWebGL]);

  // Intro choreography, Lenis + GSAP ticker, ScrollTriggers, SplitText reveals & pointer tag loop
  useLayoutEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      S.reduced = true;
      S.intro = 1;
      S.deal = 1;
      return;
    }

    const ctx = gsap.context(() => {
      // ---- 1. Initial hidden states for Intro
      const navItems = gsap.utils.toArray<HTMLElement>("[data-nav-item]");
      const heroMetas = gsap.utils.toArray<HTMLElement>("[data-hero-meta]");
      gsap.set(navItems, { opacity: 0, y: -10 });
      gsap.set(heroMetas, { opacity: 0, y: 14 });
      if (heroNameIntroRef.current) gsap.set(heroNameIntroRef.current, { yPercent: 112 });
      if (navBrandRef.current) gsap.set(navBrandRef.current, { yPercent: 110 });
      if (navRoleRef.current) gsap.set(navRoleRef.current, { yPercent: 0 });
      if (approachBlockRef.current) gsap.set(approachBlockRef.current, { autoAlpha: 0 });

      S.intro = 0;
      S.deal = 0;

      // Loader counter 00 -> 48 in 0.6s (power1.in)
      const counter = { n: 0 };
      gsap.to(counter, {
        n: 48,
        duration: 0.6,
        ease: "power1.in",
        onUpdate: () => {
          if (loaderNumRef.current) {
            loaderNumRef.current.textContent = pad(Math.round(counter.n));
          }
        },
      });

      let introStarted = false;
      let minElapsed = false;
      let sceneReady = !hasWebGL;

      const runIntro = () => {
        if (introStarted) return;
        introStarted = true;
        measure();

        const tl = gsap.timeline();
        if (loaderRef.current) {
          tl.to(
            loaderRef.current,
            {
              opacity: 0,
              y: -12,
              duration: 0.35,
              ease: "power2.in",
              onComplete: () => {
                if (loaderRef.current) loaderRef.current.style.display = "none";
              },
            },
            0,
          );
        }
        tl.to(S, { intro: 1, duration: 1.9, ease: "power3.out" }, 0);
        tl.to(S, { deal: 1, duration: 1.3, ease: "power1.out" }, 0);
        if (heroNameIntroRef.current) {
          tl.to(
            heroNameIntroRef.current,
            { yPercent: 0, duration: 1.3, ease: "power4.out" },
            0.2,
          );
        }
        tl.to(
          navItems,
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.06 },
          0.8,
        );
        tl.to(
          heroMetas,
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.07 },
          0.95,
        );
      };

      const checkStart = () => {
        if (minElapsed && sceneReady) runIntro();
      };

      const minTimer = window.setTimeout(() => {
        minElapsed = true;
        checkStart();
      }, 600);

      const maxTimer = window.setTimeout(() => {
        runIntro();
      }, 1000);

      const offReady = on("ready", () => {
        sceneReady = true;
        checkStart();
      });

      // ---- 2. Smooth scroll (Lenis driven by gsap.ticker) + Theme interpolation + Nav swap + Pointer Tag
      const lenis = new Lenis({
        lerp: 0.11,
        anchors: true,
        autoRaf: false,
      });
      lenisRef.current = lenis;
      gsap.ticker.lagSmoothing(0);

      let navSwapped = false;
      let lastTheme = -1;
      const tagPos = { x: 0, y: 0, init: false };

      const onTick = (time: number) => {
        lenis.raf(time * 1000);
        ScrollTrigger.update();
        updateProgress();

        // Day -> Night RGB interpolation on :root
        if (Math.abs(S.theme - lastTheme) > 0.0005) {
          lastTheme = S.theme;
          const root = document.documentElement;
          root.style.setProperty("--bg", mixRgb(DAY_BG, NIGHT_BG, S.theme));
          root.style.setProperty("--fg", mixRgb(DAY_FG, NIGHT_FG, S.theme));
          root.style.setProperty("--muted", mixRgb(DAY_MUTED, NIGHT_MUTED, S.theme));
        }

        // Nav role / brand swap at 30% of viewport height
        const shouldSwap = window.scrollY > window.innerHeight * 0.3;
        if (shouldSwap !== navSwapped) {
          navSwapped = shouldSwap;
          if (navRoleRef.current && navBrandRef.current) {
            gsap.to(navRoleRef.current, {
              yPercent: shouldSwap ? -110 : 0,
              duration: 0.7,
              ease: "expo.out",
              overwrite: true,
            });
            gsap.to(navBrandRef.current, {
              yPercent: shouldSwap ? 0 : 110,
              duration: 0.7,
              ease: "expo.out",
              overwrite: true,
            });
          }
        }

        // Pointer tag smoothing (+18, +20 px, closing 25% of distance each frame)
        if (tagRef.current && S.mouse.has) {
          const tx = S.mouse.x + 18;
          const ty = S.mouse.y + 20;
          if (!tagPos.init) {
            tagPos.x = tx;
            tagPos.y = ty;
            tagPos.init = true;
          } else {
            tagPos.x += (tx - tagPos.x) * 0.25;
            tagPos.y += (ty - tagPos.y) * 0.25;
          }
          tagRef.current.style.transform = `translate3d(${tagPos.x.toFixed(1)}px, ${tagPos.y.toFixed(1)}px, 0)`;
        }
      };

      gsap.ticker.add(onTick);

      // ---- 3. Scroll Moment 1: Pinned Hero timeline (normalized length 1)
      let statementSplit: SplitText | null = null;
      if (heroStageRef.current && statementRef.current) {
        statementSplit = SplitText.create(statementRef.current, { type: "words" });
        gsap.set(statementSplit.words, { opacity: 0.13 });
        if (approachLabelRef.current) gsap.set(approachLabelRef.current, { opacity: 0, y: 14 });

        const heroScrubs = gsap.utils.toArray<HTMLElement>("[data-hero-scrub]");
        const heroTl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: heroStageRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        });

        if (heroNameScrubRef.current) {
          heroTl.to(
            heroNameScrubRef.current,
            { yPercent: -116, duration: 0.2, ease: "power2.in" },
            0.02,
          );
        }
        heroTl.to(
          heroScrubs,
          { opacity: 0, y: -12, duration: 0.105, stagger: 0.015 },
          0.02,
        );
        if (approachBlockRef.current) {
          heroTl.to(approachBlockRef.current, { autoAlpha: 1, duration: 0.05 }, 0.19);
        }
        if (approachLabelRef.current) {
          heroTl.to(
            approachLabelRef.current,
            { opacity: 1, y: 0, duration: 0.05, ease: "power2.out" },
            0.19,
          );
        }
        heroTl.to(
          statementSplit.words,
          {
            opacity: 1,
            duration: 0.09,
            stagger: { amount: 0.54 },
            ease: "none",
          },
          0.24,
        );
        heroTl.set({}, {}, 1);
      }

      // ---- 4. Scroll Moment 4: Marquee clients/documents line
      if (recognitionRef.current && marqueeRef.current) {
        gsap.fromTo(
          marqueeRef.current,
          { xPercent: 2 },
          {
            xPercent: -42,
            ease: "none",
            scrollTrigger: {
              trigger: recognitionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }

      // ---- 5. Scroll Moment 5: Footer wordmark rise
      if (footerRef.current && footerNameScrubRef.current) {
        gsap.fromTo(
          footerNameScrubRef.current,
          { yPercent: 70 },
          {
            yPercent: 0,
            ease: "none",
            scrollTrigger: {
              trigger: footerRef.current,
              start: "top bottom",
              end: "bottom bottom",
              scrub: true,
            },
          },
        );
      }

      // ---- 6. Once-reveals: SplitText line masks, ledes, index rows, practice rules & names
      const lineSplits: SplitText[] = [];
      const splitTargets = gsap.utils.toArray<HTMLElement>("[data-split-reveal]");
      splitTargets.forEach((el) => {
        const sp = SplitText.create(el, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit(self) {
            self.masks.forEach((m) => {
              const maskEl = m as HTMLElement;
              maskEl.style.paddingBottom = "0.14em";
              maskEl.style.marginBottom = "-0.14em";
            });
            return gsap.from(self.lines, {
              yPercent: 110,
              duration: 0.95,
              ease: "expo.out",
              stagger: 0.09,
              scrollTrigger: {
                trigger: el,
                start: "top 90%",
                toggleActions: "play none none none",
              },
            });
          },
        });
        lineSplits.push(sp);
      });

      gsap.utils.toArray<HTMLElement>("[data-fade-up]").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: "power3.out",
            clearProps: "opacity,transform",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              toggleActions: "play none none none",
            },
          },
        );
      });

      const indexList = indexListRef.current;
      if (indexList) {
        const rows = indexList.querySelectorAll<HTMLElement>(".index-row");
        const idxTl = gsap.timeline({
          scrollTrigger: {
            trigger: indexList,
            start: "top 95%",
            toggleActions: "play none none none",
          },
        });
        idxTl.fromTo(
          indexList,
          { opacity: 0 },
          { opacity: 1, duration: 0.6, ease: "power3.out", clearProps: "opacity" },
          0,
        );
        idxTl.fromTo(
          rows,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.03,
            clearProps: "opacity,transform",
          },
          0,
        );
      }

      const practiceList = practiceListRef.current;
      if (practiceList) {
        const rules = practiceList.querySelectorAll<HTMLElement>(".practice-rule");
        const names = practiceList.querySelectorAll<HTMLElement>(".practice-name");
        const pracTl = gsap.timeline({
          scrollTrigger: {
            trigger: practiceList,
            start: "top 90%",
            toggleActions: "play none none none",
          },
        });
        pracTl.fromTo(
          rules,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "left center",
            duration: 1.1,
            ease: "expo.out",
            stagger: 0.1,
            clearProps: "transform",
          },
          0,
        );
        pracTl.fromTo(
          names,
          { yPercent: 50, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.9,
            ease: "expo.out",
            stagger: 0.1,
            clearProps: "opacity,transform",
          },
          0,
        );
      }

      measure();
      ScrollTrigger.refresh();

      return () => {
        window.clearTimeout(minTimer);
        window.clearTimeout(maxTimer);
        offReady();
        gsap.ticker.remove(onTick);
        lenis.destroy();
        lenisRef.current = null;
        statementSplit?.revert();
        lineSplits.forEach((s) => s.revert());
      };
    }, rootRef);

    return () => ctx.revert();
  }, [hasWebGL]);

  // Index hover handlers driving the globe
  const handleIndexEnter = (idx: number) => {
    setHoveredIndexRow(idx);
    S.focus = idx;
    if (!S.reduced) glideTo(idx);
  };

  const handleIndexLeave = () => {
    setHoveredIndexRow(null);
    S.focus = -1;
  };

  // Copy email address handler
  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  // Open current centre plate from Selected Work caption card
  const handleOpenCentre = () => {
    const cx = S.user.x + S.scroll.x;
    const cy = S.user.y + S.scroll.y;
    const found = cellAt(cx, cy);
    const cell = found ? { I: found.I, J: found.J } : centreCellRef.current;
    openFromPlate(centreProject, cell);
  };

  const cw = WORKFLOWS[centreProject] ?? WORKFLOWS[0];
  const hw = hoverProject >= 0 ? WORKFLOWS[hoverProject] : null;
  const showTag = !reduced && hw !== null && activeProject === null && S.open === 0;
  const showWall = hasWebGL && !reduced;

  return (
    <div ref={rootRef} className={`atlas-root ${reduced ? "is-reduced" : ""}`}>
      {/* Loader (fixed at centre during first 0.6s) */}
      {!reduced && (
        <div ref={loaderRef} className="atlas-loader" aria-live="polite">
          <span className="atlas-label tabular-nums">
            Laying out <span ref={loaderNumRef}>00</span> / 48 plates
          </span>
        </div>
      )}

      {/* Pointer tag */}
      {!reduced && (
        <div
          ref={tagRef}
          className={`pointer-tag ${showTag ? "is-visible" : ""}`}
          aria-hidden="true"
        >
          <span className="pointer-tag-dot" />
          {hw && (
            <>
              <span className="tabular-nums">
                {pad(hw.n)} — {hw.title}
              </span>
              <span className="pointer-tag-sub">
                {hw.area} · {hw.cadence}
              </span>
            </>
          )}
        </div>
      )}

      {/* Fixed Navigation (z-index 30, mix-blend-mode: difference) */}
      <header className="atlas-nav">
        <a href="#top" data-nav-item className="atlas-nav-home" aria-label={`${BRAND} — back to top`}>
          <span className="atlas-nav-slot">
            {!reduced && (
              <span ref={navRoleRef} className="atlas-label nav-slot-role">
                {ROLE}
              </span>
            )}
            <span
              ref={navBrandRef}
              className={`nav-slot-brand ${reduced ? "is-static" : ""}`}
            >
              {BRAND}
            </span>
          </span>
        </a>

        <nav className="atlas-nav-links" aria-label="Primary">
          <a href="#work" data-nav-item className="atlas-nav-link hide-mobile">
            <span>Workflows</span>
          </a>
          <a href="#index" data-nav-item className="atlas-nav-link">
            <span>Index (16)</span>
          </a>
          <a href="#practice" data-nav-item className="atlas-nav-link hide-mobile">
            <span>Practice</span>
          </a>
          <a href="#contact" data-nav-item className="atlas-nav-link">
            <span>Contact</span>
          </a>
          <Link href={session ? "/console" : "/login"} data-nav-item className="atlas-nav-link hide-mobile">
            <span>{session ? "Console" : "Sign in"}</span>
          </Link>
          <div data-nav-item className="hide-mobile">
            <ManilaClock withDot />
          </div>
        </nav>
      </header>

      {/* Layer 1: The WebGL Canvas (fixed behind content, over the hero name; absolute 100vh under reduced motion) */}
      {hasWebGL && atlasCanvas && (
        <div
          className={`atlas-canvas-layer ${reduced ? "is-reduced-canvas" : ""}`}
          aria-hidden="true"
        >
          <Globe atlas={atlasCanvas} version={atlasVersion} />
        </div>
      )}

      <main id="main">
        {/* ============================================================
            5.3 & 5.4 HERO STAGE (200vh normal, 100vh reduced motion)
            NOTE: No z-index on section#top so child sticky layers sit at z-index 0 (under canvas)
            and z-index 2 (over canvas) in the root stacking context!
        ============================================================ */}
        <section
          id="top"
          ref={heroStageRef}
          className={`atlas-stage hero-stage ${reduced ? "is-reduced-stage" : ""}`}
          aria-labelledby="hero-brand-heading"
        >
          {/* Sticky layer 0: under the WebGL canvas */}
          <div className="atlas-sticky hero-layer-under">
            <h1 id="hero-brand-heading" className="hero-name-heading">
              <span className="hero-name-mask">
                <span ref={heroNameScrubRef} className="hero-name-scrub">
                  <span ref={heroNameIntroRef} className="hero-name-intro">
                    <span ref={heroNameRef} className="hero-name-fit">
                      {heroDisplayText}
                    </span>
                  </span>
                </span>
              </span>
            </h1>

            <div className="hero-subrow atlas-grid">
              <div className="hero-lede-col" data-hero-scrub>
                <p data-hero-meta className="atlas-lede">
                  Everyday documents, bills and obligations turned into reviewable tasks and persistent reminders. Built in Manila.
                </p>
              </div>
              <div className="hero-counts-col" data-hero-scrub>
                <p data-hero-meta className="atlas-label tabular-nums">(16) workflows</p>
                <p data-hero-meta className="atlas-label tabular-nums">(48) plates</p>
                <p data-hero-meta className="atlas-label tabular-nums">Capture — Observe</p>
              </div>
            </div>

            {/* 5.4 Approach statement (pinned inside hero under normal motion) */}
            {!reduced && (
              <div ref={approachBlockRef} className="approach-pinned">
                <p ref={approachLabelRef} className="atlas-label">
                  01 — Approach
                </p>
                <p ref={statementRef} className="atlas-statement">
                  We read the paper, wait for review, and trace every step until clarity is the{" "}
                  <em>only thing left.</em>
                </p>
              </div>
            )}

            {/* Without WebGL: tilted 11 x 5 contact sheet dome stand-in */}
            {!hasWebGL && <ContactSheetStandIn fontReady={fontReady} />}
          </div>

          {/* Sticky layer 2: over the WebGL canvas */}
          {!reduced && (
            <div className="atlas-sticky hero-layer-over">
              <div className="hero-pills-bar">
                <div data-hero-scrub>
                  <span data-hero-meta className="atlas-pill">
                    <Move size={13} aria-hidden="true" />
                    <span>Drag the atlas</span>
                  </span>
                </div>
                <div data-hero-scrub>
                  <span data-hero-meta className="atlas-pill">
                    <span>Scroll</span>
                    <ArrowDown size={13} aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Under reduced motion, Approach is an ordinary section under the hero */}
        {reduced && (
          <section className="atlas-section reduced-approach-section" aria-labelledby="approach-reduced-label">
            <p id="approach-reduced-label" className="atlas-label atlas-muted">
              01 — Approach
            </p>
            <p className="atlas-statement">
              We read the paper, wait for review, and trace every step until clarity is the{" "}
              <em>only thing left.</em>
            </p>
          </section>
        )}

        {/* ============================================================
            5.5 SELECTED WORKFLOWS: THE WALL (200vh stage, or flat 16-card grid)
        ============================================================ */}
        {showWall ? (
          <section id="work" className="atlas-stage work-stage" aria-labelledby="work-pill-heading">
            <div className="atlas-sticky work-layer-over">
              <div className="work-content-box">
                <div>
                  <h2 id="work-pill-heading" className="atlas-pill">
                    02 — Selected workflows
                  </h2>
                </div>

                <div className="work-bottom-bar">
                  <div
                    className="work-caption-card"
                    data-ui="true"
                    aria-live="polite"
                  >
                    <div className="work-caption-meta">
                      <span className="atlas-label tabular-nums">
                        No. {pad(cw.n)} / 16
                      </span>
                      <span className="atlas-label work-caption-muted">
                        {cw.area} · {cw.cadence}
                      </span>
                    </div>

                    <div className="work-caption-title-clip">
                      <span ref={captionTitleRef} className="work-caption-title">
                        {cw.title}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenCentre}
                      className="atlas-text-btn work-open-btn"
                    >
                      <span>Open workflow</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="work-hint-pill atlas-pill">
                    <Move size={13} aria-hidden="true" />
                    <span>Drag in any direction · click a plate</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <FlatGridSection fontReady={fontReady} onSelect={openDirect} />
        )}

        {/* Layer 2 content sections (Night zone under reduced motion; live RGB theme under normal motion) */}
        <div className={`atlas-content-layer ${reduced ? "night-zone" : ""}`}>
          {/* ============================================================
              5.6 INDEX (16 workflows, night)
          ============================================================ */}
          <section id="index" className="atlas-section index-section" aria-labelledby="index-heading">
            <div className="atlas-grid">
              <div className="index-col">
                <p className="atlas-label atlas-muted">03 — Index</p>
                <h2 id="index-heading" data-split-reveal className="atlas-section-title index-title">
                  Sixteen workflows, <em>forty-eight</em> plates.
                </h2>

                <div className="index-header-row" aria-hidden="true">
                  <span className="atlas-label atlas-muted">No.</span>
                  <span className="atlas-label atlas-muted">Workflow</span>
                  <span className="atlas-label atlas-muted hide-mobile">Domain</span>
                  <span className="atlas-label atlas-muted">Cadence</span>
                  <span className="hide-mobile" />
                </div>

                <div
                  id="atlas-index-list"
                  ref={indexListRef}
                  className={`index-list ${hoveredIndexRow !== null ? "has-hover" : ""}`}
                  onMouseLeave={handleIndexLeave}
                >
                  {WORKFLOWS.map((w, idx) => {
                    const isActive = hoveredIndexRow === idx;
                    return (
                      <button
                        key={w.n}
                        type="button"
                        className={`index-row ${isActive ? "is-hovered" : ""}`}
                        aria-label={`Open ${w.title}, ${w.area}, ${w.cadence}`}
                        onMouseEnter={() => handleIndexEnter(idx)}
                        onFocus={() => handleIndexEnter(idx)}
                        onBlur={handleIndexLeave}
                        onClick={() => openDirect(idx)}
                      >
                        <span className="atlas-label atlas-muted tabular-nums">
                          {pad(w.n)}
                        </span>
                        <span className="index-row-title-wrap">
                          <span className="index-row-dot" aria-hidden="true" />
                          <span className="index-row-title">{w.title}</span>
                        </span>
                        <span className="atlas-label atlas-muted hide-mobile">
                          {w.area}
                        </span>
                        <span className="atlas-label atlas-muted index-row-cadence">
                          {w.cadence}
                        </span>
                        <span className="index-row-arrow hide-mobile" aria-hidden="true">
                          <ArrowUpRight size={14} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================
              5.7 PRACTICE (4 disciplines, one operations desk)
          ============================================================ */}
          <section id="practice" className="atlas-section practice-section" aria-labelledby="practice-heading">
            <div className="atlas-grid practice-head">
              <p className="atlas-label atlas-muted col-span-full">04 — Practice</p>
              <h2 id="practice-heading" data-split-reveal className="atlas-section-title practice-heading-col">
                Four disciplines, <em>one desk.</em>
              </h2>
              <p data-fade-up className="atlas-lede practice-lede-col">
                Manual administration remains useful without AI. Every inferred date or obligation waits for your review before any action runs.
              </p>
            </div>

            <div id="atlas-practice-list" ref={practiceListRef} className="practice-rows">
              {PRACTICE.map((row) => {
                const stripWorkflow = WORKFLOWS[row.strip];
                return (
                  <article key={row.count} className="practice-row">
                    <span className="practice-rule" aria-hidden="true" />
                    <span className="practice-wash" aria-hidden="true" />

                    <div className="practice-row-grid">
                      <span className="atlas-label atlas-muted practice-count tabular-nums">
                        {row.count}
                      </span>

                      <h3 className="practice-name">{row.name}</h3>

                      <div className="practice-strip">
                        {([0, 1, 2] as const).map((plateIdx) => (
                          <div key={plateIdx} className={`practice-strip-item strip-pos-${plateIdx}`}>
                            <PlateCanvas
                              project={row.strip}
                              plate={plateIdx}
                              width={140}
                              fontReady={fontReady}
                              label={`${stripWorkflow.title} — ${PLATE_NAMES[stripWorkflow.plates[plateIdx]]}`}
                            />
                          </div>
                        ))}
                      </div>

                      <p className="atlas-body practice-text">{row.text}</p>

                      <p className="atlas-label atlas-muted practice-services">
                        {row.services.join(" · ")}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* ============================================================
              5.8 RECOGNITION / OPERATIONAL TRACE & CONSOLE PRINCIPLE
          ============================================================ */}
          <section
            id="recognition"
            ref={recognitionRef}
            className="atlas-section recognition-section"
            aria-labelledby="trace-label"
          >
            <div className="atlas-grid">
              <div className="trace-left-col" data-fade-up>
                <p id="trace-label" className="atlas-label atlas-muted">
                  05 — Operational trace
                </p>

                <div className="trace-list">
                  {TRACE.map((item, idx) => {
                    const pw = WORKFLOWS[item.project];
                    return (
                      <div key={idx} className="trace-row">
                        <span className="atlas-label atlas-muted tabular-nums">
                          {item.when}
                        </span>
                        <button
                          type="button"
                          onClick={() => openDirect(item.project)}
                          className="trace-thumb-btn"
                          aria-label={`Inspect ${pw.title} workflow`}
                        >
                          <PlateCanvas
                            project={item.project}
                            plate={0}
                            width={120}
                            fontReady={fontReady}
                            label={`${pw.title} thumbnail plate`}
                          />
                        </button>
                        <div className="trace-prize-cell">
                          <span className="atlas-body trace-event">{item.event}</span>
                          <span className="atlas-label atlas-muted trace-rank">
                            {item.status}
                          </span>
                        </div>
                        <span className="atlas-label trace-project-name">
                          {pw.title}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="trace-right-col">
                <p className="atlas-label atlas-muted">Operations desk</p>
                <blockquote data-split-reveal className="atlas-quote">
                  “Show actual history, explain uncertainty plainly, and keep a human{" "}
                  <em>in the room.”</em>
                </blockquote>
                <p data-fade-up className="atlas-label atlas-muted quote-author">
                  LifeFlow Architecture
                </p>
                <p data-fade-up className="atlas-label atlas-muted">
                  English & Filipino · Android, iOS & Web
                </p>

                <div data-fade-up className="console-bridge-box">
                  <p className="atlas-body console-bridge-copy">
                    Operators can inspect live metrics, job anomalies, workflow templates and the tamper-evident audit trail directly in the web console.
                  </p>
                  <div className="console-bridge-actions">
                    <Link href={destination} className="atlas-text-btn">
                      <span>{session ? "Open operations console" : "Create operator account"}</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </Link>
                    <Link href="/login" className="atlas-text-btn">
                      <span>Sign in</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-bleed scrubbed documents marquee */}
            <div className="clients-marquee-band" aria-hidden="true">
              <div ref={marqueeRef} className="clients-marquee-track">
                {[...DOCUMENTS, ...DOCUMENTS].map((doc, idx) => (
                  <span key={idx} className="clients-marquee-item">
                    <span>{doc}</span>
                    <span className="clients-slash">/</span>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* ============================================================
              5.9 FINALE: CONTACT / ACCESS & FOOTER (100vh, globe rises between)
          ============================================================ */}
          <div className="finale-wrapper">
            <section id="contact" className="contact-section" aria-labelledby="contact-heading">
              <div className="atlas-grid contact-grid">
                <p className="atlas-label atlas-muted col-span-full">06 — Contact & Access</p>

                <h2 id="contact-heading" data-split-reveal className="contact-headline">
                  Bring a shoebox, or <em>half a folder.</em>
                </h2>

                <div data-fade-up className="contact-aside">
                  <p className="atlas-lede">
                    Start on the web operations desk or reach the team in Manila. Every message is read by an operator within two days.
                  </p>

                  <div className="contact-actions">
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail()}
                      className="atlas-main-btn"
                      data-ui="true"
                    >
                      {copied ? (
                        <>
                          <span>Copied to the clipboard</span>
                          <Check size={15} aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          <span>{EMAIL}</span>
                          <Copy size={15} aria-hidden="true" />
                        </>
                      )}
                    </button>

                    <Link href={destination} className="atlas-text-btn contact-console-link" data-ui="true">
                      <span>{session ? "Enter console" : "Request operator access"}</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            <footer ref={footerRef} className="atlas-footer" data-ui="true">
              <div className="footer-meta-row">
                <span className="atlas-label">© 2026 {BRAND}</span>
                <span className="atlas-label atlas-muted">Manila — English & Filipino</span>
                <span className="atlas-muted">
                  <ManilaClock />
                </span>
                <span className="atlas-label atlas-muted">Set in Instrument Serif and Geist</span>
              </div>

              <div className="footer-bottom-row">
                <div className="footer-wordmark-wrap" aria-hidden="true">
                  <span className="footer-name-mask">
                    <span ref={footerNameScrubRef} className="footer-name-scrub">
                      <span ref={footerNameRef} className="footer-name-fit">
                        {BRAND}
                      </span>
                    </span>
                  </span>
                </div>

                <nav className="footer-links-col" aria-label="Footer">
                  <Link href="/console" className="footer-link">
                    <span>Operations Console</span>
                  </Link>
                  <Link href="/login" className="footer-link">
                    <span>Sign in</span>
                  </Link>
                  <Link href="/signup" className="footer-link">
                    <span>Create account</span>
                  </Link>
                  <a href="#top" className="footer-link">
                    <span>Back to the top ↑</span>
                  </a>
                </nav>
              </div>
            </footer>
          </div>
        </div>
      </main>

      {/* 5.10 In-page Workflow Dialog */}
      <ProjectDialog
        project={activeProject}
        fontReady={fontReady}
        dialogRef={dialogRef}
        firstPlateRef={firstPlateRef}
        backBtnRef={backBtnRef}
        destination={destination}
        hasSession={!!session}
        onClose={closeDialog}
        onNavigate={navigateDialog}
      />
    </div>
  );
}
