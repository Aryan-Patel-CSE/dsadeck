import React, { useEffect, useRef } from 'react';

function getThemeColors() {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  return isLight
    ? {
        dotBase: 'rgba(15, 23, 42, 0.22)',
        dotActive: 'rgba(38, 86, 196, 0.85)',
        edgeBase: 'rgba(15, 23, 42, 0.08)',
        edgeActive: 'rgba(38, 86, 196, 0.42)',
        glow: 'rgba(38, 86, 196, 0.11)',
        ripple: 'rgba(38, 86, 196, 0.32)',
      }
    : {
        dotBase: 'rgba(238, 242, 248, 0.20)',
        dotActive: 'rgba(91, 141, 239, 0.92)',
        edgeBase: 'rgba(238, 242, 248, 0.06)',
        edgeActive: 'rgba(91, 141, 239, 0.44)',
        glow: 'rgba(91, 141, 239, 0.13)',
        ripple: 'rgba(91, 141, 239, 0.36)',
      };
}

export const InteractiveGraphCanvas = ({ containerRef, scrollProgress = 0 }) => {
  const canvasRef = useRef(null);
  const clamped = Math.max(0, Math.min(1, scrollProgress));
  const parallaxY = clamped * 48;
  const scale = 1 + clamped * 0.06;
  const opacity = Math.max(0.25, 1 - clamped * 0.65);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef?.current;
    if (!canvas || !host) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let colors = getThemeColors();
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let nodes = [];
    let ripples = [];

    const pointer = {
      x: -9999,
      y: -9999,
      targetX: -9999,
      targetY: -9999,
      active: false,
    };

    const LINK_DIST = 138;
    const CURSOR_RADIUS = 195;

    function createNodes() {
      const count = Math.max(28, Math.min(88, Math.floor((width * height) / 14500)));
      nodes = Array.from({ length: count }, () => {
        const x = Math.random() * width;
        const y = Math.random() * height;
        return {
          x,
          y,
          ox: x,
          oy: y,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 1.4 + 1.2,
          energy: 0,
        };
      });
    }

    function resize() {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createNodes();
      if (reduced) drawFrame();
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      // Smooth pointer interpolation
      if (pointer.active) {
        pointer.x += (pointer.targetX - pointer.x) * 0.14;
        pointer.y += (pointer.targetY - pointer.y) * 0.14;

        // Soft ambient spotlight following cursor
        const grad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          CURSOR_RADIUS * 1.45
        );
        grad.addColorStop(0, colors.glow);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Update nodes
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        if (!reduced) {
          n.x += n.vx;
          n.y += n.vy;

          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
          n.x = Math.max(0, Math.min(width, n.x));
          n.y = Math.max(0, Math.min(height, n.y));
        }

        // Cursor proximity energy & subtle magnetic pull
        let targetEnergy = 0;
        if (pointer.active) {
          const dx = pointer.x - n.x;
          const dy = pointer.y - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist < CURSOR_RADIUS) {
            const t = 1 - dist / CURSOR_RADIUS;
            targetEnergy = t;
            if (!reduced && dist > 18) {
              // Gentle gravitational drift toward cursor ring
              n.x += (dx / dist) * t * 0.45;
              n.y += (dy / dist) * t * 0.45;
            }
          }
        }

        // Ripple wave excitation
        for (let r = 0; r < ripples.length; r += 1) {
          const rip = ripples[r];
          const d = Math.hypot(n.x - rip.x, n.y - rip.y);
          if (Math.abs(d - rip.radius) < 28) {
            targetEnergy = Math.max(targetEnergy, rip.alpha);
          }
        }

        n.energy += (targetEnergy - n.energy) * (reduced ? 1 : 0.12);
      }

      // Draw edges between nearby nodes
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist > LINK_DIST) continue;

          const falloff = 1 - dist / LINK_DIST;
          const edgeEnergy = Math.max(a.energy, b.energy);

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          if (edgeEnergy > 0.12) {
            ctx.strokeStyle = colors.edgeActive;
            ctx.globalAlpha = Math.min(1, falloff * (0.35 + edgeEnergy * 0.95));
          } else {
            ctx.strokeStyle = colors.edgeBase;
            ctx.globalAlpha = falloff * 0.9;
          }
          ctx.stroke();
        }

        // Direct edges from active node to cursor pointer
        if (pointer.active && a.energy > 0.25) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = colors.edgeActive;
          ctx.globalAlpha = a.energy * 0.55;
          ctx.stroke();
        }
      }

      // Draw ripples
      for (let r = ripples.length - 1; r >= 0; r -= 1) {
        const rip = ripples[r];
        rip.radius += 4.2;
        rip.alpha *= 0.955;
        if (rip.alpha < 0.02 || rip.radius > 420) {
          ripples.splice(r, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = colors.ripple;
        ctx.globalAlpha = rip.alpha;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Draw nodes on top
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + n.energy * 1.4, 0, Math.PI * 2);
        ctx.globalAlpha = 1;
        ctx.fillStyle = n.energy > 0.18 ? colors.dotActive : colors.dotBase;
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    }

    function loop() {
      drawFrame();
      rafId = window.requestAnimationFrame(loop);
    }

    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (!pointer.active) {
        pointer.x = x;
        pointer.y = y;
      }
      pointer.targetX = x;
      pointer.targetY = y;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onClick = (e) => {
      if (reduced) return;
      if (e.target instanceof HTMLElement && e.target.closest('button, a, input, select')) {
        return;
      }
      const rect = host.getBoundingClientRect();
      ripples.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        radius: 6,
        alpha: 0.72,
      });
    };

    const themeObserver = new MutationObserver(() => {
      colors = getThemeColors();
      if (reduced) drawFrame();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    resize();
    if (!reduced) {
      rafId = window.requestAnimationFrame(loop);
    }

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave);
    host.addEventListener('click', onClick);

    return () => {
      window.cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      host.removeEventListener('click', onClick);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      className="hero-graph-canvas"
      style={{
        transform: `translate3d(0, ${parallaxY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
        opacity: opacity.toFixed(3),
      }}
      aria-hidden="true"
    />
  );
};
