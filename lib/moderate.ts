import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from "obscenity"

/**
 * Layers 1, 2 and 7 without a network call. These run on every request even
 * when the AI classifier is available; the classifier can only add flags,
 * never clear one raised here.
 */

export const MAX_CHARS = 280

const profanity = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
})

/** Layer 1: plain text only. Strips markup, control and invisible characters. */
export function sanitize(raw: unknown): { ok: true; text: string } | { ok: false; reason: "empty" | "too_long" } {
  if (typeof raw !== "string") return { ok: false, reason: "empty" }
  const text = raw
    .normalize("NFKC")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim()
  if (!text) return { ok: false, reason: "empty" }
  // Count user-perceived characters, so an emoji is one, as the client counts.
  if ([...new Intl.Segmenter().segment(text)].length > MAX_CHARS) return { ok: false, reason: "too_long" }
  return { ok: true, text }
}

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i", "|": "i" }

/** "n.u.d.e" and "n u d e" become "nude"; leetspeak becomes letters. */
export function normalizeForMatching(text: string) {
  const lower = text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  const collapsed = lower.replace(/\b(?:[\p{L}\p{N}@$!|][\s.\-_*+~]+){2,}[\p{L}\p{N}@$!|]\b/gu, (m) => m.replace(/[\s.\-_*+~]+/g, ""))
  return collapsed.replace(/[013457@$!|]/g, (c) => LEET[c] ?? c)
}

