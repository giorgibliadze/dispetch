"use client";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import "./hero.css";

export type HeroSlide = {
  id: string;
  title: string;
  description: string;
  cta: { label: string; href: string };
  /** Visual layer: the map or a photograph. Photographs mount shortly before they are shown. */
  visual: ReactNode;
  kind: "map" | "photo";
  /** Side of the slide that carries the text on wide screens. */
  align?: "start" | "end";
};

const INTERVAL = 6000;
const SWIPE_DISTANCE = 45;

export function HeroSlider({
  heading,
  slides,
  labels,
  credit,
  action,
}: {
  /** Page heading for assistive technology; slide titles are level-two headings. */
  heading: string;
  slides: HeroSlide[];
  labels: {
    region: string;
    slide: string;
    slides: string;
    previous: string;
    next: string;
    pause: string;
    play: string;
  };
  credit?: ReactNode;
  /** Persistent call to action, shown above every slide. */
  action?: { label: string; href: string };
}) {
  const count = slides.length;
  const [active, setActive] = useState(0);
  // null follows the reduced-motion preference; true/false is the visitor's explicit choice.
  const [autoplayChoice, setAutoplayChoice] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [mounted, setMounted] = useState<ReadonlySet<number>>(
    () => new Set([0]),
  );
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const autoplay = autoplayChoice ?? !reducedMotion;
  const running = autoplay && !hovered && !focused && !pageHidden;

  const go = useCallback(
    (index: number) => setActive(((index % count) + count) % count),
    [count],
  );

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(media.matches);
    const syncVisibility = () => setPageHidden(document.hidden);
    syncMotion();
    syncVisibility();
    media.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      media.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  // Photographs load once their slide is current or next, never all at first paint.
  // The first photograph waits until the page has settled so it never competes with first paint.
  const warmed = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(
      () =>
        setMounted((previous) => {
          const next = new Set(previous).add(active).add((active + 1) % count);
          return next.size === previous.size ? previous : next;
        }),
      warmed.current ? 0 : 1800,
    );
    warmed.current = true;
    return () => window.clearTimeout(timer);
  }, [active, count]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => go(active + 1), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [running, active, go]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(active - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(active + 1);
    }
  };
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null))
      setFocused(false);
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse")
      swipe.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = event.clientX - start.x,
      dy = event.clientY - start.y;
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.2)
      go(active + (dx < 0 ? 1 : -1));
  };

  return (
    <section
      className="hero-slider"
      aria-roledescription="carousel"
      aria-label={labels.region}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
    >
      <h1 className="sr-only">{heading}</h1>
      <div
        className="hero-slides"
        aria-live={running ? "off" : "polite"}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipe.current = null)}
      >
        {slides.map((slide, index) => {
          const current = index === active;
          return (
            <div
              key={slide.id}
              id={`hero-slide-${slide.id}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} / ${count}`}
              aria-hidden={!current}
              inert={!current}
              className={`hero-slide hero-slide-${slide.kind} hero-align-${slide.align ?? "start"}${current ? " is-active" : ""}`}
            >
              <div className="hero-slide-visual">
                {(slide.kind === "map" || mounted.has(index)) && slide.visual}
              </div>
              <div className="hero-slide-shade" aria-hidden="true" />
              <div className="hero-slide-copy">
                <h2>{slide.title}</h2>
                <p>{slide.description}</p>
                <Link className="primary hero-cta" href={slide.cta.href}>
                  {slide.cta.label}
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      <div className="hero-controls">
        <button
          type="button"
          className="hero-control"
          aria-label={autoplay ? labels.pause : labels.play}
          onClick={() => setAutoplayChoice(!autoplay)}
        >
          {autoplay ? (
            <Pause size={16} aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className="hero-control"
          aria-label={labels.previous}
          onClick={() => go(active - 1)}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div className="hero-dots" role="group" aria-label={labels.slides}>
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              className="hero-dot"
              aria-label={`${labels.slide} ${index + 1}: ${slide.title}`}
              aria-controls={`hero-slide-${slide.id}`}
              aria-current={index === active ? "true" : undefined}
              onClick={() => go(index)}
            >
              <span
                className={
                  index === active && running ? "is-running" : undefined
                }
                style={{ animationDuration: `${INTERVAL}ms` }}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="hero-control"
          aria-label={labels.next}
          onClick={() => go(active + 1)}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
      {action && (
        <a className="hero-book" href={action.href}>
          <CalendarCheck size={20} aria-hidden="true" />
          <span>{action.label}</span>
        </a>
      )}
      {credit && <p className="hero-credit">{credit}</p>}
    </section>
  );
}
