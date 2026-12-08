import { useEffect, useRef } from "react";
import { useCase } from "../lib/store";
// One paint per frame for all flowing pulses. Off-screen and hidden views do no work.
export function Particles() {
  const ref = useRef<HTMLCanvasElement>(null),
    effects = useCase((s) => s.effects),
    scenario = useCase((s) => s.scenario);
  useEffect(() => {
    const canvas = ref.current,
      parent = canvas?.parentElement;
    if (
      !canvas ||
      !parent ||
      effects === "Off" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const paths = Array.from(
      parent.querySelectorAll<SVGPathElement>("path.signal"),
    ).map((path, i) => {
      const coords = (path.getAttribute("d") ?? "")
        .match(/-?[\d.]+/g)!
        .map(Number);
      const segments = [coords.slice(0, 8)];
      if (coords.length === 12)
        segments.push([
          coords[6],
          coords[7],
          2 * coords[6] - coords[4],
          2 * coords[7] - coords[5],
          ...coords.slice(8),
        ]);
      const points = segments.flatMap((segment) =>
        Array.from({ length: 64 }, (_, j) => {
          const t = j / 63,
            u = 1 - t;
          const axis = (k: number) =>
            u * u * u * segment[k] +
            3 * u * u * t * segment[k + 2] +
            3 * u * t * t * segment[k + 4] +
            t * t * t * segment[k + 6];
          return { x: axis(0), y: axis(1) };
        }),
      );
      return { i, points };
    });
    let frame = 0,
      visible = false,
      w = 0,
      h = 0;
    function resize() {
      const bounds = parent!.getBoundingClientRect(),
        ratio = Math.min(devicePixelRatio || 1, 2);
      w = bounds.width;
      h = bounds.height;
      canvas!.width = Math.round(w * ratio);
      canvas!.height = Math.round(h * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    const draw = (t: number) => {
      if (!visible || document.hidden) return;
      ctx!.clearRect(0, 0, w, h);
      ctx!.fillStyle = "#c5fff5";
      for (const { i, points } of paths) {
        const count = effects === "Lite" ? 1 : 3;
        for (let j = 0; j < count; j++) {
          const f =
              ((t / (5000 + i * 400) + j / count + i * 0.16) % 1) *
              (points.length - 1),
            a = points[Math.floor(f)],
            b = points[Math.ceil(f)],
            p = f % 1;
          ctx!.beginPath();
          ctx!.arc(
            ((a.x + (b.x - a.x) * p) * w) / 1000,
            ((a.y + (b.y - a.y) * p) * h) / 400,
            1.35,
            0,
            Math.PI * 2,
          );
          ctx!.fill();
        }
      }
      frame = requestAnimationFrame(draw);
    };
    const resume = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      resume();
    });
    io.observe(parent);
    const ro = new ResizeObserver(resize);
    ro.observe(parent);
    resize();
    document.addEventListener("visibilitychange", resume);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, w, h);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [effects, scenario]);
  return <canvas className="particles" ref={ref} aria-hidden="true" />;
}
