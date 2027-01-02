"use client";

import * as React from "react";
import { useCalmMotion } from "@/components/vfx/use-calm-motion";
import { jelly } from "@/lib/liquid";
import { rememberPress } from "@/lib/vfx-bus";

/* -------------------------------------------------------------------------- */
/* VfxLayer — light and water, shared by the whole app                         */
/*                                                                            */
/*  - The pointer is a lamp: the rims of nearby glass catch its light          */
/*  - A press leaves a ring on the surface, like a finger touching water       */
/*  - When something succeeds, a drop flies from the button to the toast that  */
/*    reports it. That is the "cloud messenger" doing its job, and it shows     */
/*    which click caused which message                                         */
/*                                                                            */
/* One canvas, which only exists on screen while something is moving. The      */
/* layer only watches the DOM; pages and toasts know nothing about it.         */
/* -------------------------------------------------------------------------- */

const LIGHT_SURFACES = ".app-card, .page-hero, .glass-surface";
const LIGHT_REACH = 200;
/** Each lit rim is a repaint, so only the closest few are lit, at 60 Hz even on faster screens. */
const LIGHT_LIMIT = 3;
const LIGHT_INTERVAL = 15;

interface LitSurface {
  el: HTMLElement;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function usePointerLight(calm: boolean) {
  React.useEffect(() => {
    if (calm || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let surfaces: LitSurface[] = [];
    let collectedAt = -1;
    let paintedAt = 0;
    let frame: number | null = null;
    let px = -9999;
    let py = -9999;
    const lit = new Set<HTMLElement>();

    const collect = (now: number) => {
      collectedAt = now;
      surfaces = [];
      document.querySelectorAll<HTMLElement>(LIGHT_SURFACES).forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.bottom < -LIGHT_REACH || r.top > window.innerHeight + LIGHT_REACH) return;
        surfaces.push({ el, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      });
    };

    const putOut = (el: HTMLElement) => {
      el.style.removeProperty("--light");
      el.removeAttribute("data-lit");
      lit.delete(el);
    };

    const update = (now: number) => {
      frame = null;
      if (now - paintedAt < LIGHT_INTERVAL) {
        request();
        return;
      }
      paintedAt = now;
      if (collectedAt < 0 || now - collectedAt > 350) collect(now);

      const near: { s: LitSurface; glow: number }[] = [];
      for (const s of surfaces) {
        const dx = Math.max(s.left - px, 0, px - s.right);
        const dy = Math.max(s.top - py, 0, py - s.bottom);
        const glow = 1 - Math.hypot(dx, dy) / LIGHT_REACH;
        if (glow > 0.04) near.push({ s, glow });
      }
      near.sort((a, b) => b.glow - a.glow).length = Math.min(near.length, LIGHT_LIMIT);

      const next = new Set(near.map(({ s }) => s.el));
      lit.forEach((el) => {
        if (!next.has(el)) putOut(el);
      });
      for (const { s, glow } of near) {
        s.el.style.setProperty("--light-x", `${Math.round(px - s.left)}px`);
        s.el.style.setProperty("--light-y", `${Math.round(py - s.top)}px`);
        s.el.style.setProperty("--light", glow.toFixed(2));
        if (!lit.has(s.el)) s.el.setAttribute("data-lit", "");
        lit.add(s.el);
      }
    };

    const request = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
      request();
    };
    const onScroll = () => {
      collectedAt = -1;
      request();
    };
    const extinguish = () => {
      px = -9999;
      py = -9999;
      request();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", extinguish);

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      document.documentElement.removeEventListener("pointerleave", extinguish);
      lit.forEach(putOut);
    };
  }, [calm]);
}

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

interface Ring {
  x: number;
  y: number;
  size: number;
  alpha: number;
  age: number;
  life: number;
}

interface Messenger {
  x0: number;
  y0: number;
  bend: number;
  age: number;
  life: number;
  trail: { x: number; y: number }[];
}

const GRAVITY = 1500;
const PRESSABLE =
  'button, a[href], [role="button"], [role="tab"], [role="switch"], [role="menuitem"], [role="option"], summary';

