// ---------- Audio boot (same unlock flow as reference) ----------
StartAudioContext(Tone.context, window);

// ---------- Synth graph: two “voices” panned L/R ----------
const volume = new Tone.Volume(-12);

// Left side: slightly left
const leftPanner = new Tone.Panner(-0.6);
const leftSynth  = new Tone.PolySynth(8, Tone.Synth).chain(leftPanner, volume, Tone.Master);

// Right side: slightly right
const rightPanner = new Tone.Panner(0.6);
const rightSynth  = new Tone.PolySynth(8, Tone.Synth).chain(rightPanner, volume, Tone.Master);

// Optional: timbre contrast + tiny detune for width
leftSynth.set({ oscillator: { type: "sine"     }, detune: -4 });
rightSynth.set({ oscillator: { type: "triangle" }, detune:  4  });

// Global mute persisted like the reference
Tone.Master.mute = localStorage.getItem("mute") === "true";

function updateMuteBtn() {
  const btn = document.getElementById("mute");
  if (btn) btn.textContent = Tone.Master.mute ? "SOUND ON" : "MUTE";
}
updateMuteBtn();

// ---------- Passages ----------
const leftPassage  = "lovemaking, dancing, feasting, dreaming, warring, hitting, parting, confessing, eating, gazing, spilling, peeing, acting, pacing, hunting, deciding, fleeting, joining, imagining, training, selling, kissing, pooping, waiting, testing, quitting, typing, sneezing, orbiting, glueing, skipping, rinsing, muttering, spinning, googling, leaking, brushing, blinking, gnawing, uploading, whispering, flickering, gardening, whistling, dissolving, jogging, copying, melting, hammering, sweeping, zooming, staring, stacking, drifting, collecting, wandering, repeating, glowing, clicking, watering, inventing, twitching, unraveling, frying, spilling, tossing, mending, gliding, scrolling, burping, shadowing, waiting, testing, rusting, juggling, chewing.";
const rightPassage = "Here, there, here—, here, there, there—here. \ There, here; here there here. There-here, here-there. Here, not-here, there. \ Here, there, here, there, here—there—here—. \ Here? There. There? Here. Here-there, there-here. \ Here again, there before, there-again, here-before. \ Herehere, therethere, here, there, there, there-here-here. \ Here / there / here / there // here-there. \ There here there, there here there. \ Here... there... here—there—here. \ Newly Formed Semi-Colon Fall, 2025."
function renderPassage(containerId, text) {
  const el = document.getElementById(containerId);
  if (!el) {
    console.error(`Missing element #${containerId}`);
    return [];
  }
  el.innerHTML = tokenize(text)
    .map((w,i) => `<span class="w" data-i="${i}">${w}</span>`)
    .join(' ');
  return el.querySelectorAll('.w');
}


function tokenize(s) {
  // keep punctuation attached (simple split on spaces)
  return s.trim().split(/\s+/);
}

