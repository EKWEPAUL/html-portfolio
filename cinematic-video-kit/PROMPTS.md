# Prompts to reuse

Upload your clips and a music track (or put them in `cinematic-video-kit/assets/`), then paste one of these prompts. Fill in the `[brackets]`.

---

## Style A: fast cinematic travel montage

```
Using /hyperframes and the kit in cinematic-video-kit/ (read STYLE-GUIDE.md first),
edit my clips into a "hype-montage" video.

Footage: [list files or "the attached clips"], in this order: [order, or "you pick the strongest opener and closer"]
Music: [file], start at [0:00]. Detect the BPM and first downbeat with `npx hyperframes beats` and lock every cut to the beat.
Brand: [YOUR BRAND]   Handle: [@yourhandle]   Length: [~20 s]   Aspect: [16:9 | 9:16]

Style rules: B&W cold open that zoom-punches into color on the drop; 4-beat main shots with
1–2 beat shots and half-beat stutter bursts at phrase ends; rotate zoom-blur punch, 2-frame invert
flash, warm light-leak sweep with the rounded-frame outline, and whip pan; slow 1.00→1.08 push-in
on every shot; punchy teal/orange grade (deep-contrast, crushed blacks, +sat, vignette, light
grain, slight RGB split); white blow-out → "THANK YOU" serif → end card with my handle typing
into the search bar.

Write cinematic-video-kit/edit.json, run `npm run build` and `npm run check`, fix anything it
flags, snapshot the cuts and show me the frames, then render to MP4.
```

## Style B: slow "Moments / Short Cinema"

```
Using /hyperframes and the kit in cinematic-video-kit/ (read STYLE-GUIDE.md first),
edit my clips into a "short-cinema" video.

Footage: [files], calm/golden-hour shots first, sunset last.
Music: [calm piano/ambient file]. Detect BPM with `npx hyperframes beats`; hard cut every 4 beats.
Title stack: kicker "[MOMENTS]", title "[SHORT]" / "[CINEMA]", credit "Archived by [yourname]".
Handle for end card: [@yourhandle]   Length: [~25 s]   Aspect: [16:9 | 9:16]

Style rules: rounded-corner frame on black; hard cuts only; slow 1.00→1.06 push-in per shot;
warm filmic golden-hour grade (lifted blacks, soft contrast, bloom, vignette, visible grain);
under-exposed first shot with the gold serif title appearing beat by beat; fade to black, then
the handle end card.

Write cinematic-video-kit/edit.json, run `npm run build` and `npm run check`, fix anything it
flags, snapshot key frames and show me, then render to MP4.
```

## Short versions (once the kit is familiar)

- `Make a hype-montage from my attached clips + song. Brand [X], handle [@x], ~20s. Follow cinematic-video-kit/STYLE-GUIDE.md, check, snapshot, render.`
- `Make a short-cinema piece from my attached clips + song. Title "[A]" / "[B]", credit "[name]", handle [@x]. Follow cinematic-video-kit/STYLE-GUIDE.md, check, snapshot, render.`

## Tips

- Vertical (TikTok/Reels/Shorts): add `"width":1080,"height":1920` to edit.json and say "9:16" in the prompt.
- Want the montage closer to a tighter beat? Say "more stutters" or "cuts every 2 beats".
- Change any single cut with `"transition"` on that clip: `zoom`, `invert`, `leak`, `whip`, `stutter`, `cut`.
- Use only footage and music you have the rights to.
