"use client"

import { ArrowUp } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useReducer, useRef, useState, type RefObject } from "react"

import { EaselIcon } from "@/components/easel-icon"
import { Studio, type StudioState } from "@/components/studio"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@/components/ui/input-group"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { COUNTER_AT, DRYING, MAX_CHARS } from "@/lib/constants"
import { readNdjson } from "@/lib/ndjson"
import type { PaintEvent, Painting } from "@/lib/pipeline"
import type { SalonEntry } from "@/lib/store"
import { cn } from "@/lib/utils"

type Reply = { kind: "line" | "limited" | "napping" | "drying"; text: string; detail?: string; salon?: SalonEntry[] }
type Turn = { id: number; question: string; reply: Reply | null; typed: boolean; painting: Painting | null }
type Mode = "chat" | "leaving" | "studio"
type State = { turns: Turn[]; mode: Mode; busy: boolean; returned: boolean; studio: StudioState | null }

type Action =
  | { type: "ask"; id: number; question: string }
  | { type: "reply"; id: number; reply: Reply }
  | { type: "typed"; id: number }
  | { type: "spec"; id: number; spec: NonNullable<StudioState["spec"]> }
  | { type: "painting"; id: number; painting: Painting }
  | { type: "failed"; id: number }
  | { type: "leave" }
  | { type: "enter" }
  | { type: "back" }

const TYPE_MS = 32
const HOLD_MS = 800
const LEAVE_MS = 200

function updateTurn(state: State, id: number, patch: (t: Turn) => Partial<Turn>): Turn[] {
  return state.turns.map((t) => (t.id === id ? { ...t, ...patch(t) } : t))
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "ask":
      return {
        ...state,
        busy: true,
        turns: [...state.turns, { id: action.id, question: action.question, reply: null, typed: false, painting: null }],
        studio: { key: action.id, spec: null, painting: null, failed: false },
      }
    case "reply":
      return { ...state, turns: updateTurn(state, action.id, () => ({ reply: action.reply })) }
    case "typed": {
      const turn = state.turns.find((t) => t.id === action.id)
      const staysInChat = turn?.reply?.kind !== "line"
      return { ...state, busy: staysInChat ? false : state.busy, turns: updateTurn(state, action.id, () => ({ typed: true })) }
    }
    case "spec":
      return state.studio?.key === action.id ? { ...state, studio: { ...state.studio, spec: action.spec } } : state
    case "painting":
      return {
        ...state,
        turns: updateTurn(state, action.id, () => ({ painting: action.painting })),
        studio: state.studio?.key === action.id ? { ...state.studio, painting: action.painting } : state.studio,
      }
    case "failed": {
      const turn = state.turns.find((t) => t.id === action.id)
      // Before Monet has spoken, the failure is his line; after, it shows in the studio.
      if (!turn?.reply) return { ...state, turns: updateTurn(state, action.id, () => ({ reply: { kind: "drying", text: DRYING } })) }
      return state.studio?.key === action.id ? { ...state, studio: { ...state.studio, failed: true } } : state
    }
    case "leave":
      return { ...state, mode: "leaving" }
    case "enter":
      return { ...state, mode: "studio" }
    case "back":
      return { ...state, mode: "chat", busy: false, returned: true, studio: null }
  }
}

const plural = new Intl.PluralRules("en")
function retryIn(minutes: number) {
  return plural.select(minutes) === "one" ? `Try again in ${minutes} minute.` : `Try again in ${minutes} minutes.`
}

/** Types a reply out a character at a time; screen readers get the whole line at once. */
function TypedText({ text, instant, onDone }: { text: string; instant: boolean; onDone: () => void }) {
  const [shown, setShown] = useState(instant ? text.length : 0)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })
  useEffect(() => {
    if (instant) {
      done.current()
      return
    }
    let n = 0
    const timer = setInterval(() => {
      n++
      setShown(n)
      if (n >= text.length) {
        clearInterval(timer)
        done.current()
      }
    }, TYPE_MS)
    return () => clearInterval(timer)
  }, [text, instant])
  return (
    <>
      <span aria-hidden="true">{text.slice(0, shown)}</span>
      <span className="sr-only">{text}</span>
    </>
  )
}

