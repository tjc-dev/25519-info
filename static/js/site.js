"use strict";

(() => {
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -----------------------------------------------------------------------
     1. Subtle CRT phosphor lattice canvas (#crt)
        Whisper-quiet geometric dots + faint scanlines matching 25519.ai's void.
     ----------------------------------------------------------------------- */
  const initCRT = () => {
    const canvas = document.getElementById("crt");
    if (!canvas || prefersReduced) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let nodes = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Build deterministic-feeling sparse lattice points
      const spacing = 72;
      nodes = [];
      for (let x = spacing * 0.5; x < width; x += spacing) {
        for (let y = spacing * 0.5; y < height; y += spacing) {
          const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const frac = seed - Math.floor(seed);
          if (frac > 0.72) {
            nodes.push({
              x,
              y,
              phase: frac * Math.PI * 2,
              speed: 0.00035 + (frac - 0.72) * 0.0012,
              radius: frac > 0.94 ? 1.3 : 0.85,
            });
          }
        }
      }
    };

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle CRT scanlines
      ctx.fillStyle = "rgba(220, 218, 210, 0.012)";
      for (let y = 0; y < height; y += 4) {
        ctx.fillRect(0, y, width, 1);
      }

      // Faint phosphor lattice pulse
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pulse = 0.5 + 0.5 * Math.sin(now * n.speed + n.phase);
        const alpha = 0.025 + pulse * 0.075;
        ctx.fillStyle = `rgba(220, 218, 210, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Slow vertical scan sweep
      const sweepY = ((now * 0.022) % (height + 160)) - 80;
      const grad = ctx.createLinearGradient(0, sweepY - 60, 0, sweepY + 60);
      grad.addColorStop(0, "rgba(220, 218, 210, 0)");
      grad.addColorStop(0.5, "rgba(220, 218, 210, 0.018)");
      grad.addColorStop(1, "rgba(220, 218, 210, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, sweepY - 60, width, 120);

      rafId = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        rafId = requestAnimationFrame(draw);
      }
    });
    rafId = requestAnimationFrame(draw);
  };

  /* -----------------------------------------------------------------------
     2. Interactive 5-ring orbital sigil on the homepage
        Slow celestial drift + pointer drag to rotate individual rings.
     ----------------------------------------------------------------------- */
  const initSigil = () => {
    const sigil = document.getElementById("sigil");
    if (!sigil) return;
    const rings = Array.from(sigil.querySelectorAll("span"));
    if (!rings.length) return;

    const angles = rings.map(() => 0);
    const speeds = [0.0045, -0.0032, 0.0021, -0.0014, 0.0010];
    const radii = rings.map((r) => r.offsetWidth / 2);

    let activeRing = -1;
    let activePointer = null;
    let lastDeg = 0;

    const pointerInfo = (ev) => {
      const rect = sigil.getBoundingClientRect();
      const dx = ev.clientX - (rect.left + rect.width / 2);
      const dy = ev.clientY - (rect.top + rect.height / 2);
      return {
        r: Math.hypot(dx, dy),
        deg: (Math.atan2(dx, -dy) * 180) / Math.PI,
      };
    };

    const pickRing = (r) => {
      let best = -1;
      let bestDist = 14;
      for (let i = 0; i < radii.length; i++) {
        const d = Math.abs(r - radii[i]);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    };

    const render = () => {
      for (let i = 0; i < rings.length; i++) {
        rings[i].style.transform = `rotate(${angles[i].toFixed(2)}deg)`;
      }
    };

    sigil.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      const info = pointerInfo(ev);
      const idx = pickRing(info.r);
      if (idx < 0) return;
      activeRing = idx;
      activePointer = ev.pointerId;
      lastDeg = info.deg;
      sigil.setPointerCapture(activePointer);
      sigil.classList.add("held");
      ev.preventDefault();
    });

    sigil.addEventListener("pointermove", (ev) => {
      if (ev.pointerId !== activePointer || activeRing < 0) return;
      const info = pointerInfo(ev);
      if (info.r < 8) return;
      let delta = info.deg - lastDeg;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      lastDeg = info.deg;
      angles[activeRing] += delta;
      render();
    });

    const release = (ev) => {
      if (ev.pointerId !== activePointer) return;
      if (sigil.hasPointerCapture(activePointer)) {
        sigil.releasePointerCapture(activePointer);
      }
      activeRing = -1;
      activePointer = null;
      sigil.classList.remove("held");
    };

    sigil.addEventListener("pointerup", release);
    sigil.addEventListener("pointercancel", release);

    if (!prefersReduced) {
      let lastTs = 0;
      const tick = (ts) => {
        const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
        lastTs = ts;
        for (let i = 0; i < rings.length; i++) {
          if (i !== activeRing) angles[i] = (angles[i] + speeds[i] * dt) % 360;
        }
        render();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  };

  /* -----------------------------------------------------------------------
     3. Wrap tables for clean mobile horizontal scroll + copy buttons on code
     ----------------------------------------------------------------------- */
  const enhanceProse = () => {
    document.querySelectorAll(".prose table").forEach((table) => {
      if (table.parentElement && table.parentElement.classList.contains("table-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "table-wrap";
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });

    document.querySelectorAll(".prose pre").forEach((pre) => {
      const code = pre.querySelector("code");
      if (!code) return;
      const host = pre.parentElement && pre.parentElement.classList.contains("highlight")
        ? pre.parentElement
        : pre;
      const wrap = document.createElement("div");
      wrap.className = "code-wrap";
      host.parentNode.insertBefore(wrap, host);
      wrap.appendChild(host);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "copy";
      btn.setAttribute("aria-label", "Copy code to clipboard");
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code.textContent || "");
          btn.textContent = "copied";
          btn.classList.add("is-copied");
          setTimeout(() => {
            btn.textContent = "copy";
            btn.classList.remove("is-copied");
          }, 1600);
        } catch {
          btn.textContent = "failed";
          setTimeout(() => { btn.textContent = "copy"; }, 1200);
        }
      });
      wrap.appendChild(btn);
    });
  };

  /* -----------------------------------------------------------------------
     4. Diagram click-to-zoom lightbox
     ----------------------------------------------------------------------- */
  const initLightbox = () => {
    const lb = document.getElementById("lightbox");
    const lbImg = document.getElementById("lightbox-img");
    const lbCap = document.getElementById("lightbox-cap");
    const closeBtn = lb ? lb.querySelector(".lightbox-close") : null;
    if (!lb || !lbImg || !lbCap) return;

    const close = () => {
      lb.hidden = true;
      lbImg.src = "";
      document.body.style.overflow = "";
    };

    document.querySelectorAll("a[data-lightbox]").forEach((link) => {
      link.addEventListener("click", (ev) => {
        ev.preventDefault();
        lbImg.src = link.getAttribute("href") || "";
        const cap = link.getAttribute("data-caption") || "";
        lbImg.alt = cap;
        lbCap.textContent = cap;
        lb.hidden = false;
        document.body.style.overflow = "hidden";
        if (closeBtn) closeBtn.focus();
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", close);
    lb.addEventListener("click", (ev) => {
      if (ev.target === lb) close();
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && !lb.hidden) close();
    });
  };

  initCRT();
  initSigil();
  enhanceProse();
  initLightbox();
})();
