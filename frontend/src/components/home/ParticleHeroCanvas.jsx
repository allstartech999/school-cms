import { useEffect, useRef } from 'react';

const EDU_FORMULAS = [
  'E=mc²',
  'a²+b²=c²',
  'H₂O',
  '∑',
  'π',
  '√x',
  '∞',
  'Δ',
  'f(x)',
  'λ',
  'θ',
  'ABC',
  'CO₂',
  '1+1=2',
];

const ICON_KINDS = ['book', 'cap', 'atom', 'bulb', 'triangle', 'spark'];

function drawEduIcon(ctx, kind, size) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size;

  switch (kind) {
    case 'book': {
      // Open book outline
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.35);
      ctx.quadraticCurveTo(-s * 0.45, -s * 0.55, -s * 0.85, -s * 0.3);
      ctx.lineTo(-s * 0.85, s * 0.45);
      ctx.quadraticCurveTo(-s * 0.45, s * 0.25, 0, s * 0.48);
      ctx.quadraticCurveTo(s * 0.45, s * 0.25, s * 0.85, s * 0.45);
      ctx.lineTo(s * 0.85, -s * 0.3);
      ctx.quadraticCurveTo(s * 0.45, -s * 0.55, 0, -s * 0.35);
      ctx.moveTo(0, -s * 0.35);
      ctx.lineTo(0, s * 0.48);
      ctx.stroke();
      break;
    }
    case 'cap': {
      // Graduation cap outline
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.48);
      ctx.lineTo(s * 0.85, -s * 0.08);
      ctx.lineTo(0, s * 0.32);
      ctx.lineTo(-s * 0.85, -s * 0.08);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, s * 0.14);
      ctx.lineTo(-s * 0.45, s * 0.46);
      ctx.quadraticCurveTo(0, s * 0.68, s * 0.45, s * 0.46);
      ctx.lineTo(s * 0.45, s * 0.14);
      ctx.stroke();
      // Tassel
      ctx.beginPath();
      ctx.moveTo(s * 0.85, -s * 0.08);
      ctx.lineTo(s * 0.85, s * 0.42);
      ctx.stroke();
      break;
    }
    case 'atom': {
      // 3 orbital ellipses + nucleus
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.85, s * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bulb': {
      // Lightbulb outline
      ctx.beginPath();
      ctx.arc(0, -s * 0.18, s * 0.45, Math.PI * 0.78, Math.PI * 2.22);
      ctx.lineTo(s * 0.24, s * 0.42);
      ctx.lineTo(-s * 0.24, s * 0.42);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.18, s * 0.58);
      ctx.lineTo(s * 0.18, s * 0.58);
      ctx.stroke();
      break;
    }
    case 'triangle': {
      // Geometry set-square triangle
      ctx.beginPath();
      ctx.moveTo(-s * 0.6, s * 0.55);
      ctx.lineTo(-s * 0.6, -s * 0.55);
      ctx.lineTo(s * 0.65, s * 0.55);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.38, s * 0.35);
      ctx.lineTo(-s * 0.38, -s * 0.1);
      ctx.lineTo(s * 0.12, s * 0.35);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    default: {
      // 4-point spark
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.65);
      ctx.quadraticCurveTo(s * 0.12, -s * 0.12, s * 0.65, 0);
      ctx.quadraticCurveTo(s * 0.12, s * 0.12, 0, s * 0.65);
      ctx.quadraticCurveTo(-s * 0.12, s * 0.12, -s * 0.65, 0);
      ctx.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s * 0.65);
      ctx.closePath();
      ctx.stroke();
      break;
    }
  }
}

/**
 * Interactive 60fps particle constellation + education glyphs canvas for the Hero background.
 * Nodes gently drift and connect with luminous lines while subtle academic formulas and
 * line icons (book, graduation cap, atom, bulb, triangle) float softly and glow near the pointer.
 */
