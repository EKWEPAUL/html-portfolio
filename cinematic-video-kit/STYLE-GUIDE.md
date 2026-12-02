# Cinematic Video Kit: style guide

These two house styles come from a frame-by-frame study of two reference edits: scene cuts, beat tempo, color stats and transition frames. `build.mjs` builds either one from an `edit.json`. Each number below is a measurement or the value the builder uses.

---

## Style A: `hype-montage` (fast travel / city montage)

| Element | Spec |
| --- | --- |
| Canvas | 1920×1080, 30 fps, full bleed (no rounded frame) |
| Music | Energetic, about 130–140 BPM (reference measured **138 BPM**), mastered loud (about −13 LUFS) |
| Cut grid | Main shots hold **4 beats** (about 1.74 s at 138 BPM). Shorter 1–2 beat shots and half-beat **stutter bursts** come at phrase ends. Every cut lands on a beat |
| Cold open | The first shot plays in **black & white** for about 2 beats, then a **zoom-blur punch** into full color on the drop |
| Transition vocabulary (cycled) | 1. **Zoom-blur punch**: the outgoing shot rushes in to 1.3× and smears, the incoming lands from 1.35× with blur, plus a 1-frame white flash. 2. **Invert flash**: a 2-frame photographic negative on the hit. 3. **Light-leak sweep**: a warm orange/pink/yellow screen-blend wash crosses the frame with a glowing **rounded-rectangle outline** sliding through. 4. **Whip pan**: horizontal smear. 5. **Stutter**: 3 half-beat exposure stabs with micro-zooms |
| Camera | Every shot slowly pushes in from 1.00 to 1.08 so nothing sits static. Speed ramps (`speed`) on drone shots |
| Grade | Punchy teal/orange: `deep-contrast` preset, contrast +0.22, crushed blacks, saturation +0.18, slight warmth, vignette 0.22, light grain, a little RGB channel separation (0.08) |
| Branding | Small spaced-caps brand watermark at bottom center for the whole body |
| Outro | Last shot blows out to white, then a purple/teal gradient wash, then black with **"THANK YOU"** in a thin, widely tracked serif (EB Garamond), then an **end card**: dark navy ground, brand name with a cyan/red RGB-fringe shadow, and a white search bar with a cyan/red offset border where your **@handle** types in |

## Style B: `short-cinema` (slow "Moments" cinematic piece)

| Element | Spec |
| --- | --- |
| Canvas | 1920×1080, 30 fps, footage inside a **rounded-corner frame** (44 px radius) on black |
| Music | Calm piano or ambient, about 65–80 BPM (reference measured **71 BPM**) |
| Cut grid | **Hard cuts every 4 beats** (about 3.4 s at 71 BPM). No flashy transitions. The opening shot holds about 6 beats for the title |
| Camera | Slow push-in from 1.00 to 1.06 across each shot. Locked-off, nature, golden-hour footage works best |
| Grade | Warm, filmic golden hour: `warm-daylight` base, temperature +0.16, softer contrast, lifted blacks (+0.05), highlights pulled down, saturation −0.06, **bloom 0.35**, vignette 0.3, visible grain 0.22. The first (title) shot is under-exposed (−0.45) so the gold type reads |
| Title stack (over shot 1) | Beat 1: small tracked serif kicker **"MOMENTS"** (top). Beat 2: **"SHORT"** in large gold serif (Playfair Display, #EDBE2C). Beat 2.75: **"CINEMA"**. Beat 3.5: italic small **"Archived by yourname"** (bottom). Everything fades before the first cut |
| Outro | Last shot fades to black, then the same handle end card |

---

## Using the builder

```bash
cd cinematic-video-kit
cp edit.example.hype.json edit.json      # or edit.example.cinema.json
# put footage + music in assets/ and list them in edit.json
npm run build                            # writes index.html
npm run check                            # HyperFrames lint, runtime, layout and contrast gate
npx hyperframes snapshot --at 1,3,5      # look at frames
npm run render                           # MP4
```

### edit.json fields

| Field | Meaning |
| --- | --- |
| `style` | `"hype-montage"` or `"short-cinema"` |
| `bpm`, `beatOffset` | Music tempo and seconds to the first downbeat (find them with `npx hyperframes beats`) |
| `music`, `musicStart`, `musicVolume` | Soundtrack file, trim point and gain |
| `brand`, `handle`, `creditName`, `accent` | Your name and colors |
| `titleCard` | `{kicker, line1, line2, credit}` for short-cinema |
| `outroText`, `endCard`, `watermark`, `monoOpen`, `title` | Set to `false` to switch a part off |
| `clips[]` | `{src, mediaStart, beats, transition, speed, grade, push}`. `transition` is one of `zoom`, `invert`, `leak`, `whip`, `stutter`, `cut` |

### Registry pieces installed for deeper customization

`compositions/` holds reference implementations from the HyperFrames registry. You can mount them or adapt them when a video needs more than the builder gives you:
cinematic-zoom, chromatic-radial-split, whip-pan, light-leak, flash-through-white, glitch, organic-light-leak-overlay, editorial-flash-overlay, beat-freeze-cut, yt-prism-title, plus components: chromatic-aberration-wipe, grain-overlay, camera-shake, fade-through, focus-blur-resolve, per-word-rise, motion-blur.
