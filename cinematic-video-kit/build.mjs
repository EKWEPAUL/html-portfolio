#!/usr/bin/env node
// Cinematic Video Kit: turns edit.json into a HyperFrames index.html in one of two house styles.
//   node build.mjs [edit.json] [out.html]
// Styles:
//   "hype-montage"  - fast travel montage: beat-locked cuts, zoom-blur punches, invert flashes,
//                     light-leak sweeps, whip pans, stutter bursts, B&W cold open, punchy teal/orange grade.
//   "short-cinema"  - slow "Moments / Short Cinema" piece: 4-beat hard cuts, rounded frame, golden
//                     filmic grade with grain, serif gold title stack, gentle push-ins.
// See STYLE-GUIDE.md for the measured spec behind every number here.
import fs from "node:fs";
import path from "node:path";

const editPath = process.argv[2] || "edit.json";
const outPath = process.argv[3] || "index.html";
const E = JSON.parse(fs.readFileSync(editPath, "utf8"));

const W = E.width || 1920;
const H = E.height || 1080;
const FPS = E.fps || 30;
const style = E.style || "hype-montage";
const bpm = E.bpm || (style === "short-cinema" ? 71 : 138);
const beat = 60 / bpm;
const offset = E.beatOffset || 0; // seconds to the first downbeat in the music
const handle = E.handle || "@yourhandle";
const brand = E.brand || "YOUR BRAND";
const clips = E.clips || [];
if (!clips.length) throw new Error("edit.json needs at least one clip in clips[]");

const q = (t) => Math.floor(t * FPS) / FPS; // snap to frame, rounded down
const r3 = (n) => Number(n.toFixed(4));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

// ---------- grades (applied as data-color-grading, the HyperFrames media-treatment payload) ----------
const GRADES = {
  "hype-montage": {
    preset: "deep-contrast",
    intensity: 1,
    adjust: { contrast: 0.22, blacks: -0.1, highlights: -0.06, temperature: 0.06, saturation: 0.18, vibrance: 0.2 },
    details: { vignette: 0.22, grain: 0.1 },
    effects: { chromaticAberration: 0.08 },
  },
  "hype-mono": { preset: "mono-clean", intensity: 1, adjust: { contrast: 0.15 }, details: { vignette: 0.25, grain: 0.15 } },
  "short-cinema": {
    preset: "warm-daylight",
    intensity: 1,
    adjust: { exposure: -0.05, contrast: -0.04, highlights: -0.12, blacks: 0.05, temperature: 0.16, tint: 0.03, saturation: -0.06, vibrance: 0.08 },
    details: { vignette: 0.3, grain: 0.22, grainSize: 0.35 },
    effects: { bloom: 0.35 },
  },
  "short-cinema-dark": {
    preset: "warm-daylight",
    intensity: 1,
    adjust: { exposure: -0.45, contrast: -0.02, blacks: 0.04, temperature: 0.04, saturation: -0.12 },
    details: { vignette: 0.4, grain: 0.22, grainSize: 0.35 },
  },
};
const gradeAttr = (g, override) => {
  const payload = override ? { ...GRADES[g], ...override } : GRADES[g];
  return `data-color-grading='${JSON.stringify(payload)}'`;
};

// ---------- timing ----------
// Each clip: { src, beats, mediaStart, transition, speed, grade }
// Hype: default 4 beats per shot; transition per cut cycles through the montage vocabulary.
// Cinema: default 4 beats per shot (~3.4 s at 71 BPM), hard cuts.
const HYPE_CYCLE = ["zoom", "invert", "leak", "whip", "zoom", "stutter", "invert", "leak"];
let t = 0;
const shots = [];
clips.forEach((c, i) => {
  const beats = c.beats ?? (style === "short-cinema" ? 4 : 4);
  const firstExtra = i === 0 ? offset : 0;
  const start = q(t);
  const dur = q(t + firstExtra + beats * beat) - start;
  shots.push({
    ...c,
    i,
    start,
    dur: r3(dur),
    trans: c.transition || (style === "short-cinema" ? "cut" : HYPE_CYCLE[i % HYPE_CYCLE.length]),
  });
  t = start + dur;
});
const bodyEnd = t;
const outroDur = style === "short-cinema" ? (E.endCard === false ? 1.5 : 5) : 6;
const total = r3(q(bodyEnd + outroDur));

