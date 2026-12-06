import React, { useRef, useEffect } from "react";

/* =========================================================
 * GlowingBallsBackground — Floating, wandering luminous orbs
 * Rendered with high-DPI HTML5 Canvas at 60fps
 * Dynamic random trajectory, soft bounce, and radiant glow
 * ========================================================= */

export default function GlowingBallsBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let isInViewport = true;
    let isPageVisible = typeof document !== "undefined" ? !document.hidden : true;
    let width = 0;
    let height = 0;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Palette of glowing ball hues
    const GLOW_COLORS = [
      { r: 167, g: 243, b: 107 }, // Signature Lime
      { r: 190, g: 255, b: 130 }, // Bright Electric Lime
      { r: 94,  g: 234, b: 212 }, // Mint Teal
      { r: 74,  g: 222, b: 128 }, // Emerald
      { r: 167, g: 243, b: 107 }, // Signature Lime
    ];

    // Responsive ball count: 12 on mobile, 20 on desktop
    const BALL_COUNT = window.innerWidth < 768 ? 12 : 20;

    let balls = [];

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect() || {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const initBalls = () => {
      balls = [];
      for (let i = 0; i < BALL_COUNT; i++) {
        // Varying sizes: small sparkling specks, medium orbs, few large soft glows
        const sizeCategory = Math.random();
        let baseRadius, glowRadius;
        if (sizeCategory < 0.5) {
          // Small glowing dots (crisp high glow)
          baseRadius = 6 + Math.random() * 8;
          glowRadius = 25 + Math.random() * 20;
        } else if (sizeCategory < 0.85) {
          // Medium floating orbs
          baseRadius = 16 + Math.random() * 18;
          glowRadius = 45 + Math.random() * 30;
        } else {
          // Large soft ambient glowing balls
          baseRadius = 38 + Math.random() * 32;
          glowRadius = 70 + Math.random() * 40;
        }

        const color = GLOW_COLORS[Math.floor(Math.random() * GLOW_COLORS.length)];
        const speed = 0.35 + Math.random() * 0.75;
        const angle = Math.random() * Math.PI * 2;

        balls.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          baseRadius,
          currentRadius: baseRadius,
          glowRadius,
          color,
          alpha: 0.4 + Math.random() * 0.45,
          pulseSpeed: 0.015 + Math.random() * 0.025,
          pulsePhase: Math.random() * Math.PI * 2,
        });
      }
    };

    resize();
    initBalls();

    let resizeTimer;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        initBalls();
      }, 150);
    };
    window.addEventListener("resize", handleResize);

    let lastTime = 0;
    const FRAME_INTERVAL_MS = 32; // ~30fps smooth ambient motion with minimal CPU/GPU cost

    const render = (time) => {
      if (!isInViewport || !isPageVisible) {
        animationFrameId = 0;
        return;
      }

      if (lastTime && time - lastTime < FRAME_INTERVAL_MS) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }
      lastTime = time;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < balls.length; i++) {
        const ball = balls[i];

        if (!prefersReducedMotion) {
          // Move ball
          ball.x += ball.vx;
          ball.y += ball.vy;

          // Soft bounce off horizontal boundaries
          if (ball.x - ball.baseRadius < 0) {
            ball.x = ball.baseRadius;
            ball.vx = Math.abs(ball.vx);
          } else if (ball.x + ball.baseRadius > width) {
            ball.x = width - ball.baseRadius;
            ball.vx = -Math.abs(ball.vx);
          }

          // Soft bounce off vertical boundaries
          if (ball.y - ball.baseRadius < 0) {
            ball.y = ball.baseRadius;
            ball.vy = Math.abs(ball.vy);
          } else if (ball.y + ball.baseRadius > height) {
            ball.y = height - ball.baseRadius;
            ball.vy = -Math.abs(ball.vy);
          }

          // Subtle breathing / pulsing of the ball
          ball.currentRadius =
            ball.baseRadius + Math.sin(time * ball.pulseSpeed + ball.pulsePhase) * (ball.baseRadius * 0.18);
        }

        const { r, g, b } = ball.color;

        // Multi-stop radial gradient for soft glowing sphere without expensive ctx.shadowBlur
        const drawRadius = ball.currentRadius * 2.2;
        const grad = ctx.createRadialGradient(
          ball.x - ball.currentRadius * 0.25,
          ball.y - ball.currentRadius * 0.25,
          0,
          ball.x,
          ball.y,
          drawRadius
        );
        grad.addColorStop(0, `rgba(255, 255, 255, ${ball.alpha})`);
        grad.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, ${ball.alpha * 0.9})`);
        grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${ball.alpha * 0.25})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.beginPath();
        ctx.arc(ball.x, ball.y, drawRadius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      } else {
        animationFrameId = 0;
      }
    };

    const startLoop = () => {
      if (!animationFrameId && isInViewport && isPageVisible) {
        lastTime = 0;
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const handleVisibilityChange = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) {
        startLoop();
      } else if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      }
    };

    let observer = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isInViewport = Boolean(entry?.isIntersecting);
          if (isInViewport) {
            startLoop();
          } else if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = 0;
          }
        },
        { rootMargin: "100px" }
      );
      observer.observe(canvas);
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    startLoop();

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (observer) observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 1,
        width: "100%",
        height: "100%",
      }}
      aria-hidden="true"
    />
  );
}