const leftWords  = renderPassage("left-text", leftPassage);
const rightWords = renderPassage("right-text", rightPassage);
// --- Spiral layout helpers ---
// --- Spiral layout helpers (tighter + configurable) ---
// --- Spiral layout with simple collision avoidance ---
// Spiral layout with collision avoidance — positions ONLY (no reveal)
function layoutSpiral(containerEl, words, opts = {}) {
  if (!containerEl || !words?.length) return;

  const rect = containerEl.getBoundingClientRect();
  const cx = rect.width / 2;
  const cy = rect.height / 2;

  const turns       = opts.turns ?? 2;
  const thetaStart  = opts.thetaStart ?? Math.PI/2;
  const direction   = opts.direction ?? 1;       // 1 CW, -1 CCW
  const startAt     = opts.startAt ?? "center";  // "center" | "end"
  const density     = opts.density ?? 2.2;
  const radialScale = opts.radialScale ?? 0.32;
  const minGapPx    = opts.minGapPx ?? 8;

  const thetaSpan      = direction * (Math.PI * 2 * turns);
  const effectiveSteps = Math.max(Math.round(words.length * density), words.length);
  const baseStep       = thetaSpan / Math.max(effectiveSteps - 1, 1);

  const maxR = radialScale * Math.min(rect.width, rect.height);
  const a = 8;
  const b = (maxR - a) / Math.max(Math.abs(thetaSpan), 1);

  const order = (startAt === "end") ? [...words].reverse() : [...words];

  const placed = [];
  const overlapsAny = (r) =>
    placed.some(p =>
      !(r.right  + minGapPx < p.left   ||
        r.left   - minGapPx > p.right  ||
        r.bottom + minGapPx < p.top    ||
        r.top    - minGapPx > p.bottom));

  let theta = thetaStart;

  order.forEach((span) => {
    // Try multiple theta nudges until this word fits
    let tries = 0;
    while (tries < 200) {
      const travelled = Math.abs(theta - thetaStart);
      const r = a + b * travelled;
      const x = cx + r * Math.cos(theta);
      const y = cy + r * Math.sin(theta);

      // place candidate
      span.style.left = `${x}px`;
      span.style.top  = `${y}px`;

      // we can measure even at opacity:0
      const w = span.offsetWidth || 0;
      const h = span.offsetHeight || 0;

      const rectWord = { left: x - w/2, right: x + w/2, top: y - h/2, bottom: y + h/2 };
      if (!overlapsAny(rectWord)) { placed.push(rectWord); break; }

      theta += direction * baseStep * 0.6; // small nudge to find free spot
      tries++;
    }
    theta += direction * baseStep; // next nominal step
  });
}

// Lay out both panes (e.g., left clockwise, right counter-clockwise)
const leftContainer  = document.getElementById("left-text");
const rightContainer = document.getElementById("right-text");

// Left: start from center (index 0 near center → outward)
layoutSpiral(leftContainer,  leftWords,  {
  turns: 2,
  thetaStart: Math.PI / 2,  // rotate whole figure if you like
  direction:  1,
  startAt: "center"
});

// Right: start from end (index 0 at outer rim → inward)
layoutSpiral(rightContainer, rightWords, {
  turns: 2,
  thetaStart: Math.PI / 2,
  direction: -1,
  startAt: "end"
});

// Keep it responsive
window.addEventListener("resize", () => {
  layoutSpiral(leftContainer,  leftWords,  { turns: 2, thetaStart: Math.PI/2, direction:  1, startAt: "center" });
  layoutSpiral(rightContainer, rightWords, { turns: 2, thetaStart: Math.PI/2, direction: -1, startAt: "end" });
});



// ---------- LEFT palette (source) ----------
let leftNotes = Tone.Frequency("G2").harmonize([0, 2, 4, 5, 7, 12, 14, 16, 17, 19, 24]);
leftNotes     = leftNotes.concat([...leftNotes].reverse());

// ---------- RIGHT palette (inversion of LEFT around a pivot) ----------
const pivotMidi = Tone.Frequency("G3").toMidi(); // <-- change pivot to taste

function invertMidi(m) {                // inversion: m' = 2*pivot - m
  return 2 * pivotMidi - m;
}
function clampToRange(m, min=42, max=76) { // keep notes within a comfy range
  while (m < min) m += 12;
  while (m > max) m -= 12;
  return m;
}

let rightNotes = leftNotes.map(f => {
  const mIn  = Tone.Frequency(f).toMidi();
  const mInv = clampToRange(invertMidi(mIn));
  return Tone.Frequency(mInv, "midi").toFrequency();
});

// ---------- Mapping helpers ----------
function hashWord(w) {
  let h = 0;
  for (let i = 0; i < w.length; i++) h = (h * 31 + w.charCodeAt(i)) | 0;
  return Math.abs(h);
}

