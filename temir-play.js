(() => {
  'use strict';

  const anchorImg = document.querySelector('.temir-mark');
  if (!anchorImg) return;

  const srcUrl = anchorImg.getAttribute('src');
  if (!srcUrl) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReducedMotion = () => reducedMotionQuery.matches;

  // Exact viewBox & piece definitions matching temir-mark.svg
  const VB = { x: 130.56, y: 2488.95, w: 2257.31, h: 666.06 };
  const PIECE_DEFS = [
    {
      id: 't',
      label: 't',
      parts: ['/X4', '/X5'],
      vb: '143.14 2558.62 354.30 581.59',
      fx: 0.005574, fy: 0.104594, fw: 0.156956, fh: 0.87318,
      mass: 1.0, restitution: 0.56, friction: 0.955,
      hitStroke: 36,
    },
    {
      id: 'e',
      label: 'e',
      parts: ['/X6'],
      vb: '544.96 2632.83 446.04 505.36',
      fx: 0.183583, fy: 0.216016, fw: 0.197598, fh: 0.758731,
      mass: 1.05, restitution: 0.56, friction: 0.955,
      hitStroke: 32,
    },
    {
      id: 'm',
      label: 'm',
      parts: ['/X7'],
      vb: '1033.62 2644.89 660.46 495.40',
      fx: 0.400059, fy: 0.234125, fw: 0.292588, fh: 0.743784,
      mass: 1.45, restitution: 0.52, friction: 0.95,
      hitStroke: 32,
    },
    {
      id: 'i',
      label: 'i',
      parts: ['/X8'],
      vb: '1810.84 2679.69 120.19 444.69',
      fx: 0.744372, fy: 0.286365, fw: 0.053244, fh: 0.66765,
      mass: 0.72, restitution: 0.58, friction: 0.958,
      hitStroke: 58,
    },
    {
      id: 'dot',
      label: 'dot',
      parts: ['/X10'],
      vb: '1812.33 2501.81 117.92 121.67',
      fx: 0.745032, fy: 0.019314, fw: 0.05224, fh: 0.182678,
      mass: 0.36, restitution: 0.74, friction: 0.968,
      hitStroke: 72,
    },
    {
      id: 'r',
      label: 'r',
      parts: ['/X9'],
      vb: '2044.61 2656.24 329.74 473.28',
      fx: 0.847934, fy: 0.251167, fw: 0.146078, fh: 0.710568,
      mass: 0.92, restitution: 0.56, friction: 0.955,
      hitStroke: 42,
    },
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function sound() {
    return window.TemirSound || null;
  }

  async function init() {
    let svgText;
    try {
      const res = await fetch(srcUrl);
      if (!res.ok) return;
      svgText = await res.text();
    } catch {
      return;
    }

    const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
    const pathMap = new Map();
    doc.querySelectorAll('path[data-part]').forEach((p) => {
      pathMap.set(p.getAttribute('data-part'), {
        d: p.getAttribute('d'),
        fill: p.getAttribute('fill') || '#1e1e1e',
        fillRule: p.getAttribute('fill-rule') || 'nonzero',
      });
    });

    if (pathMap.size < 6) return;

    // Wait for anchorImg to have layout geometry
    if (!anchorImg.complete || anchorImg.naturalWidth === 0) {
      await new Promise((resolve) => {
        anchorImg.addEventListener('load', resolve, { once: true });
        anchorImg.addEventListener('error', resolve, { once: true });
      });
    }

    const stage = document.createElement('div');
    stage.className = 'temir-stage';
    stage.setAttribute('aria-hidden', 'true');
    document.body.appendChild(stage);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'temir-reset';
    resetBtn.textContent = 'reset';
    resetBtn.setAttribute('aria-label', 'reset temir letters');
    document.body.appendChild(resetBtn);

    let topZ = 10;
    let rafId = null;
    let lastTime = 0;
    let anyMoved = false;
    const pieces = [];

    function getAnchorRect() {
      const r = anchorImg.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return r;
      const w = Math.min(Math.max(window.innerWidth * 0.37, 220), 720, window.innerWidth * 0.5 - 40);
      const h = w * (VB.h / VB.w);
      return {
        left: clamp(window.innerWidth * 0.0245, 20, 56),
        top: window.innerHeight - clamp(window.innerHeight * 0.071, 24, 92) - h,
        width: w,
        height: h,
      };
    }

    function setResetVisible(visible) {
      if (anyMoved === visible) return;
      anyMoved = visible;
      resetBtn.classList.toggle('is-visible', visible);
    }

    function checkMovedState() {
      let moved = false;
      for (const p of pieces) {
        if (
          p.dragging ||
          Math.hypot(p.x - p.homeX, p.y - p.homeY) > 3 ||
          Math.abs(p.rot) > 1.2
        ) {
          moved = true;
          break;
        }
      }
      setResetVisible(moved);
    }

    function renderPiece(p) {
      p.el.style.transform =
        `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) ` +
        `rotate(${p.rot.toFixed(2)}deg) ` +
        `scale(${p.scale.toFixed(4)})`;
    }

    function startLoop() {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    // Build all 6 interactive letter pieces
    const rect0 = getAnchorRect();

    for (const def of PIECE_DEFS) {
      const el = document.createElement('div');
      el.className = 'temir-piece';
      el.dataset.piece = def.id;

      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', def.vb);
      svg.setAttribute('fill', 'none');
      svg.setAttribute('overflow', 'visible');

      for (const key of def.parts) {
        const data = pathMap.get(key);
        if (!data) continue;

        const vis = document.createElementNS(SVG_NS, 'path');
        vis.setAttribute('d', data.d);
        vis.setAttribute('fill', data.fill);
        vis.setAttribute('fill-rule', data.fillRule);
        vis.classList.add('temir-fill');
        svg.appendChild(vis);
      }

      el.appendChild(svg);
      stage.appendChild(el);

      const w = def.fw * rect0.width;
      const h = def.fh * rect0.height;
      const homeX = rect0.left + def.fx * rect0.width;
      const homeY = rect0.top + def.fy * rect0.height;

      const piece = {
        ...def,
        el,
        w,
        h,
        homeX,
        homeY,
        x: homeX,
        y: homeY,
        vx: 0,
        vy: 0,
        dragVx: 0,
        dragVy: 0,
        rot: 0,
        vRot: 0,
        targetRot: 0,
        scale: 1,
        targetScale: 1,
        vScale: 0,
        dragging: false,
        pointerId: null,
        grabDX: 0,
        grabDY: 0,
        leverageY: 0,
        history: [],
        springHome: false,
        moved: false,
        lastTapTime: 0,
        hitWallX: 0,
        hitWallY: 0,
      };

      el.style.width = `${w.toFixed(2)}px`;
      el.style.height = `${h.toFixed(2)}px`;
      renderPiece(piece);

      // Pointer Down: immediate 1:1 direct manipulation, interruptible mid-flight
      el.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (piece.dragging) return; // multi-touch guard per piece

        e.preventDefault();
        e.stopPropagation();

        // Double-tap / double-click on a moved piece springs everything home
        const now = performance.now();
        if (anyMoved && now - piece.lastTapTime < 320) {
          piece.lastTapTime = 0;
          springAllHome();
          return;
        }
        piece.lastTapTime = now;

        piece.dragging = true;
        piece.pointerId = e.pointerId;
        piece.springHome = false;
        piece.vx = 0;
        piece.vy = 0;
        piece.vRot = 0;
        piece.targetScale = 1.06;
        piece.hitWallX = 0;
        piece.hitWallY = 0;

        // Respect exact grab point relative to live on-screen position
        piece.grabDX = e.clientX - piece.x;
        piece.grabDY = e.clientY - piece.y;

        // Vertical offset from center determines natural pendulum tilt while dragging
        const centerY = piece.y + piece.h * 0.5;
        piece.leverageY = clamp((e.clientY - centerY) / (piece.h * 0.5), -1, 1);

        piece.history = [{ x: e.clientX, y: e.clientY, t: now }];

        el.style.zIndex = String(++topZ);
        el.classList.add('is-dragging');

        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // fallback if synthetic pointer
        }

        const sfx = sound();
        if (sfx) sfx.pickup(piece.mass, piece.id === 'dot', piece.x + piece.w * 0.5);

        startLoop();
      });

      el.addEventListener('pointermove', (e) => {
        if (!piece.dragging || e.pointerId !== piece.pointerId) return;

        const now = performance.now();
        const nextX = e.clientX - piece.grabDX;
        const nextY = e.clientY - piece.grabDY;

        // Soft clamping so piece stays reachable near viewport borders
        const pad = 8;
        const maxX = Math.max(pad, window.innerWidth - piece.w - pad);
        const maxY = Math.max(pad, window.innerHeight - piece.h - pad);

        // Allow subtle rubber-band stretch past edges while holding
        const rx = nextX < pad
          ? pad - rubberband(pad - nextX, 120)
          : nextX > maxX
            ? maxX + rubberband(nextX - maxX, 120)
            : nextX;
        const ry = nextY < pad
          ? pad - rubberband(pad - nextY, 120)
          : nextY > maxY
            ? maxY + rubberband(nextY - maxY, 120)
            : nextY;

        const prevX = piece.x;
        const prevY = piece.y;
        piece.x = rx;
        piece.y = ry;

        if (!piece.moved && Math.hypot(piece.x - piece.homeX, piece.y - piece.homeY) > 3) {
          piece.moved = true;
          setResetVisible(true);
        }

        // Maintain ~85ms rolling history for clean release velocity handoff
        piece.history.push({ x: e.clientX, y: e.clientY, t: now });
        while (piece.history.length > 2 && now - piece.history[0].t > 85) {
          piece.history.shift();
        }

        if (piece.history.length >= 2) {
          const h0 = piece.history[0];
          const h1 = piece.history[piece.history.length - 1];
          const hDt = Math.max((h1.t - h0.t) / 1000, 0.014);
          piece.dragVx = clamp((h1.x - h0.x) / hDt, -1800, 1800);
          piece.dragVy = clamp((h1.y - h0.y) / hDt, -1800, 1800);
        }

        // Tactile wall-edge tap when dragging directly into a viewport edge
        const wallX = nextX < pad ? -1 : nextX > maxX ? 1 : 0;
        const wallY = nextY < pad ? -1 : nextY > maxY ? 1 : 0;
        let dragWallImpact = 0;
        if (wallX !== 0 && wallX !== piece.hitWallX) {
          dragWallImpact = Math.max(dragWallImpact, Math.abs(piece.dragVx) * 0.72);
        }
        if (wallY !== 0 && wallY !== piece.hitWallY) {
          dragWallImpact = Math.max(dragWallImpact, Math.abs(piece.dragVy) * 0.72);
        }
        piece.hitWallX = wallX;
        piece.hitWallY = wallY;
        if (dragWallImpact > 0) {
          const sfx = sound();
          if (sfx) sfx.wallHit(piece.id, piece.mass, dragWallImpact, piece.id === 'dot', piece.x + piece.w * 0.5);
        }

        // Gentle live pendulum tilt driven by horizontal drag speed
        const dx = rx - prevX;
        const dy = ry - prevY;
        const tiltSign = piece.leverageY >= 0 ? -1 : 1;
        piece.targetRot = clamp(piece.rot + dx * 0.22 * tiltSign + dy * 0.04, -22, 22);

        renderPiece(piece);
      });

      function endDrag(e) {
        if (!piece.dragging || e.pointerId !== piece.pointerId) return;

        piece.dragging = false;
        piece.pointerId = null;
        piece.dragVx = 0;
        piece.dragVy = 0;
        piece.hitWallX = 0;
        piece.hitWallY = 0;
        piece.targetScale = 1;
        el.classList.remove('is-dragging');

        try {
          if (el.hasPointerCapture(e.pointerId)) {
            el.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }

        if (!isReducedMotion() && piece.history.length >= 2) {
          const first = piece.history[0];
          const last = piece.history[piece.history.length - 1];
          const dtSec = Math.max((last.t - first.t) / 1000, 0.012);

          // Zero velocity if pointer paused > 65ms right before release
          const ageMs = performance.now() - last.t;
          if (ageMs < 65) {
            const rawVx = (last.x - first.x) / dtSec;
            const rawVy = (last.y - first.y) / dtSec;
            const maxSpeed = 2400;
            const speed = Math.hypot(rawVx, rawVy);
            const scaleV = speed > maxSpeed ? maxSpeed / speed : 1;
            piece.vx = rawVx * scaleV;
            piece.vy = rawVy * scaleV;
            const spinSign = piece.leverageY >= 0 ? -1 : 1;
            piece.vRot = clamp(piece.vx * 0.09 * spinSign, -240, 240);
          }
        }

        // Ensure piece bounces back inside viewport if released in rubber-band overshoot
        const pad = 8;
        const maxX = Math.max(pad, window.innerWidth - piece.w - pad);
        const maxY = Math.max(pad, window.innerHeight - piece.h - pad);
        if (piece.x < pad) { piece.x = pad; piece.vx = Math.abs(piece.vx) * 0.5; }
        if (piece.x > maxX) { piece.x = maxX; piece.vx = -Math.abs(piece.vx) * 0.5; }
        if (piece.y < pad) { piece.y = pad; piece.vy = Math.abs(piece.vy) * 0.5; }
        if (piece.y > maxY) { piece.y = maxY; piece.vy = -Math.abs(piece.vy) * 0.5; }

        piece.history = [];
        const sfx = sound();
        if (sfx) sfx.release(piece.mass, Math.hypot(piece.vx, piece.vy), piece.id === 'dot', piece.x + piece.w * 0.5);
        checkMovedState();
        startLoop();
      }

      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);

      pieces.push(piece);
    }

    // Hide static fallback img now that interactive SVG pieces are overlaid 1:1
    anchorImg.style.visibility = 'hidden';

    // Re-sync layout on next animation frame in case fonts/viewport settle right after load
    requestAnimationFrame(syncLayout);

    function rubberband(overshoot, dim, c = 0.45) {
      return (overshoot * dim * c) / (dim + c * Math.abs(overshoot));
    }

    function springAllHome() {
      const reduced = isReducedMotion();
      let anyToReset = false;
      for (const p of pieces) {
        if (p.dragging) continue;
        if (p.moved || Math.hypot(p.x - p.homeX, p.y - p.homeY) > 1 || Math.abs(p.rot) > 0.5) {
          anyToReset = true;
        }
        p.moved = false;
        if (reduced) {
          p.x = p.homeX;
          p.y = p.homeY;
          p.rot = 0;
          p.vx = 0;
          p.vy = 0;
          p.vRot = 0;
          p.springHome = false;
          renderPiece(p);
        } else {
          p.springHome = true;
        }
      }
      if (anyToReset) {
        const sfx = sound();
        if (sfx) sfx.reset();
      }
      if (reduced) {
        setResetVisible(false);
      } else {
        startLoop();
      }
    }

    resetBtn.addEventListener('click', springAllHome);

    // Pairwise gentle elastic collision between letters
    function resolveCollisions() {
      for (let i = 0; i < pieces.length; i++) {
        const a = pieces[i];
        if (a.springHome) continue;
        const ar = 0.34 * Math.min(a.w, a.h) + (a.id === 'dot' ? 0.14 * a.w : 0);
        const ax = a.x + a.w * 0.5;
        const ay = a.y + a.h * 0.5;

        for (let j = i + 1; j < pieces.length; j++) {
          const b = pieces[j];
          if (b.springHome) continue;
          // Don't collide two untouched resting letters
          if (!a.moved && !b.moved && !a.dragging && !b.dragging) continue;

          const br = 0.34 * Math.min(b.w, b.h) + (b.id === 'dot' ? 0.14 * b.w : 0);
          const bx = b.x + b.w * 0.5;
          const by = b.y + b.h * 0.5;

          const dx = bx - ax;
          const dy = by - ay;
          const dist = Math.hypot(dx, dy);
          const minDist = ar + br;

          if (dist > 0.001 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;

            const invMa = a.dragging ? 0 : 1 / a.mass;
            const invMb = b.dragging ? 0 : 1 / b.mass;
            const invSum = invMa + invMb;
            if (invSum === 0) continue;

            // Positional separation
            const sepA = overlap * (invMa / invSum);
            const sepB = overlap * (invMb / invSum);
            a.x -= nx * sepA;
            a.y -= ny * sepA;
            b.x += nx * sepB;
            b.y += ny * sepB;

            // Relative velocity along normal (including live velocity of a held piece shoving another!)
            const avx = a.dragging ? a.dragVx * 0.65 : a.vx;
            const avy = a.dragging ? a.dragVy * 0.65 : a.vy;
            const bvx = b.dragging ? b.dragVx * 0.65 : b.vx;
            const bvy = b.dragging ? b.dragVy * 0.65 : b.vy;
            const rvx = bvx - avx;
            const rvy = bvy - avy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const e = Math.min(a.restitution, b.restitution) + 0.1;
              const jImpulse = (-(1 + e) * velAlongNormal) / invSum;
              a.vx -= jImpulse * invMa * nx;
              a.vy -= jImpulse * invMa * ny;
              b.vx += jImpulse * invMb * nx;
              b.vy += jImpulse * invMb * ny;

              // Subtle rotational kick on collision
              const tangentVel = -rvx * ny + rvy * nx;
              if (!a.dragging) a.vRot += clamp(tangentVel * 0.05, -110, 110);
              if (!b.dragging) b.vRot -= clamp(tangentVel * 0.05, -110, 110);

              if (!a.dragging && Math.hypot(a.vx, a.vy) > 12) a.moved = true;
              if (!b.dragging && Math.hypot(b.vx, b.vy) > 12) b.moved = true;

              const sfx = sound();
              if (sfx) {
                sfx.letterHit(
                  `${a.id}:${b.id}`,
                  a.mass,
                  b.mass,
                  Math.abs(velAlongNormal),
                  a.id === 'dot' || b.id === 'dot',
                  (ax + bx) * 0.5
                );
              }
            }
          }
        }
      }
    }

    function tick(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;

      let active = false;
      let anyDragging = false;
      let maxDragSpeed = 0;
      let dragMass = 1;
      let dragCenterX = window.innerWidth * 0.5;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 8;

      for (const p of pieces) {
        // Scale spring (snappy pickup/settle)
        const scaleF = (p.targetScale - p.scale) * 280 - p.vScale * 24;
        p.vScale += scaleF * dt;
        p.scale += p.vScale * dt;
        if (Math.abs(p.targetScale - p.scale) > 0.0008 || Math.abs(p.vScale) > 0.004) {
          active = true;
        } else {
          p.scale = p.targetScale;
          p.vScale = 0;
        }

        if (p.dragging) {
          // Smooth rotation toward subtle live drag tilt; decay drag velocity if hand pauses
          p.rot += (p.targetRot - p.rot) * Math.min(1, dt * 14);
          p.dragVx *= Math.pow(0.82, dt * 60);
          p.dragVy *= Math.pow(0.82, dt * 60);
          const dragSpd = Math.hypot(p.dragVx, p.dragVy);
          anyDragging = true;
          if (dragSpd > maxDragSpeed) {
            maxDragSpeed = dragSpd;
            dragMass = p.mass;
            dragCenterX = p.x + p.w * 0.5;
          }
          renderPiece(p);
          active = true;
          continue;
        }

        if (p.springHome) {
          // Independent X, Y, and Rotation springs back to temir lockup
          const k = 185;
          const d = 19;
          const ax = (p.homeX - p.x) * k - p.vx * d;
          const ay = (p.homeY - p.y) * k - p.vy * d;
          const ar = (0 - p.rot) * k - p.vRot * d;

          p.vx += ax * dt;
          p.vy += ay * dt;
          p.vRot += ar * dt;

          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vRot * dt;

          const settled =
            Math.hypot(p.homeX - p.x, p.homeY - p.y) < 0.35 &&
            Math.hypot(p.vx, p.vy) < 4 &&
            Math.abs(p.rot) < 0.25 &&
            Math.abs(p.vRot) < 2;

          if (settled) {
            p.x = p.homeX;
            p.y = p.homeY;
            p.rot = 0;
            p.vx = 0;
            p.vy = 0;
            p.vRot = 0;
            p.springHome = false;
            p.moved = false;
          } else {
            active = true;
          }
          renderPiece(p);
          continue;
        }

        // Free-flight momentum + wall bounces
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 3 || Math.abs(p.vRot) > 0.4) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vRot * dt;

          const linDamp = Math.pow(p.friction, dt * 60);
          const rotDamp = Math.pow(0.925, dt * 60);
          p.vx *= linDamp;
          p.vy *= linDamp;
          p.vRot *= rotDamp;

          const maxX = Math.max(pad, vw - p.w - pad);
          const maxY = Math.max(pad, vh - p.h - pad);
          let wallImpact = 0;

          if (p.x < pad) {
            wallImpact = Math.max(wallImpact, Math.abs(p.vx));
            p.x = pad;
            p.vx = Math.abs(p.vx) * p.restitution;
            p.vRot += clamp(p.vy * 0.08, -140, 140);
          } else if (p.x > maxX) {
            wallImpact = Math.max(wallImpact, Math.abs(p.vx));
            p.x = maxX;
            p.vx = -Math.abs(p.vx) * p.restitution;
            p.vRot -= clamp(p.vy * 0.08, -140, 140);
          }

          if (p.y < pad) {
            wallImpact = Math.max(wallImpact, Math.abs(p.vy));
            p.y = pad;
            p.vy = Math.abs(p.vy) * p.restitution;
            p.vRot -= clamp(p.vx * 0.08, -140, 140);
          } else if (p.y > maxY) {
            wallImpact = Math.max(wallImpact, Math.abs(p.vy));
            p.y = maxY;
            p.vy = -Math.abs(p.vy) * p.restitution;
            p.vRot += clamp(p.vx * 0.08, -140, 140);
          }

          if (wallImpact > 0) {
            const sfx = sound();
            if (sfx) sfx.wallHit(p.id, p.mass, wallImpact, p.id === 'dot', p.x + p.w * 0.5);
          }

          active = true;
        } else {
          p.vx = 0;
          p.vy = 0;
          p.vRot = 0;
        }
      }

      if (anyDragging) {
        const sfx = sound();
        if (sfx) sfx.updateSlide(maxDragSpeed, dragMass, dragCenterX);
      }

      if (active) {
        resolveCollisions();
        for (const p of pieces) {
          if (!p.dragging) {
            const maxX = Math.max(pad, vw - p.w - pad);
            const maxY = Math.max(pad, vh - p.h - pad);
            p.x = clamp(p.x, pad, maxX);
            p.y = clamp(p.y, pad, maxY);
            renderPiece(p);
          }
        }
        checkMovedState();
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        checkMovedState();
      }
    }

    // Keep home coordinates & sizes synced on resize
    let resizeTimer = null;
    function syncLayout() {
      const r = getAnchorRect();
      const pad = 8;
      for (const p of pieces) {
        const wasAtHome = !p.moved && !p.dragging && !p.springHome;
        p.w = p.fw * r.width;
        p.h = p.fh * r.height;
        p.homeX = r.left + p.fx * r.width;
        p.homeY = r.top + p.fy * r.height;

        p.el.style.width = `${p.w.toFixed(2)}px`;
        p.el.style.height = `${p.h.toFixed(2)}px`;

        if (wasAtHome) {
          p.x = p.homeX;
          p.y = p.homeY;
        } else {
          p.x = clamp(p.x, pad, Math.max(pad, window.innerWidth - p.w - pad));
          p.y = clamp(p.y, pad, Math.max(pad, window.innerHeight - p.h - pad));
        }
        renderPiece(p);
      }
    }

    window.addEventListener('resize', () => {
      if (resizeTimer) cancelAnimationFrame(resizeTimer);
      resizeTimer = requestAnimationFrame(syncLayout);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