export default function ParticleHeroCanvas({ showEduEffects = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrameId;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const mouse = { x: -9999, y: -9999, active: false };
    const palette = [
      'rgba(52, 211, 153, 0.85)',  // emerald-400
      'rgba(45, 212, 191, 0.85)',  // teal-400
      'rgba(56, 189, 248, 0.8)',   // sky-400
      'rgba(251, 191, 36, 0.75)',  // amber-400
    ];

    let particles = [];
    let glyphs = [];

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = rect ? rect.width : window.innerWidth;
      height = rect ? rect.height : 660;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(64, Math.max(24, Math.floor((width * height) / 19500)));
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (prefersReducedMotion ? 0 : 0.42),
        vy: (Math.random() - 0.5) * (prefersReducedMotion ? 0 : 0.42),
        radius: Math.random() * 2.2 + 1.3,
        color: palette[i % palette.length],
      }));

      // Floating education formulas & vector line icons distributed across canvas
      const glyphCount = Math.min(20, Math.max(10, Math.floor(width / 82)));
      glyphs = Array.from({ length: glyphCount }, (_, i) => {
        const isIcon = i % 3 === 0;
        // Favor outer edges slightly so center hero card stays super readable
        const lane = i % 2 === 0 ? Math.random() * 0.34 + 0.03 : Math.random() * 0.34 + 0.63;
        return {
          type: isIcon ? 'icon' : 'formula',
          text: EDU_FORMULAS[i % EDU_FORMULAS.length],
          icon: ICON_KINDS[Math.floor(i / 3) % ICON_KINDS.length],
          x: i % 5 === 0 ? Math.random() * width : lane * width,
          y: Math.random() * (height * 0.78) + height * 0.06,
          vx: (Math.random() - 0.5) * (prefersReducedMotion ? 0 : 0.22),
          vy: (Math.random() * -0.18 - 0.06) * (prefersReducedMotion ? 0 : 1),
          angle: (Math.random() - 0.5) * 0.4,
          vAngle: (Math.random() - 0.5) * (prefersReducedMotion ? 0 : 0.0045),
          size: isIcon ? 15 + Math.random() * 10 : 13 + Math.random() * 9,
          baseAlpha: 0.14 + Math.random() * 0.12,
        };
      });
    };

    const handlePointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const handlePointerLeave = () => {
      mouse.active = false;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // 1) Draw constellation particles & lines
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;

          // Subtle mouse attraction
          if (mouse.active) {
            const dx = mouse.x - p.x;
            const dy = mouse.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 180 && dist > 1) {
              const force = ((180 - dist) / 180) * 0.025;
              p.x += dx * force;
              p.y += dy * force;
            }
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 135) {
            const alpha = (1 - dist / 135) * 0.25;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(110, 231, 183, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        if (mouse.active) {
          const mdx = p.x - mouse.x;
          const mdy = p.y - mouse.y;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist < 165) {
            const alpha = (1 - mdist / 165) * 0.42;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
            ctx.lineWidth = 1.15;
            ctx.stroke();
          }
        }
      }

      // 2) Draw drifting education formulas & icons (toggleable via Hero config)
      if (showEduEffects) {
        for (let i = 0; i < glyphs.length; i++) {
          const g = glyphs[i];
          if (!prefersReducedMotion) {
            g.x += g.vx;
            g.y += g.vy;
            g.angle += g.vAngle;

            if (g.y < -40) {
              g.y = height + 30;
              g.x = Math.random() * width;
            }
            if (g.x < -40) g.x = width + 30;
            if (g.x > width + 40) g.x = -30;
          }

          // Glow slightly when pointer approaches
          let alpha = g.baseAlpha;
          let boostScale = 1;
          if (mouse.active) {
            const dist = Math.hypot(mouse.x - g.x, mouse.y - g.y);
            if (dist < 170) {
              const factor = 1 - dist / 170;
              alpha = Math.min(0.58, g.baseAlpha + factor * 0.36);
              boostScale = 1 + factor * 0.14;
            }
          }

          ctx.save();
          ctx.translate(g.x, g.y);
          ctx.rotate(g.angle);
          ctx.scale(boostScale, boostScale);
          ctx.strokeStyle = `rgba(236, 253, 245, ${alpha})`;
          ctx.fillStyle = `rgba(236, 253, 245, ${alpha})`;
          ctx.lineWidth = 1.4;

          if (g.type === 'icon') {
            drawEduIcon(ctx, g.icon, g.size);
          } else {
            ctx.font = `700 ${Math.round(g.size)}px "Noto Sans Thai", system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(g.text, 0, 0);
          }
          ctx.restore();
        }
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    resize();
    draw();

    const parent = canvas.parentElement;
    window.addEventListener('resize', resize);
    parent?.addEventListener('pointermove', handlePointerMove);
    parent?.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      parent?.removeEventListener('pointermove', handlePointerMove);
      parent?.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [showEduEffects]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 z-[1] pointer-events-none opacity-90"
    />
  );
}