// Build “triad-ish” chords from a palette by index
function chordFromPalette(word, index, palette, steps=[0,3,6]) {
  const base = (hashWord(word) + index) % palette.length;
  return steps.map(s => palette[(base + s + palette.length) % palette.length]);
}

// punctuation-based duration/velocity
function wordParams(word) {
  let dur =1, vel = 0.75;
  if (/[.,;!?]$/.test(word)) { dur += 0.15; vel = 0.9; }
  return { dur, vel };
}

// ---------- Play functions ----------
function playLeft(i) {
  if (Tone.context.state !== "running") return;
  const el = leftWords[i];
  const word = el.textContent;
  const chord = chordFromPalette(word, i, leftNotes, [0,3,6]);
  const { dur, vel } = wordParams(word);
  el.classList.add("playing");
  leftSynth.triggerAttackRelease(chord, dur, undefined, vel);
  setTimeout(() => el.classList.remove("playing"), dur * 1000 + 60);
}

function playRight(i) {
  if (Tone.context.state !== "running") return;
  const el = rightWords[i];
  const word = el.textContent;
  // Use the *inverted* palette for the right side:
  const chord = chordFromPalette(word, i, rightNotes, [0,3,6]);
  const { dur, vel } = wordParams(word);
  el.classList.add("playing");
  rightSynth.triggerAttackRelease(chord, dur, undefined, vel);
  setTimeout(() => el.classList.remove("playing"), dur * 1000 + 60);
}

// Click to play individual words
leftWords.forEach((el)  => el.addEventListener('click',  () => {
  el.classList.add('show');
  playLeft(+el.dataset.i);
}));
rightWords.forEach((el) => el.addEventListener('click', () => {
  el.classList.add('show');
  playRight(+el.dataset.i);
}));


// ---------- Controls ----------
const startBtn    = document.getElementById("start");
const muteBtn     = document.getElementById("mute");
const autoLeftBtn = document.getElementById("auto-left");
const autoRightBtn= document.getElementById("auto-right");
const autoBothBtn = document.getElementById("auto-both");

if (startBtn) startBtn.addEventListener("click", async () => {
  if (Tone.context.state === "suspended") await Tone.context.resume();
});

if (muteBtn) muteBtn.addEventListener("click", () => {
  Tone.Master.mute = !Tone.Master.mute;
  localStorage.setItem("mute", String(Tone.Master.mute));
  updateMuteBtn();
});

// Sequential autoplay helper
function autoplay(words, playFn, baseDelay = 210) {
  let i = 0;
  function tick() {
    if (i >= words.length) return;

    const span = words[i];

    // 1) reveal the word
    span.classList.add('show');

    // 2) play its sound
    playFn(i);

    // 3) pacing: add a tad more time at sentence ends
    const extra = /[.?!]$/.test(span.textContent) ? 260 : 0;

    i++;
    setTimeout(tick, baseDelay + extra);
  }
  tick();
}


if (autoLeftBtn) autoLeftBtn.addEventListener("click", () => {
  if (Tone.context.state === "suspended") return;
  autoplay(leftWords, playLeft, 350);
});

if (autoRightBtn) autoRightBtn.addEventListener("click", () => {
  if (Tone.context.state === "suspended") return;
  autoplay(rightWords, playRight, 350);
});

if (autoBothBtn) autoBothBtn.addEventListener("click", () => {
  if (Tone.context.state === "suspended") return;
  // Stagger starts slightly so ears can separate streams
  autoplay(leftWords, playLeft, 200);
  setTimeout(() => autoplay(rightWords, playRight, 220), 140);
});
// Toggle bottom-left menu open/close
const menuToggle = document.getElementById('menu-toggle');
const menuContainer = document.querySelector('.bottom-menu');

menuToggle.addEventListener('click', () => {
  const isOpen = menuContainer.classList.toggle('open');
  menuToggle.textContent = isOpen ? '–' : '+';
});
