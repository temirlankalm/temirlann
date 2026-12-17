import {
  definePatch,
  ensureReady,
  setMasterVolume,
} from './vendor/web-kits-audio.js';

const hasWebAudio =
  typeof window !== 'undefined' &&
  typeof (window.AudioContext || window.webkitAudioContext) === 'function';

// Declarative tactile sound patch built with @web-kits/audio
const temirPatch = definePatch({
  name: 'temir',
  version: '1.0.0',
  description: 'Matte tactile physics & UI sounds for temr.dev',
  sounds: {
    // Picking up a heavy matte letter tile
    pickup: {
      layers: [
        {
          source: { type: 'sine', frequency: { start: 165, end: 245 } },
          envelope: { attack: 0.002, decay: 0.044, sustain: 0, release: 0.012 },
          gain: 0.16,
        },
        {
          source: { type: 'noise', color: 'pink' },
          filter: { type: 'bandpass', frequency: 1450, resonance: 1.9 },
          envelope: { attack: 0.001, decay: 0.022, sustain: 0, release: 0.006 },
          gain: 0.17,
        },
      ],
    },

    // Soft matte sliding grain while dragging fast across the viewport
    slide: {
      source: { type: 'noise', color: 'pink' },
      filter: {
        type: 'bandpass',
        frequency: 720,
        resonance: 1.5,
      },
      envelope: { attack: 0.024, decay: 0.055, sustain: 0, release: 0.025 },
      gain: 0.085,
    },

    // Throwing a letter with momentum (air flick)
    throw: {
      source: { type: 'noise', color: 'pink' },
      filter: {
        type: 'bandpass',
        frequency: 420,
        resonance: 1.4,
        envelope: { attack: 0.012, peak: 2200, decay: 0.065 },
      },
      envelope: { attack: 0.008, decay: 0.075, sustain: 0, release: 0.025 },
      gain: 0.15,
    },

    // Setting a letter down gently
    drop: {
      layers: [
        {
          source: { type: 'sine', frequency: { start: 185, end: 105 } },
          envelope: { attack: 0.002, decay: 0.042, sustain: 0, release: 0.012 },
          gain: 0.12,
        },
        {
          source: { type: 'noise', color: 'pink' },
          filter: { type: 'lowpass', frequency: 680 },
          envelope: { attack: 0.001, decay: 0.02, sustain: 0, release: 0.006 },
          gain: 0.09,
        },
      ],
    },

    // Viewport wall bounce: warm matte wood/stone knock
    wallHit: {
      layers: [
        {
          source: { type: 'triangle', frequency: { start: 195, end: 94 } },
          filter: { type: 'lowpass', frequency: 520 },
          envelope: { attack: 0.001, decay: 0.068, sustain: 0, release: 0.015 },
          gain: 0.28,
        },
        {
          source: {
            type: 'sine',
            frequency: { start: 380, end: 270 },
            fm: { ratio: 1.41, depth: 32 },
          },
          envelope: { attack: 0, decay: 0.032, sustain: 0, release: 0.008 },
          gain: 0.09,
        },
        {
          source: { type: 'noise', color: 'pink' },
          filter: { type: 'bandpass', frequency: 1450, resonance: 1.8 },
          envelope: { attack: 0, decay: 0.018, sustain: 0, release: 0.005 },
          gain: 0.24,
        },
      ],
    },

    // Crimson dot wall bounce: lighter terracotta/ceramic marble tap
    wallHitDot: {
      layers: [
        {
          source: {
            type: 'sine',
            frequency: { start: 430, end: 260 },
            fm: { ratio: 2.15, depth: 45 },
          },
          envelope: { attack: 0, decay: 0.048, sustain: 0, release: 0.012 },
          gain: 0.2,
        },
        {
          source: { type: 'noise', color: 'white' },
          filter: { type: 'bandpass', frequency: 2600, resonance: 2.6 },
          envelope: { attack: 0, decay: 0.015, sustain: 0, release: 0.005 },
          gain: 0.19,
        },
      ],
    },

    // Letter-to-letter collision: slate/ceramic tile clack
    letterHit: {
      layers: [
        {
          source: {
            type: 'sine',
            frequency: { start: 350, end: 285 },
            fm: { ratio: 2.24, depth: 48 },
          },
          envelope: { attack: 0, decay: 0.052, sustain: 0, release: 0.012 },
          gain: 0.2,
        },
        {
          source: { type: 'sine', frequency: { start: 760, end: 640 } },
          envelope: { attack: 0, decay: 0.026, sustain: 0, release: 0.008 },
          gain: 0.08,
        },
        {
          source: { type: 'noise', color: 'white' },
          filter: { type: 'bandpass', frequency: 2200, resonance: 2.4 },
          envelope: { attack: 0, decay: 0.014, sustain: 0, release: 0.004 },
          gain: 0.23,
        },
      ],
    },

    // Reset spring home: subtle stereo ascending magnetic triad (D4 - F#4 - A4)
    reset: {
      layers: [
        {
          source: { type: 'sine', frequency: { start: 288, end: 293.66 } },
          envelope: { attack: 0.004, decay: 0.11, sustain: 0, release: 0.03 },
          gain: 0.075,
          pan: -0.25,
          delay: 0,
        },
        {
          source: { type: 'sine', frequency: { start: 364, end: 369.99 } },
          envelope: { attack: 0.004, decay: 0.11, sustain: 0, release: 0.03 },
          gain: 0.075,
          pan: 0,
          delay: 0.036,
        },
        {
          source: { type: 'sine', frequency: { start: 434, end: 440.0 } },
          envelope: { attack: 0.004, decay: 0.12, sustain: 0, release: 0.035 },
          gain: 0.075,
          pan: 0.25,
          delay: 0.072,
        },
      ],
    },

    // Tactile UI click for buttons & links (inspired by @web-kits/audio mechanical + core)
    click: {
      layers: [
        {
          source: { type: 'noise', color: 'white' },
          filter: { type: 'bandpass', frequency: 2800, resonance: 3.2 },
          envelope: { attack: 0, decay: 0.016, sustain: 0, release: 0.005 },
          gain: 0.16,
        },
        {
          source: { type: 'sine', frequency: { start: 460, end: 180 } },
          envelope: { attack: 0, decay: 0.022, sustain: 0, release: 0.006 },
          gain: 0.1,
        },
      ],
    },
  },
});