// ---------- markup ----------
const radius = style === "short-cinema" ? 44 : 0;
const video = (s, extra = "", g = s.grade || style, gOverride) =>
  `<video id="v${s.i}${extra}" class="clip" src="${esc(s.src)}" muted playsinline data-start="${s.start}" data-duration="${s.dur}"` +
  ` data-media-start="${r3(s.mediaStart || 0)}"${s.speed ? ` data-playback-rate="${s.speed}"` : ""} data-track-index="1" ${gradeAttr(g, gOverride)}></video>`;

let shotsHtml = "";
for (const s of shots) {
  if (style === "hype-montage" && s.i === 0 && E.monoOpen !== false) {
    // B&W cold open for the first 2 beats, then the colour version takes over with a zoom punch.
    const monoDur = r3(q(Math.min(s.dur * 0.55, 2 * beat + offset)));
    const mono = { ...s, dur: monoDur };
    const col = { ...s, start: r3(q(s.start + monoDur)), dur: r3(s.dur - q(monoDur)), mediaStart: (s.mediaStart || 0) + monoDur * (s.speed || 1) };
    shotsHtml += `<div class="cam" id="cam0m"><div class="punch" id="p0m">${video(mono, "m", "hype-mono")}</div></div>\n`;
    shotsHtml += `<div class="cam" id="cam0"><div class="punch" id="p0">${video(col)}</div></div>\n`;
    s.colourStart = col.start;
    continue;
  }
  const g = style === "short-cinema" && s.i === 0 && E.title !== false ? "short-cinema-dark" : s.grade || style;
  shotsHtml += `<div class="cam" id="cam${s.i}"><div class="punch" id="p${s.i}">${video(s, "", g)}</div></div>\n`;
}

const music = E.music
  ? `<audio id="music" class="clip" src="${esc(E.music)}" data-start="0" data-duration="${total}" data-media-start="${r3(E.musicStart || 0)}" data-volume="${E.musicVolume ?? 1}" data-fade-in="0.4" data-fade-out="1.5" data-track-index="9"></audio>`
  : "";

const titleCfg = E.titleCard || {};
const titleHtml =
  style === "short-cinema" && E.title !== false
    ? `<div id="titles" class="clip" data-start="0" data-duration="${r3(shots[0].start + shots[0].dur)}" data-track-index="5">
  <div id="t-kicker">${esc(titleCfg.kicker || "MOMENTS")}</div>
  <div id="t-main"><span id="t-l1">${esc(titleCfg.line1 || "SHORT")}</span><span id="t-l2">${esc(titleCfg.line2 || "CINEMA")}</span></div>
  <div id="t-credit">${esc(titleCfg.credit || "Archived by " + (E.creditName || "yourname"))}</div>
</div>`
    : "";

const outroStart = r3(q(bodyEnd));
const thanksDur = style === "short-cinema" ? 0 : 2.4;
const endStart = r3(q(outroStart + thanksDur));
const outroHtml = `
${thanksDur ? `<div id="thanks" class="clip" data-start="${outroStart}" data-duration="${r3(thanksDur)}" data-track-index="6"><div id="thanks-in">${esc(E.outroText || "THANK YOU")}</div><div id="thanks-wash"></div></div>` : ""}
${E.endCard === false ? "" : `<div id="endcard" class="clip" data-start="${endStart}" data-duration="${r3(total - endStart)}" data-track-index="7">
  <div id="ec-in">
    <div id="ec-brand">${esc(brand)}</div>
    <div id="ec-bar"><div class="ec-fringe c"></div><div class="ec-fringe m"></div><div id="ec-field"><span id="ec-icon">&#9906;</span><span id="ec-text">${esc(handle)}</span><span id="ec-caret"></span></div></div>
  </div>${E.musicCredit ? `<div id="ec-credit">${esc(E.musicCredit)}</div>` : ""}
</div>`}`;

const watermark = (E.watermark ?? style !== "short-cinema") ? `<div id="wm" class="clip" data-layout-ignore data-start="0" data-duration="${r3(q(bodyEnd))}" data-track-index="4">${esc(E.watermarkText || brand)}</div>` : "";