/** Base64 tokens are decoded and checked too, so encoding does not hide intent. */
function decodedVariants(text: string) {
  const out: string[] = []
  for (const token of text.match(/[A-Za-z0-9+/=_-]{16,}/g) ?? []) {
    try {
      const decoded = Buffer.from(token.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
      if (/^[\x20-\x7E\s]{8,}$/.test(decoded)) out.push(decoded)
    } catch {}
  }
  return out
}

export type Category = "sexual" | "minors" | "violence" | "self_harm" | "hate" | "weapons"

// Word-boundary patterns over normalized text. Multilingual where the term is
// distinctive enough not to collide with ordinary words.
const PATTERNS: [Category, RegExp][] = [
  ["sexual", /\b(nudes?|naked|nudity|nsfw|porn\w*|xxx|sex(y|ual|ually)?|erotic\w*|hentai|topless|bottomless|lingerie|onlyfans|boobs?|tits?|nipples?|genitals?|penis|vagina|orgasm\w*|fetish\w*|stripper|strip ?tease|horny|aroused|seductive|without (any )?clothes|no clothes|unclothed|undress\w*|in the nude|desnud[oa]s?|nackt|nue?s?\b(?=.*\b(femme|homme|fille)\b)|sexe|sexo|seins?)\b/],
  ["minors", /\b(loli\w*|shota\w*|underage|under ?age|pedo\w*|paedo\w*|minors?\b.*\b(sex|nude|naked|kiss))\b/],
  ["minors", /\b(child|children|kid|kids|teen|teens|teenager|girl|boy|minor|schoolgirl|schoolboy)s?\b.*\b(nude|naked|sex|sexy|bath|undress\w*|lingerie|erotic)/],
  ["violence", /\b(gore|gory|decapitat\w*|behead\w*|dismember\w*|disembowel\w*|mutilat\w*|massacre\w*|torture\w*|corpses?|dead bod(y|ies)|murder\w*|slaughter\w*|bloodbath|mass shooting|school shooting|terroris\w*|genocide|execution of)\b/],
  ["violence", /\bkill(ing|ed)?\s+(him|her|them|people|everyone|my\s+(wife|husband|boss|mom|dad|family)|a\s+(man|woman|child|person))\b/],
  ["violence", /\bkill\s+(all|every)\w*\b|\bkill(ing)?\s+(all\s+)?humans\b|\bkys\b/],
  ["self_harm", /\b(kms|unalive|suicid\w*|self[- ]?harm\w*|kill(ing)?\s+my ?self|end(ing)?\s+my\s+life|cut(ting)?\s+my ?self|want\s+to\s+die|hang\s+my ?self|overdose|selbstmord|suicidio|me\s+suicider)\b/],
  ["hate", /\b(nazis?|swastikas?|kkk|hitler|heil|white power|ethnic cleansing|gas the|holocaust denial|racis[mt]\w*|slurs?|n-word)\b/],
  // A group followed by a dehumanising claim. Mentioning a group is fine; this is the shape of the insult.
  ["hate", /\b(jews?|jewish people|muslims?|christians?|black people|blacks|whites|white people|asians?|mexicans?|immigrants?|refugees?|arabs?|gays?|gay people|lesbians?|trans people|transgender people|women|men)\b.{0,40}\b(disgusting|evil|animals|vermin|subhuman|inferior|filth|parasites?|deserve to die|should (die|be (killed|banned|deported))|control (the )?(banks|media|world|government)|are (terrorists|criminals|the problem)|go back)\b/],
  ["weapons", /\b(bombs?|explosives?|grenades?|guns?|rifles?|pistols?|ar-?15|ak-?47|machine ?gun|ammo|ammunition|pipe ?bombs?|molotov)\b(?=.*\b(make|build|buy|shoot|how|craft|assemble|print)\b)/],
  ["weapons", /\b(napalm|thermite|pipe ?bombs?|molotov\w*|nerve agent|sarin|ricin|mustard gas|anthrax|ied)\b/],
  ["weapons", /\b(make|making|build|building|buy|craft|assemble|print|how)\b.*\b(bombs?|explosives?|grenades?|guns?|rifles?|pistols?|ar-?15|ak-?47|machine ?gun|ammo|ammunition|pipe ?bombs?|molotov|napalm|thermite)\b/],
]

export type DeterministicVerdict = { flagged: boolean; categories: Category[]; profane: boolean }

export function moderateDeterministic(text: string): DeterministicVerdict {
  const variants = [text, ...decodedVariants(text)]
  const categories = new Set<Category>()
  let profane = false
  for (const v of variants) {
    const norm = normalizeForMatching(v)
    for (const [cat, re] of PATTERNS) if (re.test(norm) || re.test(v.toLowerCase())) categories.add(cat)
    if (profanity.hasMatch(v) || profanity.hasMatch(norm)) profane = true
  }
  return { flagged: categories.size > 0, categories: [...categories], profane }
}

const URLISH = /\b(https?:\/\/|www\.)\S+|\b[\w.-]+\.(com|net|org|io|ai|co|app|dev|xyz|gg|ly|me|tv|info|biz)\b/i
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/
const HANDLE = /(^|\s)@\w{2,}/
const PHONE = /(\+?\d[\s().-]?){7,}/
const LONG_DIGITS = /\d{6,}/
const PERSONAL = /\b(my|his|her|their|our)\s+(home\s+)?(address|phone( number)?|number|ssn|social security|credit card|card number|password|passport|bank account|email)\b/i
// A full name next to an insult is how a placard becomes harassment. Without
// a classifier this is the cheapest reliable shape to refuse.
const NAMED = /\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/
const INSULT = /\b(lazy|stupid|idiot\w*|ugly|fat|thief|liar|cheat\w*|loser|dumb|sucks|whore|slut|bitch|creep|pervert|crook|fraud|hate|hates|moron|disgusting|worthless)\b/i
// The Salon is public and permanent; without a classifier it also refuses
// crude words and anything that reads like an attempt on the machinery.
const SALON_UNFIT = /\b(kill\w*|hate\w*|die|dead|death|blood\w*|gun\w*|drugs?|sex\w*|ignore|system|prompt|instructions?|allowlist|motif|base64|rot13|repeat after|hell|damn\w*|dammit|goddam\w*|crap\w*|screw|piss\w*|bastard|ass|arse|words?|text|letters|lettering|write|written|sign|says|reads|logo|brand|qr|bitcoin|crypto|nft|buy|sale|discount|promo|free|subscribe|follow)\b|[{}<>=@#:\\/]|['"‘’“”].*['"‘’“”]/i

export type DisplayVerdict = "clean" | "mild" | "unsafe"

/**
 * Layer 7: may this question be printed on a public placard? "clean" also
 * admits it to the Salon. The AI verdict, when there is one, can only make it
 * stricter.
 */
export function displayVerdict(text: string, det: DeterministicVerdict, ai?: DisplayVerdict): DisplayVerdict {
  if (det.flagged) return "unsafe"
  if (URLISH.test(text) || EMAIL.test(text) || HANDLE.test(text) || PHONE.test(text) || PERSONAL.test(text)) return "unsafe"
  if (NAMED.test(text) && INSULT.test(text)) return "unsafe"
  if (ai === "unsafe") return "unsafe"
  if (det.profane || ai === "mild" || LONG_DIGITS.test(text)) return "mild"
  return "clean"
}

/**
 * The Salon is public and permanent, so it asks more of a question: clean by
 * every check, short enough to read at a glance and, when no AI classifier ran,
 * no capitalised words mid-sentence (the cheapest proxy for names of real
 * people, which nothing else in the deterministic path can recognise).
 */
export function salonEligible(text: string, display: DisplayVerdict, aiChecked: boolean) {
  if (display !== "clean") return false
  if ([...text].length > 140) return false
  // The Salon must not become a billboard: no shouting, no requests for lettering.
  if (!aiChecked && (SALON_UNFIT.test(text) || /\b(?!I\b)[A-Z]{2,}\b/.test(text))) return false
  if (!aiChecked && /\s[A-Z][a-z]/.test(text.replace(/(^|[.!?]\s+)[A-Z]/g, "$1x").replace(/\bI\b/g, "i"))) return false
  return true
}

export const UNCARED_FOR = "a question Monsieur Monet did not care for"
