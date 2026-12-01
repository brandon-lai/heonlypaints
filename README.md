# He Only Paints

**Ask Claude anything. He only paints.**

A one-box chat where you ask "Claude" anything, and Claude Monet ignores the question and
paints you an oil painting inspired by it. The prompt and the painting side by side is the
shareable unit.

The design direction (the Musée d'Orsay Impressionist gallery: a daylight chat that dims
into a gallery after dark, slate walls, gilt, and a canvas painted stroke by stroke on the
easel) is recorded in [DESIGN.md](DESIGN.md).

## How it works

1. **Ask.** The home page is an assistant-style chat. Monet replies with one curated line
   ("Non. I paint.") and the room dims into his studio.
2. **Interpret.** The question is turned into a scene spec (motif, palette, time of day,
   weather, season) by a small text model, or by a deterministic keyword mapper when no
   model is available.
3. **Paint.** An image model paints the scene from a strict Monet prompt template. A vision
   check rejects anything with readable text, a recognisable face, a logo, or a
   non-painterly look, and the archive takes over on failure.
4. **Reveal.** The finished image is revealed on the easel in three passes (underpainting,
   blocking, broken colour), then the museum placard slides in with the question as the
   "Inspired by" line.
5. **Share.** Each saved painting gets `/p/<id>`, a 1200×630 share image showing the
   question beside the framed canvas, and a PNG download with the placard.

Then **the Salon** (`/salon`) hangs recent shareable paintings, and **About** explains
the joke, what is kept, and how to report a painting.

### Archive mode vs AI mode

The app runs with nothing configured. With no AI Gateway credentials (or `AI=off`, or the
gateway refusing), it serves **archive mode**: one of 21 public-domain Monets (Art
Institute of Chicago, the Met, National Gallery of Art and others, via Wikimedia Commons),
chosen for the scene and relit to its time of day and weather with `sharp`. The placard
credits the original. Every AI call has a deterministic twin, so a gateway outage degrades
the painting, never the page.

**AI mode turns on by itself on Vercel** once the account's AI Gateway can be billed (see
"Blocked" below). No code change or redeploy is needed beyond adding the card.

### Safety

Seven layers (`lib/pipeline.ts`, `lib/moderate.ts`):

1. **Input gate.** Plain text only: markup, control and invisible characters stripped, length capped.
2. **Deterministic moderation.** Word lists via `obscenity`, run on every request.
3. **Model moderation.** Runs alongside interpretation; a model can add a flag, never remove one.
4. **Allowlist.** Only listed motifs, palettes, times, weathers and seasons survive; no
   free-form subject reaches the image model.
5. **Template.** The image model only ever sees the fixed Monet prompt.
6. **Output check.** A vision model rejects nudity, gore, recognisable faces, readable
   text and logos, and anything that doesn't read as an oil painting. It fails closed,
   and the archive fallback takes over.
7. **Placard check.** Decides whether the question may be printed publicly at all.

A flagged question gets an ordinary painting of something else, with no wink, and is
never saved to the Salon. Any shared painting can be reported: one report takes it off
the Salon, a second from another device removes the question from its placard, and a
third withdraws it. The red-team set runs with
`node --conditions=react-server --import tsx scripts/redteam.ts`.

### What is kept

Each saved painting (up to `DAILY_SAVE_CAP` a day) stores the question (unless the
placard check refused it), the scene spec, the placard and the image, so its share link
works. Rate limits run in memory on salted hashes of the IP and a device cookie; the IP
salt changes daily and no raw IP is ever written. A report stores only the reporter's
hashed device id on the painting it reported.

## Open questions from the PRD, and the answers shipped

| Question | Answer | Why |
| --- | --- | --- |
| **The name.** "askClaude" could read as an Anthropic site. | **He Only Paints** (`heonlypaints`). "Claude" appears only as the chat persona, and every page footer says "Not affiliated with Anthropic. Claude here is Claude Monet, the painter." | Keeps the one-line pitch as the name and the joke in the product, without a domain or title that claims the trademark. |
| **Should Monet's one-liners hint at the question?** | **Generic.** A curated pool of lines that never reference the question. | A hinting line needs the model to restate user input, which is the one path where an unsafe question could leak into visible text. The painting already carries the reference. |
| **Which image model clears the realism and no-text bar?** | **`bytedance/seedream-5.5`, provisionally** ($0.02/image), set by `IMAGE_MODEL`. | Cheapest model on the gateway with strong painterly texture and good text suppression. The side-by-side eval in `scripts/` could not run because the gateway account has no card yet; run it before launch and swap via env. |
| **Is a style adapter needed?** | **No, not for v1.** | A strict prompt template plus the vision check plus the archive fallback gets the "reads as Monet" bar without training or hosting an adapter. Revisit if the eval shows drift. |
| **How big should the motif list be?** | **406 motifs**, grouped into Monet's real subjects (water, gardens, bridges, cathedrals, haystacks, coast, city, rail, snow, interiors and still life). | Large enough that mappings feel specific; every motif is something Monet actually painted, so none of them feel random. |
| **Should flagged prompts get a special painting?** | **No, they look like any other result.** | A visible wink rewards probing, and turns the safety layer into a game. |

## Run it

```bash
npm install
npm run dev          # http://localhost:3000, archive mode, paintings saved under .data/
```

`AI=off` forces archive mode. `PAINTINGS_PER_HOUR=1000` lifts the rate limit for testing.

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

Environment variables are listed in [.env.example](.env.example). None are required
locally.

## Deploy

Deploys come from GitHub: push `main` and Vercel builds it. Production needs:

- `IP_HASH_SECRET`: a random 32-byte hex string.
- `BLOB_READ_WRITE_TOKEN`: set automatically when a Blob store is connected. The store
  is private; paintings are served through `/img/<id>`.
- AI Gateway: no key needed on Vercel (OIDC), but the account must have a card on file.

**Hobby plan limits.** The Blob store allows 2,000 advanced operations a month, so
`DAILY_SAVE_CAP` (default 40) limits how many paintings a day become share links. Unsaved
paintings still render and download. `DAILY_SPEND_CAP_USD` (default 5) is a soft per-instance
cap; the hard ceiling is the gateway balance with auto top-up off.

## Blocked on the account owner

**AI Gateway requires a credit card on the Vercel team** before it serves any model, even
within free credits. Until then the live site runs archive mode. Add a card here:
<https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai%3Fmodal%3Dadd-credit-card>. AI mode
turns on by itself within about ten minutes (the circuit breaker's window).

## Credits and licences

- Paintings in `public/archive` are public-domain works by Claude Monet; each source is
  listed on the About page.
- Bodoni Moda and Inter are under the SIL Open Font License (`assets/fonts/OFL-*.txt`).
- Not affiliated with Anthropic.