// ---------- timeline script ----------
const js = [];
const T = (n) => r3(n);
if (style === "hype-montage") {
  // Every shot: slow push-in so nothing is static.
  for (const s of shots) js.push(`tl.fromTo("#cam${s.i}", {scale:1.0}, {scale:1.08, duration:${T(s.dur)}, ease:"none"}, ${s.colourStart ?? s.start});`);
  if (shots[0].colourStart) {
    const c = shots[0].colourStart;
    js.push(`tl.fromTo("#cam0m", {scale:1}, {scale:1.06, duration:${T(c - shots[0].start)}, ease:"none"}, ${shots[0].start});`);
    js.push(`tl.fromTo("#v0m", {"--hf-color-grading-blur":0}, {"--hf-color-grading-blur":0.7, duration:0.14, ease:"power2.in"}, ${T(c - 0.14)});`);
    js.push(`tl.fromTo("#p0", {scale:1.35}, {scale:1.0, duration:0.3, ease:"expo.out", immediateRender:false}, ${c});`);
    js.push(`tl.fromTo("#v0", {"--hf-color-grading-blur":0.8}, {"--hf-color-grading-blur":0, duration:0.3, ease:"expo.out", immediateRender:false}, ${c});`);
  }
  for (let k = 1; k < shots.length; k++) {
    const a = shots[k - 1], b = shots[k], cut = b.start;
    switch (b.trans) {
      case "zoom": // zoom-blur punch: outgoing rushes in & smears, incoming lands from big
        js.push(`tl.to("#p${a.i}", {scale:1.3, duration:0.16, ease:"power3.in"}, ${T(cut - 0.16)});`);
        js.push(`tl.fromTo("#v${a.i}", {"--hf-color-grading-blur":0}, {"--hf-color-grading-blur":0.8, duration:0.16, ease:"power2.in", immediateRender:false}, ${T(cut - 0.16)});`);
        js.push(`tl.fromTo("#p${b.i}", {scale:1.35}, {scale:1.0, duration:0.32, ease:"expo.out", immediateRender:false}, ${cut});`);
        js.push(`tl.fromTo("#v${b.i}", {"--hf-color-grading-blur":0.8}, {"--hf-color-grading-blur":0, duration:0.3, ease:"expo.out", immediateRender:false}, ${cut});`);
        js.push(`tl.set("#flash", {opacity:0.55}, ${cut}); tl.to("#flash", {opacity:0, duration:0.12}, ${T(cut + 1 / FPS)});`);
        break;
      case "invert": // 2-frame negative flash on the hit
        js.push(`tl.set("#invert", {opacity:1}, ${cut}); tl.set("#invert", {opacity:0}, ${T(cut + 2 / FPS)});`);
        js.push(`tl.fromTo("#p${b.i}", {scale:1.12}, {scale:1.0, duration:0.25, ease:"power3.out", immediateRender:false}, ${cut});`);
        break;
      case "leak": // warm light-leak wash with the sliding rounded frame
        js.push(`tl.set("#leak", {xPercent:-30}, ${T(cut - 0.22)}); tl.to("#leak", {opacity:0.95, xPercent:0, duration:0.22, ease:"power2.out"}, ${T(cut - 0.22)});`);
        js.push(`tl.to("#leak", {opacity:0, xPercent:25, duration:0.45, ease:"power2.in"}, ${cut});`);
        js.push(`tl.set("#leakframe", {x:-260}, ${T(cut - 0.12)}); tl.to("#leakframe", {opacity:1, x:0, duration:0.25, ease:"power3.out"}, ${T(cut - 0.12)});`);
        js.push(`tl.to("#leakframe", {opacity:0, x:220, duration:0.35, ease:"power2.in"}, ${T(cut + 0.2)});`);
        break;
      case "whip": // horizontal whip pan
        js.push(`tl.to("#p${a.i}", {x:-${W * 0.12}, scale:1.3, duration:0.14, ease:"power3.in"}, ${T(cut - 0.14)});`);
        js.push(`tl.fromTo("#v${a.i}", {"--hf-color-grading-blur":0}, {"--hf-color-grading-blur":0.9, duration:0.14, immediateRender:false}, ${T(cut - 0.14)});`);
        js.push(`tl.fromTo("#p${b.i}", {x:${W * 0.12}, scale:1.3}, {x:0, scale:1, duration:0.24, ease:"power3.out", immediateRender:false}, ${cut});`);
        js.push(`tl.fromTo("#v${b.i}", {"--hf-color-grading-blur":0.9}, {"--hf-color-grading-blur":0, duration:0.24, immediateRender:false}, ${cut});`);
        break;
      case "stutter": // 3 half-beat exposure stabs + micro zooms on the incoming shot
        for (let j = 0; j < 3; j++) {
          const at = T(cut + j * beat * 0.5);
          js.push(`tl.set("#v${b.i}", {"--hf-color-grading-exposure":${0.6 - j * 0.2}}, ${at}); tl.to("#v${b.i}", {"--hf-color-grading-exposure":0, duration:${T(beat * 0.4)}, ease:"power2.out"}, ${T(at + 1 / FPS)});`);
          js.push(`tl.set("#p${b.i}", {scale:${1.18 - j * 0.06}}, ${at}); tl.to("#p${b.i}", {scale:1.0, duration:${T(beat * 0.5 - 2 / FPS)}, ease:"power3.out"}, ${T(at + 1 / FPS)});`);
        }
        break;
      default:
        break; // hard cut
    }
  }
  // Outro: white blow-out, colour wash, serif THANK YOU, then the end card.
  const last = shots[shots.length - 1];
  js.push(`tl.to("#v${last.i}", {"--hf-color-grading-exposure":1.6, duration:0.4, ease:"power2.in"}, ${T(outroStart - 0.4)});`);
  js.push(`tl.fromTo("#thanks-wash", {opacity:1}, {opacity:0, duration:0.9, ease:"power2.out"}, ${outroStart});`);
  js.push(`tl.fromTo("#thanks-in", {opacity:0, scale:0.94}, {opacity:1, scale:1, duration:1.2, ease:"power2.out"}, ${T(outroStart + 0.5)});`);
} else {
  // Short cinema: gentle push-ins, hard cuts, titles on the beat.
  for (const s of shots) js.push(`tl.fromTo("#cam${s.i}", {scale:1.0}, {scale:${s.push ?? 1.06}, duration:${T(s.dur)}, ease:"none"}, ${s.start});`);
  if (E.title !== false) {
    const b0 = offset;
    js.push(`tl.fromTo("#t-kicker", {opacity:0, scale:1.08}, {opacity:0.9, scale:1, duration:1.0, ease:"power2.out"}, ${T(b0 + beat * 1)});`);
    js.push(`tl.fromTo("#t-l1", {opacity:0, y:14}, {opacity:1, y:0, duration:0.7, ease:"power3.out"}, ${T(b0 + beat * 2)});`);
    js.push(`tl.fromTo("#t-l2", {opacity:0, y:14}, {opacity:1, y:0, duration:0.7, ease:"power3.out"}, ${T(b0 + beat * 2.75)});`);
    js.push(`tl.fromTo("#t-credit", {opacity:0}, {opacity:0.85, duration:0.9, ease:"power2.out"}, ${T(b0 + beat * 3.5)});`);
    const out = shots[0].start + shots[0].dur;
    js.push(`tl.to("#titles > *", {opacity:0, duration:0.35, ease:"power2.in"}, ${T(out - 0.4)});`);
  }
  const last = shots[shots.length - 1];
  js.push(`tl.to("#cam${last.i}", {opacity:0, duration:0.8, ease:"power1.in"}, ${T(outroStart - 0.8)});`);
}
if (E.endCard !== false) {
  const txt = JSON.stringify(handle);
  js.push(`tl.fromTo("#ec-brand", {opacity:0, y:20}, {opacity:1, y:0, duration:0.6, ease:"power3.out"}, ${T(endStart + 0.2)});`);
  js.push(`tl.fromTo("#ec-bar", {opacity:0, scaleX:0.2}, {opacity:1, scaleX:1, duration:0.5, ease:"expo.out"}, ${T(endStart + 0.6)});`);
  js.push(`tl.fromTo("#ec-text", {clipPath:"inset(0 100% 0 0)"}, {clipPath:"inset(0 0% 0 0)", duration:${T(handle.length * 0.07)}, ease:"steps(${handle.length})"}, ${T(endStart + 1.2)});`);
  js.push(`tl.fromTo("#ec-caret", {x:0}, {x:0, opacity:0, duration:0.25, ease:"steps(1)", repeat:${Math.floor((total - endStart) / 0.5)}, yoyo:true}, ${T(endStart + 0.6)});`);
  js.push(`tl.fromTo(".ec-fringe.c", {x:-6}, {x:-3, duration:0.4}, ${T(endStart + 0.6)}); tl.fromTo(".ec-fringe.m", {x:6}, {x:3, duration:0.4}, ${T(endStart + 0.6)});`);
}

