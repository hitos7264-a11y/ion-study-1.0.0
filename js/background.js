/* ============================================================
   background.js — パーティクル背景アニメーション
   イオン(+/−)粒子が漂い、近接する粒子同士を結ぶ
   ============================================================ */

(function () {
  const canvas = document.getElementById("particle-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let W = 0, H = 0, particles = [], rafId = null;
  const MOUSE = { x: -9999, y: -9999 };

  const COLORS = [
    "103, 232, 249",  // cyan
    "129, 140, 248",  // indigo
    "192, 132, 252",  // purple
    "244, 114, 182",  // pink
    "52, 211, 153",   // emerald
  ];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    initParticles();
  }

  function initParticles() {
    const count = Math.min(70, Math.floor((W * H) / 22000));
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: Math.random() * 2.4 + 1.2,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        sign: Math.random() > 0.5 ? "+" : "−",
        signAlpha: Math.random() * 0.5 + 0.25,
        pulse: Math.random() * Math.PI * 2,
      });
    }
  }

  function step() {
    ctx.clearRect(0, 0, W, H);

    // 接続線
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 130 * 130) {
          const alpha = (1 - Math.sqrt(d2) / 130) * 0.14;
          ctx.strokeStyle = `rgba(148, 163, 255, ${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // 粒子
    for (const p of particles) {
      p.pulse += 0.025;
      const glow = (Math.sin(p.pulse) + 1) / 2;

      // マウスから緩やかに逃げる
      const mdx = p.x - MOUSE.x, mdy = p.y - MOUSE.y;
      const md2 = mdx * mdx + mdy * mdy;
      if (md2 < 120 * 120 && md2 > 0.01) {
        const f = 0.6 / Math.sqrt(md2);
        p.vx += mdx * f * 0.05;
        p.vy += mdy * f * 0.05;
      }

      // 速度制限
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 0.8) { p.vx *= 0.96; p.vy *= 0.96; }

      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -20) p.x = W + 20;
      if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20;
      if (p.y > H + 20) p.y = -20;

      // 発光する円
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + glow * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color}, ${0.35 + glow * 0.4})`;
      ctx.shadowColor = `rgba(${p.color}, 0.9)`;
      ctx.shadowBlur = 12 + glow * 10;
      ctx.fill();
      ctx.shadowBlur = 0;

      // +/− 記号
      ctx.fillStyle = `rgba(255,255,255,${p.signAlpha * (0.5 + glow * 0.5)})`;
      ctx.font = `${10 + p.r * 2}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.sign, p.x, p.y - p.r - 8);
    }

    rafId = requestAnimationFrame(step);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("mousemove", (e) => { MOUSE.x = e.clientX; MOUSE.y = e.clientY; });
  window.addEventListener("mouseleave", () => { MOUSE.x = -9999; MOUSE.y = -9999; });

  // タブ非表示中は停止して省電力
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(rafId); }
    else { rafId = requestAnimationFrame(step); }
  });

  resize();
  step();
})();