/** Water simulation drawn on one overlay canvas. Sleeps, hidden, whenever it is empty. */
class WaterStage {
  private ctx: CanvasRenderingContext2D | null;
  private drops: Drop[] = [];
  private rings: Ring[] = [];
  private messengers: Messenger[] = [];
  private frame: number | null = null;
  private last = 0;
  private dpr = 1;
  private aim = { x: 0, y: 0 };

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d");
  }

  ring(x: number, y: number, size: number, alpha: number, delay = 0) {
    this.rings.push({ x, y, size, alpha, age: -delay, life: 0.52 });
    this.wake();
  }

  burst(x: number, y: number, count: number, power = 1, spread = Math.PI * 1.1) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
      const speed = (150 + Math.random() * 270) * power;
      this.drops.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.3 + Math.random() * 2.3,
        age: 0,
        life: 0.45 + Math.random() * 0.35,
      });
    }
    this.wake();
  }

  send(x: number, y: number) {
    const target = this.landing();
    if (!target.toast) return;
    const distance = Math.hypot(target.x - x, target.y - y);
    this.messengers.push({
      x0: x,
      y0: y,
      bend: (target.x >= x ? 1 : -1) * Math.min(distance * 0.16, 130),
      age: 0,
      life: Math.min(0.3 + distance * 0.00022, 0.56),
      trail: [],
    });
    this.wake();
  }

  destroy() {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.drops = [];
    this.rings = [];
    this.messengers = [];
  }

  /** The toast keeps sliding while the drop is in the air, so aim at where it is now. */
  private landing() {
    const toast = document.querySelector<HTMLElement>('[data-sonner-toast][data-front="true"]');
    if (toast) {
      const r = toast.getBoundingClientRect();
      this.aim = { x: r.left + 24, y: Math.max(r.top + r.height / 2, 60) };
    }
    return { ...this.aim, toast };
  }

  private wake() {
    if (this.frame !== null || !this.ctx) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(window.innerWidth * this.dpr);
    const h = Math.round(window.innerHeight * this.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.canvas.style.display = "block";
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const ctx = this.ctx!;
    const dt = Math.min((now - this.last) / 1000, 0.04);
    this.last = now;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const dark = document.documentElement.classList.contains("dark");
    const water = dark ? "148, 214, 255" : "2, 116, 196";
    const shine = "255, 255, 255";

    this.rings = this.rings.filter((ring) => {
      ring.age += dt;
      if (ring.age < 0) return true;
      const t = ring.age / ring.life;
      if (t >= 1) return false;
      const grow = 1 - Math.pow(1 - t, 3);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, 3 + ring.size * grow, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${water}, ${ring.alpha * Math.pow(1 - t, 1.6)})`;
      ctx.lineWidth = 1.8 * (1 - t) + 0.4;
      ctx.stroke();
      return true;
    });

    this.messengers = this.messengers.filter((m) => {
      m.age += dt;
      const t = Math.min(m.age / m.life, 1);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const target = this.landing();
      const cx = (m.x0 + target.x) / 2 + m.bend * 0.25;
      const cy = Math.min(m.y0, target.y) - Math.abs(m.bend);
      const u = 1 - e;
      const x = u * u * m.x0 + 2 * u * e * cx + e * e * target.x;
      const y = u * u * m.y0 + 2 * u * e * cy + e * e * target.y;

      m.trail.push({ x, y });
      if (m.trail.length > 9) m.trail.shift();
      for (let i = 1; i < m.trail.length; i++) {
        const a = m.trail[i - 1]!;
        const b = m.trail[i]!;
        const k = i / m.trail.length;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineCap = "round";
        ctx.lineWidth = 6.5 * k;
        ctx.strokeStyle = `rgba(${water}, ${0.5 * k * k})`;
        ctx.stroke();
      }
      this.bead(x, y, 4.6, 0, 1, water, shine, 1);

      if (t < 1) return true;

      this.rings.push({ x, y, size: 30, alpha: 0.75, age: 0, life: 0.5 });
      for (let i = 0; i < 9; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
        const speed = 90 + Math.random() * 190;
        this.drops.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.1 + Math.random() * 1.8,
          age: 0,
          life: 0.35 + Math.random() * 0.25,
        });
      }
      // The icon takes the impact, on the same frame as the splash
      target.toast?.querySelector<HTMLElement>("[data-icon]")?.animate(
        [{ transform: "scale(0.72)" }, { transform: "scale(1.2)", offset: 0.45 }, { transform: "scale(1)" }],
        { duration: 340, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
      );
      return false;
    });

    this.drops = this.drops.filter((d) => {
      d.age += dt;
      if (d.age >= d.life) return false;
      d.vy += GRAVITY * dt;
      d.vx *= 1 - 1.1 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const t = d.age / d.life;
      const stretch = 1 + Math.min(Math.hypot(d.vx, d.vy) / 620, 1.1);
      this.bead(d.x, d.y, d.r * (1 - t * 0.35), Math.atan2(d.vy, d.vx), stretch, water, shine, 1 - t * t);
      return true;
    });

    if (this.rings.length || this.messengers.length || this.drops.length) {
      this.frame = requestAnimationFrame(this.tick);
    } else {
      this.frame = null;
      this.canvas.style.display = "none";
    }
  };

  /** A droplet stretched along its path, with the small highlight that makes it read as water. */
  private bead(
    x: number,
    y: number,
    r: number,
    angle: number,
    stretch: number,
    water: string,
    shine: string,
    alpha: number
  ) {
    const ctx = this.ctx!;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * stretch, r / Math.sqrt(stretch), 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${water}, ${0.82 * alpha})`;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.34, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${shine}, ${0.9 * alpha})`;
    ctx.fill();
  }
}

export function VfxLayer() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pressRef = React.useRef<{ x: number; y: number; at: number } | null>(null);
  const calm = useCalmMotion();

  usePointerLight(calm);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || calm) return;
    const stage = new WaterStage(canvas);
    let pressed: HTMLElement | null = null;
    let wobble: Animation | null = null;

    const onPointerDown = (e: PointerEvent) => {
      pressRef.current = { x: e.clientX, y: e.clientY, at: performance.now() };
      if (e.button !== 0) return;
      const target = (e.target as Element | null)?.closest<HTMLElement>(PRESSABLE);
      if (!target || target.matches(":disabled, [aria-disabled='true']")) return;
      // A window that opens now grows out of this point
      rememberPress({ x: e.clientX, y: e.clientY });
      // Pressed again while it still swings: it has to give under the finger first
      wobble?.cancel();
      pressed = target;
      const r = target.getBoundingClientRect();
      const size = Math.max(20, Math.min(Math.sqrt(r.width * r.height) * 0.42, 52));
      stage.ring(e.clientX, e.clientY, size, 0.5);
      stage.ring(e.clientX, e.clientY, size * 0.58, 0.34, 0.07);
    };
    // Let go of, a button swings back like the surface of a drop
    const onPointerUp = () => {
      const el = pressed;
      pressed = null;
      if (!el?.isConnected || !el.offsetWidth || el.matches("a[href], summary")) return;
      const depth = parseFloat(getComputedStyle(el).scale) || 1;
      wobble = el.animate(jelly(el.offsetWidth, el.offsetHeight, depth), { duration: 560, easing: "linear" });
    };
    const onPointerCancel = () => {
      pressed = null;
    };
    // Shortcuts have no place on screen, so their result arrives without a messenger, and from the centre
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta") return;
      pressRef.current = null;
      rememberPress(null);
    };

    // Success toasts are spotted as they appear in the DOM (a promise toast turns into one
    // by changing its data-type), which keeps this layer out of Sonner's render cycle
    const answered = new WeakSet<Element>();
    const announce = (node: Node) => {
      if (!(node instanceof HTMLElement)) return;
      const toast = node.matches("[data-sonner-toast]") ? node : node.querySelector("[data-sonner-toast]");
      if (!toast || toast.getAttribute("data-type") !== "success" || answered.has(toast)) return;
      answered.add(toast);
      const press = pressRef.current;
      if (!press || performance.now() - press.at > 12_000) return;
      stage.burst(press.x, press.y, 6, 0.62, Math.PI * 0.9);
      requestAnimationFrame(() => stage.send(press.x, press.y));
    };
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "attributes") announce(record.target);
        else record.addedNodes.forEach(announce);
      }
    });
    const toasterRoot = document.querySelector('section[aria-label^="Notifications"]');
    if (toasterRoot) {
      observer.observe(toasterRoot, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["data-type"],
      });
    }

    window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true, capture: true });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true, capture: true });
    window.addEventListener("keydown", onKeyDown, { passive: true, capture: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("pointerup", onPointerUp, { capture: true });
      window.removeEventListener("pointercancel", onPointerCancel, { capture: true });
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      stage.destroy();
    };
  }, [calm]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
      style={{ display: "none", zIndex: 1000000000 }}
    />
  );
}