const cinema = style === "short-cinema";
const html = `<!doctype html>
<html lang="en" data-resolution="${W < H ? "portrait" : "landscape"}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <!-- Generated by build.mjs from ${path.basename(editPath)} (style: ${style}, ${bpm} BPM). Edit edit.json and rebuild. -->
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root {
        --ground: ${cinema ? "#000" : "#000"};
        --ink: #ffffff;
        --gold: ${E.accent || "#EDBE2C"};
        --end-ground: #0d0d18;
        --font-display: ${cinema ? '"Playfair Display", serif' : '"EB Garamond", serif'};
        --font-body: "EB Garamond", serif;
        --font-ui: "Montserrat", sans-serif;
      }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--ground); }
      #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--ground); }
      #frame { position: absolute; inset: 0; overflow: hidden; border-radius: ${radius}px; }
      .cam, .punch { position: absolute; inset: 0; transform-origin: 50% 50%; }
      .cam video { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
      #flash, #invert, #leak, #leakframe { position: absolute; pointer-events: none; opacity: 0; }
      #flash { inset: 0; background: #fff; }
      #invert { inset: 0; background: #fff; mix-blend-mode: difference; }
      #leak { inset: -10%; mix-blend-mode: screen;
        background: radial-gradient(60% 80% at 20% 40%, rgba(255,120,60,0.95), rgba(255,60,90,0.55) 45%, transparent 75%),
                    radial-gradient(50% 60% at 85% 70%, rgba(255,214,90,0.8), transparent 70%); }
      #leakframe { left: 5%; top: 30%; width: 300px; height: 190px; border: 4px solid rgba(255,235,225,0.9); border-radius: 26px;
        box-shadow: 0 0 24px rgba(255,140,110,0.8), inset 0 0 18px rgba(255,140,110,0.5); }
      #wm { position: absolute; left: 50%; bottom: 34px; transform: translateX(-50%); font: 600 18px var(--font-ui);
        letter-spacing: 0.3em; color: rgba(255,255,255,0.55); }
      #titles { position: absolute; inset: 0; color: var(--gold); text-align: center; }
      #t-kicker { position: absolute; top: 70px; width: 100%; font: 500 30px var(--font-body); letter-spacing: 0.32em; color: #e9d9a6; }
      #t-main { position: absolute; top: 300px; width: 100%; font: 500 128px/0.9 var(--font-display); letter-spacing: 0.01em; }
      #t-main span { display: block; text-shadow: 0 2px 30px rgba(0,0,0,0.35); }
      #t-credit { position: absolute; bottom: 70px; width: 100%; font: italic 400 28px var(--font-body); letter-spacing: 0.14em; color: #e9d9a6; }
      #thanks { position: absolute; inset: 0; background: #000; }
      #thanks-in { position: absolute; top: 50%; width: 100%; transform: translateY(-50%); text-align: center;
        font: 400 56px var(--font-display); color: #f3f0ea; letter-spacing: 0.12em; }
      #thanks-wash { position: absolute; inset: 0;
        background: radial-gradient(80% 90% at 30% 30%, #fff8e8, transparent 60%), linear-gradient(120deg, #6a3df0 0%, #2a6bd6 45%, #11a39a 100%); }
      #endcard { position: absolute; inset: 0; background: var(--end-ground); }
      #ec-in { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 70px; }
      #ec-brand { font: 800 64px var(--font-ui); color: #fff; letter-spacing: 0.04em; text-shadow: -3px 0 #25f4ee, 3px 0 #fe2c55; }
      #ec-bar { position: relative; width: 620px; height: 84px; }
      .ec-fringe { position: absolute; inset: 0; border-radius: 12px; }
      .ec-fringe.c { background: #25f4ee; } .ec-fringe.m { background: #fe2c55; }
      #ec-field { position: absolute; inset: 0; border-radius: 12px; background: #fff; display: flex; align-items: center; gap: 22px; padding: 0 28px; }
      #ec-icon { font: 700 38px var(--font-ui); color: #111; transform: rotate(-45deg); }
      #ec-text { font: 600 32px var(--font-ui); color: #111; }
      #ec-credit { position: absolute; left: 0; right: 0; bottom: 64px; text-align: center; font: 500 28px var(--font-ui); letter-spacing: 0.04em; color: rgba(255,255,255,0.72); }
${W < H ? `      /* portrait: keep text clear of TikTok / Reels / Shorts UI */
      #wm { bottom: 360px; }
      #ec-brand { font-size: 52px; }
      #ec-bar { width: 560px; }
      #ec-credit { bottom: 1180px; left: 200px; right: 200px; line-height: 1.35; }
      #thanks-in { font-size: 50px; width: auto; left: 200px; right: 200px; }
` : ""}      #ec-caret { width: 3px; height: 40px; background: #111; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}" data-fps="${FPS}" data-layout-allow-overflow data-layout-allow-overlap>
      <div id="frame">
${shotsHtml}      </div>
      <div id="leak"></div><div id="leakframe"></div><div id="flash"></div><div id="invert"></div>
      ${titleHtml}
      ${watermark}
      ${outroHtml}
      ${music}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      ${js.join("\n      ")}
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`;
fs.writeFileSync(outPath, html);
console.log(`wrote ${outPath}: ${style}, ${shots.length} shots, ${bpm} BPM, ${total}s`);