function Composer({ busy, inputRef, onSend }: { busy: boolean; inputRef: RefObject<HTMLTextAreaElement | null>; onSend: (q: string) => void }) {
  const [value, setValue] = useState("")
  const canSend = !busy && value.trim().length > 0
  const submit = () => {
    const question = value.trim()
    if (!question || busy) return
    onSend(question)
    setValue("")
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <InputGroup className="rounded-composer border-transparent bg-composer p-2 shadow-composer">
        <InputGroupTextarea
          ref={inputRef}
          aria-label="Ask Claude anything"
          aria-describedby="composer-limit"
          placeholder="Ask Claude anything."
          maxLength={MAX_CHARS}
          rows={1}
          enterKeyHint="send"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            }
          }}
          className="max-h-60 min-h-11 px-3 py-2.5 text-base leading-6 text-foreground"
        />
        <InputGroupAddon align="block-end" className="justify-end gap-3 p-0">
          <span id="composer-limit" className={cn("text-[13px] text-muted-foreground tabular-nums", value.length < COUNTER_AT && "sr-only")}>
            {value.length < COUNTER_AT ? `Up to ${MAX_CHARS} characters.` : `${value.length}/${MAX_CHARS}`}
          </span>
          <Button type="submit" size="icon-sm" aria-label="Send" disabled={!canSend} className="rounded-send">
            <ArrowUp className="size-5" strokeWidth={2} />
          </Button>
        </InputGroupAddon>
      </InputGroup>
    </form>
  )
}

function ReplyText({ turn, latest, reduced, onTyped }: { turn: Turn; latest: boolean; reduced: boolean; onTyped: (id: number) => void }) {
  const reply = turn.reply
  if (!reply) {
    return (
      <span className="inline-flex h-6 items-center gap-1" role="img" aria-label="Claude is typing">
        {[0, 160, 320].map((delay) => (
          <span key={delay} className="size-1.5 rounded-full bg-muted-foreground motion-safe:animate-pulse" style={{ animationDelay: `${delay}ms` }} />
        ))}
      </span>
    )
  }
  return (
    <div className="flex flex-col gap-1">
      <p>{latest && !turn.typed ? <TypedText text={reply.text} instant={reduced} onDone={() => onTyped(turn.id)} /> : reply.text}</p>
      {reply.detail && turn.typed && <p className="text-muted-foreground">{reply.detail}</p>}
      {reply.kind === "napping" && turn.typed && <SalonGlimpse entries={reply.salon ?? []} />}
    </div>
  )
}

