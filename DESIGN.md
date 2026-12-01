---
name: He Only Paints
description: >-
  A chat box that looks like any assistant until you press send. Then the lights go down,
  the chat slides away, and Claude Monet paints your question on an easel in a gallery the
  colour of the Musée d'Orsay's walls, with a museum label underneath.
colors:
  primary: "#e5bf6d"
  primary-hover: "#f2d8a2"
  on-primary: "#0d151c"
  paper: "#f4f7fa"
  composer: "#fafcfe"
  bubble: "#e0e4ea"
  ink: "#0d151c"
  ink-muted: "#525f6d"
  composer-edge: "#929da8"
  send: "#151f2a"
  on-send: "#f4f7fa"
  focus-chat: "#8e6c16"
  wall: "#1b2835"
  wall-lit: "#2d3b49"
  wall-text: "#eaeef2"
  wall-muted: "#b3bcc5"
  wall-rule: "#3a4856"
  label: "#f4f7fa"
  label-ink: "#151f2a"
  label-muted: "#525f6d"
  easel: "#3a4856"
  canvas-ground: "#eaeef2"
typography:
  greeting:
    fontFamily: system-ui
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.02em
  body:
    fontFamily: system-ui
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: system-ui
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
  display:
    fontFamily: Bodoni Moda
    fontSize: 56px
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: -0.02em
  label-artist:
    fontFamily: Bodoni Moda
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
  label-title:
    fontFamily: Bodoni Moda
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.3
  label-body:
    fontFamily: Bodoni Moda
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.45
  label-credit:
    fontFamily: Bodoni Moda
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
rounded:
  canvas: 1px
  label: 2px
  gallery-control: 3px
  bubble: 20px
  send: 18px
  composer: 26px
spacing:
  2xs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 40px
  3xl: 64px
  4xl: 96px
  5xl: 144px
components:
  page-chat:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
  composer:
    backgroundColor: "{colors.composer}"
    textColor: "{colors.ink}"
    rounded: "{rounded.composer}"
    typography: "{typography.body}"
    padding: 8px
  composer-edge:
    backgroundColor: "{colors.composer-edge}"
    width: 1px
  send-button:
    backgroundColor: "{colors.send}"
    textColor: "{colors.on-send}"
    rounded: "{rounded.send}"
    size: 36px
  user-bubble:
    backgroundColor: "{colors.bubble}"
    textColor: "{colors.ink}"
    rounded: "{rounded.bubble}"
    padding: 10px 16px
  chat-meta:
    textColor: "{colors.ink-muted}"
    typography: "{typography.small}"
  page-gallery:
    backgroundColor: "{colors.wall}"
    textColor: "{colors.wall-text}"
  spotlight:
    backgroundColor: "{colors.wall-lit}"
  gallery-meta:
    textColor: "{colors.wall-muted}"
    typography: "{typography.small}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.gallery-control}"
    typography: "{typography.body}"
    height: 44px
    padding: 0 20px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.wall-lit}"
    textColor: "{colors.wall-text}"
    rounded: "{rounded.gallery-control}"
    height: 44px
    padding: 0 18px
  placard:
    backgroundColor: "{colors.label}"
    textColor: "{colors.label-ink}"
    rounded: "{rounded.label}"
    typography: "{typography.label-body}"
    padding: 16px 20px
  placard-credit:
    textColor: "{colors.label-muted}"
    typography: "{typography.label-credit}"
  painting:
    backgroundColor: "{colors.canvas-ground}"
    rounded: "{rounded.canvas}"
  easel:
    backgroundColor: "{colors.easel}"
  rule:
    backgroundColor: "{colors.wall-rule}"
    height: 1px
  focus-chat:
    backgroundColor: "{colors.focus-chat}"
    width: 2px
---

# He Only Paints

## What it is

Ask "Claude" anything. Claude Monet ignores the question and paints you an oil painting
loosely inspired by it, with a museum label that quotes what you asked. The painting is the
answer and the shareable unit.

## The scene

Someone on their phone in the evening, or at a laptop between tasks, who has seen a friend's
share and wants one of their own. They arrive expecting an assistant. The page has two lights,
because the product has two moments: a daylight chat that looks like every assistant, then a
gallery after dark. The PRD says it in one line: "The page looks like a chat app until you hit
send, then it becomes a studio." So light versus dark is not a preference here; it is the
punchline. The chat is pale and ordinary on purpose. The studio, the share page, the Salon and
the not-found page are the gallery.

There is no theme toggle and no OS dark mode for the chat. A dark chat would spend the one
change of light the joke depends on.

## The world: the Impressionist gallery at the Musée d'Orsay

The mechanism, in one sentence: you ask a question and get a painting with your question on
its label. The page this category always ships is a dark grid of generated images with a
neon prompt box. This one doesn't.

The audience's world, across materials: the dark blue-grey walls of the Orsay's fifth-floor
Impressionist rooms (repainted in 2011 so the light in the paintings would carry);
tombstone labels on foam board, set in a Didone the way 19th-century French print was;
gilt frame leaf; the wooden studio easel; canvas weave under thin paint; the Paris Salon's
frame-to-frame hang; and the chat window everyone already knows. The gallery wins because it
carries the mechanism: a museum label is exactly "a title, an artist, a date, a medium, and a
credit line", and ours puts your question in the credit line.