const lastPlayed = new Map();
let initialized = false;
let activeSlideVoice = null;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function canTrigger(key, cooldownMs) {
  const now = performance.now();
  const prev = lastPlayed.get(key);
  if (prev !== undefined && now - prev < cooldownMs) return false;
  lastPlayed.set(key, now);
  return true;
}

function screenPan(clientX) {
  if (typeof clientX !== 'number' || !Number.isFinite(clientX) || !window.innerWidth) {
    return 0;
  }
  const norm = (clientX / window.innerWidth) * 2 - 1;
  return clamp(norm * 0.72, -0.78, 0.78);
}

function massToDetune(mass = 1) {
  return clamp(Math.round(-600 * Math.log2(Math.max(mass, 0.25))), -260, 420);
}

function vibrate(ms) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(ms); } catch {}
  }
}

function unlock() {
  if (!hasWebAudio) return false;
  try {
    ensureReady({ latencyHint: 'interactive' }).catch(() => {});
    if (!initialized) {
      initialized = true;
      setMasterVolume(0.84);
    }
    return true;
  } catch {
    return false;
  }
}

function safePlay(name, opts) {
  if (!unlock()) return null;
  try {
    return temirPatch.play(name, opts);
  } catch {
    return null;
  }
}

// 1. Letter pickup
function pickup(mass = 1, isDot = false, clientX) {
  safePlay('pickup', {
    detune: isDot ? 480 : massToDetune(mass),
    pan: screenPan(clientX),
    jitter: { detune: 45, volume: 0.06 },
  });
  vibrate(6);
}