function SalonGlimpse({ entries }: { entries: SalonEntry[] }) {
  return (
    <div className="mt-3 flex flex-col items-start gap-3">
      {entries.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {entries.map((entry) => (
            <li key={entry.id}>
              <Link href={`/p/${entry.id}`} className="block no-underline">
                {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails of already-optimised JPEGs */}
                <img
                  src={`/img/${entry.id}`}
                  alt={`${entry.title}, painted for “${entry.question}”`}
                  width={entry.w}
                  height={entry.h}
                  loading="lazy"
                  className="image-outline h-24 w-auto rounded-canvas shadow-border"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/salon">Visit the Salon</Link>
    </div>
  )
}

function Thumbnail({ painting }: { painting: Painting }) {
  const caption = (
    <span className="text-[13px] leading-5 text-muted-foreground">
      <cite className="italic">{painting.title}</cite>, {painting.year}
    </span>
  )
  const image = (
    // eslint-disable-next-line @next/next/no-img-element -- may be a data URL held in memory
    <img
      src={painting.src}
      alt=""
      width={painting.w}
      height={painting.h}
      className="image-outline h-28 w-auto rounded-canvas shadow-border"
    />
  )
  return painting.id ? (
    <Link href={`/p/${painting.id}`} className="mt-3 inline-flex w-fit flex-col gap-2 no-underline hover:[&_cite]:underline">
      {image}
      {caption}
    </Link>
  ) : (
    <div className="mt-3 inline-flex w-fit flex-col gap-2">
      {image}
      {caption}
    </div>
  )
}

function ChatFooter() {
  return (
    <footer className="px-4 pt-2 pb-5 text-center text-[13px] leading-5 text-muted-foreground">
      <nav aria-label="Site" className="inline">
        <Link href="/salon" className="text-muted-foreground hover:text-foreground">
          The Salon
        </Link>
        <span aria-hidden="true"> · </span>
        <Link href="/about" className="text-muted-foreground hover:text-foreground">
          About
        </Link>
      </nav>
      <span aria-hidden="true"> · </span>
      Not affiliated with Anthropic. Claude here is Claude Monet.
    </footer>
  )
}

export function Home() {
  const [state, dispatch] = useReducer(reducer, { turns: [], mode: "chat", busy: false, returned: false, studio: null })
  const reduced = useReducedMotion()
  const seq = useRef(0)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const { turns, mode, busy, studio } = state
  const last = turns.at(-1)

  const ask = useCallback(async (question: string) => {
    const id = ++seq.current
    dispatch({ type: "ask", id, question })
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 90_000)
    let finished = false
    try {
      const res = await fetch("/api/paint", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }),
        signal: ctrl.signal,
      })
      if (!res.ok || !res.body) throw new Error(`paint ${res.status}`)
      for await (const ev of readNdjson<PaintEvent>(res.body)) {
        if (ev.type === "line") dispatch({ type: "reply", id, reply: { kind: "line", text: ev.text } })
        else if (ev.type === "spec") dispatch({ type: "spec", id, spec: { palette: ev.palette, time: ev.time, weather: ev.weather, season: ev.season } })
        else if (ev.type === "done") {
          finished = true
          dispatch({ type: "painting", id, painting: ev.painting })
        } else if (ev.type === "limited") {
          finished = true
          dispatch({ type: "reply", id, reply: { kind: "limited", text: ev.text, detail: retryIn(ev.retryInMinutes) } })
        } else if (ev.type === "napping") {
          finished = true
          dispatch({ type: "reply", id, reply: { kind: "napping", text: ev.text, detail: "Today’s paint budget is spent. Come back tomorrow, or walk through the Salon while he sleeps.", salon: ev.salon } })
        } else if (ev.type === "error") break
      }
    } catch {
      // Network failures and refusals fall through to the drying line below.
    } finally {
      clearTimeout(timer)
    }
    if (!finished) dispatch({ type: "failed", id })
  }, [])

  // Monet has spoken: hold a beat, then the chat slides away and the lights go down.
  const lineTyped = last?.typed && last.reply?.kind === "line"
  useEffect(() => {
    if (!lineTyped || mode !== "chat" || !busy) return
    const hold = setTimeout(() => dispatch({ type: "leave" }), HOLD_MS)
    return () => clearTimeout(hold)
  }, [lineTyped, mode, busy])

  useEffect(() => {
    if (mode !== "leaving") return
    const enter = setTimeout(() => dispatch({ type: "enter" }), LEAVE_MS)
    return () => clearTimeout(enter)
  }, [mode])

  useEffect(() => {
    if (mode === "chat" && turns.length) endRef.current?.scrollIntoView({ block: "end" })
  }, [mode, turns.length, last?.reply, last?.typed])

  // The composer keeps focus across the switch from landing to conversation, and gets it back from the studio.
  useEffect(() => {
    if (mode === "chat" && turns.length) inputRef.current?.focus({ preventScroll: true })
  }, [mode, busy, turns.length])

  const onTyped = useCallback((id: number) => dispatch({ type: "typed", id }), [])

  if (mode === "studio" && studio) {
    return (
      <div data-theme="gallery" className="min-h-dvh">
        <Studio studio={studio} reduced={reduced} onAskAgain={() => dispatch({ type: "back" })} />
      </div>
    )
  }

  const landing = turns.length === 0
  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col transition-[opacity,translate] ease-out",
        mode === "leaving" && "-translate-y-4 opacity-0 motion-reduce:translate-y-0",
        state.returned && "animate-in duration-300 fade-in motion-safe:slide-in-from-bottom-2",
      )}
      style={{ transitionDuration: `${LEAVE_MS}ms` }}
    >
      <header className="flex h-14 items-center gap-2 px-4 sm:px-6">
        <EaselIcon className="size-5" />
        <span className="text-[17px] font-semibold tracking-[-0.01em]">Claude</span>
      </header>

      {landing ? (
        <main className="flex flex-1 flex-col items-center justify-center px-4 pb-[12dvh]">
          <div className="w-full max-w-[42rem]">
            <h1 className="mb-8 text-center text-[2rem] leading-tight font-semibold tracking-[-0.02em]">How can I help you today?</h1>
            <Composer busy={busy} inputRef={inputRef} onSend={ask} />
            <p className="mt-3 text-center text-[13px] leading-5 text-muted-foreground">Claude is busy. Claude is always busy.</p>
          </div>
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-[42rem] flex-1 flex-col px-4">
          <h1 className="sr-only">Conversation with Claude</h1>
          <div role="log" aria-label="Conversation" className="flex flex-1 flex-col gap-8 pt-6 pb-8 text-base leading-[1.6]">
            {turns.map((turn) => (
              <div key={turn.id} className="flex flex-col gap-8">
                <p className="ms-auto max-w-[85%] rounded-bubble bg-bubble px-4 py-2.5 whitespace-pre-wrap [overflow-wrap:anywhere]">
                  <span className="sr-only">You: </span>
                  {turn.question}
                </p>
                <div className="flex gap-3">
                  <EaselIcon className="mt-0.5 size-5 shrink-0" />
                  <div className="min-w-0">
                    <span className="sr-only">Claude: </span>
                    <ReplyText turn={turn} latest={turn === last} reduced={reduced} onTyped={onTyped} />
                    {turn.painting && (turn !== last || !busy) && <Thumbnail painting={turn.painting} />}
                  </div>
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="sticky bottom-0 bg-background pb-3">
            <Composer busy={busy} inputRef={inputRef} onSend={ask} />
            <p className="mt-2 text-center text-[13px] leading-5 text-muted-foreground">Claude is busy. Claude is always busy.</p>
          </div>
        </main>
      )}
      <ChatFooter />
    </div>
  )
}