- **Colour posture: committed in the gallery, restrained in the chat.** One neutral ramp,
  `slate` (hue 250), runs from the chat's paper (L 0.975, nearly neutral) to the wall (L 0.27,
  chroma 0.03, the Orsay blue-grey). The chat lives at the top of the ramp, the gallery at the
  bottom, so the change of light is one ramp, not two themes. One accent ramp, `gilt` (hue 85),
  is frame leaf: it fills the one primary action in the gallery (Share, or Ask Claude
  something) and draws the gallery focus ring. The chat has no accent at all; its send
  button is ink, as in every chat app. There is no status ramp, because nothing renders one:
  refusals and failures are spoken by Monet in his own bubble, not shown in red.
- **Type: system-ui for the chat, Bodoni Moda for the gallery.** The chat must look like
  software you already use, so it uses the system face. Everything that belongs to the
  museum, the label, the Salon and the page titles, is Bodoni Moda: a Didone, the type of
  French print in Monet's lifetime, and one with an optical-size axis so its hairlines hold
  at 13px on a label and sharpen at 56px on a wall title. Weights 400 and 700 in Bodoni,
  400 and 600 in the system face. Artwork titles are italic, as on real labels.
- **Surfaces: two vocabularies.** The chat is soft (a 26px composer around an 18px send
  button, concentric over 8px of padding; 20px bubbles). The gallery is cut: a canvas has 1px
  corners, a label 2px, gallery buttons 3px. The painting hangs with a two-layer shadow cast
  by a light above it; the label has a 1px foam-board edge shadow. Nothing in the gallery has
  a visible border plus a shadow.
- **Motion: one authored moment per page.** On the home page it is the studio: the chat
  slides away (200ms), the room dims (700ms, deliberately slow, because it is lights going
  down), and the painting is revealed in passes. Everything else is the standard press
  (scale 0.96, 150ms) and 150ms colour changes. Reduced motion keeps every opacity fade and
  replaces the stroke animation with a cross-fade from the toned ground to the painting.

## The signature

The brushstroke reveal on the easel, drawn on a 2D canvas in the PRD's three passes:

1. **Underpainting.** As soon as the interpreter returns the scene spec (palette, time,
   weather, season), a thin toned wash goes down in that palette, so the canvas is already
   *this* painting's colours while the image model is still working.
2. **Blocking in.** Large, loose blocks of the palette: sky above, ground below, light where
   the time of day puts it.
3. **Broken colour.** When the finished image arrives, a few thousand short strokes are
   sampled from the painting itself, large to small, each a slightly misregistered dab of the
   real colour at that point. Then the image settles in underneath and the label appears.

The strokes come from the actual result, so the reveal is not a loading spinner wearing a
costume; it is the painting arriving. A minimum duration means archive mode, which is fast,
still gets painted.

## Colour

Ramps are generated in OKLCH with culori (`scripts/palette.ts`), one hue held per ramp,
chroma rising toward the wall end of `slate` and peaking mid-ramp in `gilt`. Semantic tokens
(`--background`, `--primary`, `--placard`, `--wall-muted` …) point at ramp steps in
`app/globals.css`; components never reference a primitive. `lib/design.ts` mirrors the hex
values for Satori, which cannot read CSS variables.

Measured pairs (WCAG 2.x, culori): chat text on paper 17.2:1, chat muted text on the user
bubble 5.1:1, wall text 12.9:1, wall muted text 6.0:1 under the spotlight, ink on gilt
10.5:1, label ink 15.5:1, label credit text 6.1:1. The chat focus ring (gilt-600) measures
4.6:1 on paper and the gallery ring (gilt-300) 8.6:1 on the wall. The composer edge
(slate-400) is 2.6:1; the composer is identified by its placeholder, its send button and
its lift, so the edge is decoration rather than the only boundary. Rendered pairs are
re-measured with `contrast.mjs`.

**Lowest rendered pair:** the placard's muted line (`#525f6d` on the label card `#f4f7fa`)
at 6.07:1. Every route (chat, studio, share page, Salon, About, 404, report dialog) measures
0 failing pairs at 1440 and 390.

## Copy

The chat speaks like an assistant ("How can I help you today?", placeholder "Ask Claude
anything."); Monet speaks in his curated lines; the gallery speaks like a museum ("Oil on
canvas", "Inspired by:"). Errors are never red text: limits and failures are Monet's own
lines followed by a plain sentence saying what to do. US spelling throughout.

## Lint notes

- sloplint gate 20 (Hallmark stamp) does not apply outside hallmark.
- sloplint gate 62 on `[data-starting-style]`/`[data-ending-style]`: Base UI adds those only
  while animating.
- sloplint gate 19 bans en dashes in copy, so placard and About dates use the tombstone form
  ("born Paris 1840, died Giverny 1926"). Archive records in `lib/archive.ts` keep museum
  date ranges such as "1890–91" because that is how the lending museums title them.
- The Send button and the secondary `sm` buttons (Download, Report) are drawn at 36px so they
  sit quietly under the primary row; an `::after` 5px past the padding box extends each hit
  area to 44px (the 1px transparent border is why it is 5px, not 4px).
- transitions-agent scores 100; its "hand-rolled modal" note refers to the shadcn/Base UI
  alert dialog and is informational.
- The room-dim transition (700ms) and the stroke reveal (about 3s, canvas-driven) are the
  page's authored moment and run longer than UI motion on purpose.