// 2. Matte drag slide grains (velocity-gated, auto-fading)
function updateSlide(speedPxPerSec = 0, mass = 1, clientX) {
  if (!initialized || speedPxPerSec < 110) {
    return;
  }
  if (!canTrigger('slide-grain', 72)) return;

  const norm = clamp((speedPxPerSec - 110) / 1450, 0.15, 1);
  activeSlideVoice = safePlay('slide', {
    velocity: norm,
    volume: 0.55 + norm * 0.45,
    detune: massToDetune(mass) * 0.35,
    pan: screenPan(clientX),
    jitter: { volume: 0.1 },
  });
}

function stopSlide() {
  if (activeSlideVoice) {
    try { activeSlideVoice.stop(0.025); } catch {}
    activeSlideVoice = null;
  }
}

// 3. Release / throw
function release(mass = 1, speed = 0, isDot = false, clientX) {
  stopSlide();
  const pan = screenPan(clientX);

  if (speed > 240) {
    const norm = clamp((speed - 240) / 1800, 0.28, 1);
    safePlay('throw', {
      velocity: norm,
      pan,
      jitter: { volume: 0.08 },
    });
  } else {
    safePlay('drop', {
      detune: isDot ? 420 : massToDetune(mass),
      pan,
      jitter: { detune: 40, volume: 0.06 },
    });
  }
}

// 4. Viewport wall bounce
function wallHit(pieceId, mass = 1, impactSpeed = 0, isDot = false, clientX) {
  if (impactSpeed < 38) return;
  if (!canTrigger(`wall:${pieceId}`, 48)) return;

  const velocity = clamp((impactSpeed - 35) / 1150, 0.18, 1);
  const pan = screenPan(clientX);

  if (isDot) {
    safePlay('wallHitDot', {
      velocity,
      pan,
      jitter: { detune: 75, volume: 0.08 },
    });
  } else {
    safePlay('wallHit', {
      velocity,
      detune: massToDetune(mass),
      pan,
      jitter: { detune: 65, volume: 0.08 },
    });
  }

  if (velocity > 0.32) vibrate(8);
}

// 5. Letter-to-letter collision
function letterHit(pairKey, massA = 1, massB = 1, impactSpeed = 0, hasDot = false, clientX) {
  if (impactSpeed < 30) return;
  if (!canTrigger(`pair:${pairKey}`, 58)) return;

  const velocity = clamp((impactSpeed - 28) / 1000, 0.2, 1);
  const avgMass = (massA + massB) * 0.5;

  safePlay('letterHit', {
    velocity,
    detune: hasDot ? 420 : massToDetune(avgMass),
    pan: screenPan(clientX),
    jitter: { detune: 80, volume: 0.08 },
  });

  if (velocity > 0.28) vibrate(6);
}

// 6. Reset spring chime
function reset() {
  if (!canTrigger('reset', 160)) return;
  stopSlide();
  safePlay('reset');
  vibrate(8);
}

// 7. Crisp UI click for all buttons & links
function click(clientX) {
  if (!canTrigger('ui-click', 35)) return;
  safePlay('click', {
    pan: screenPan(clientX) * 0.45,
    jitter: { detune: 50, volume: 0.06 },
  });
  vibrate(4);
}

// Global delegation for every link & button across the site
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const target = e.target && e.target.closest ? e.target.closest('a, button') : null;
  if (!target) return;
  if (target.classList.contains('temir-reset')) return;
  click(e.clientX);
}, { capture: true, passive: true });

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const el = document.activeElement;
  if (!el || !el.matches || !el.matches('a, button')) return;
  if (el.classList.contains('temir-reset')) return;
  const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
  click(rect ? rect.left + rect.width * 0.5 : undefined);
}, { capture: true, passive: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSlide();
});
window.addEventListener('blur', stopSlide);

window.TemirSound = {
  patch: temirPatch,
  pickup,
  release,
  wallHit,
  letterHit,
  reset,
  click,
  updateSlide,
  stopSlide,
};
