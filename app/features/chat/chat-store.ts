// The chat itself (was assets/scripts/chat.js): who is on stage, sending a message, getting the reply, saving the conversation.
// It lives outside React so a reply that arrives after the visitor left the page is still saved, as the old site did while the
// page was open. The screen (ChatScreen.tsx) reads it with useChat() and does the animations.
import { create } from "zustand";
import { maybeUpdateMemory, memoryOf } from "./chat-memory";
import { engine, getReply, inLang, resetEngine, type Reply, type Speaker } from "./engine";
import { firstSeen, loadLog, rebuildHistory, saveLog } from "./history-store";
import { type Character, type Lang, type Localized, trouble } from "~/lib/content";
import type { ChatMessage } from "~/lib/storage";
import { todOf } from "~/lib/tod";

/** A character as the chat reads her. */
export type ChatCharacter = Character & Speaker & { moods?: Localized<string[]> };
export const asChat = (c: Character) => c as ChatCharacter;

const TROUBLE_AFTER = 3;

interface ChatState {
  ready: boolean;
  startError: string | null;
  current: string | null; // the ghost on stage
  logs: Record<string, ChatMessage[]>; // character id -> messages shown (the greeting first) and saved
  pending: Record<string, number>; // character id -> replies still on the way
  trouble: string | null; // status text while Gemini keeps failing (null: her own status)
}

const initial = (): ChatState => ({ ready: true, startError: null, current: null, logs: {}, pending: {}, trouble: null });
export const useChat = create<ChatState>(initial);
const get = useChat.getState;
const set = useChat.setState;

/** Stories: answer with this instead of the engine (no network). */
export type ReplyFn = (c: ChatCharacter, text: string) => Promise<Reply>;
let replyFn: ReplyFn | null = null;
export const setReplyFn = (fn: ReplyFn | null) => void (replyFn = fn);

/** Set the page language as the chat's initial language. */
export async function startChat(lang: Lang): Promise<boolean> {
  engine.lastLang = lang;
  set({ ready: true, startError: null });
  return true;
}

// The greeting is not saved, but it has a time: when you first met her (or the oldest saved message, if earlier).
const greetingMessage = (c: ChatCharacter, saved: ChatMessage[] = []): ChatMessage => ({
  who: "bot",
  text: inLang(c.greeting) || "",
  g: true,
  t: Math.min(firstSeen(c.id), saved[0]?.t ?? Infinity),
});

/**
 * Put a character on stage, restoring her saved chat (or starting with her greeting). `seed` replaces the saved chat (stories).
 * Returns whether the chat is fresh (only the greeting): then the greeting is typed out, otherwise shown at once.
 */
export function selectCharacter(c: ChatCharacter, seed?: ChatMessage[]): { fresh: boolean } {
  const { logs, pending } = get();
  let log = logs[c.id];
  // Read her saved chat again each time she comes on stage (the old pages did on every load; the chat list may have cleared
  // it since), unless a reply is still on the way.
  if (!(pending[c.id] > 0) || !log?.length) {
    const saved = seed ?? loadLog(c.id);
    // the greeting is not saved: show today's greeting (and today's name) above the old messages
    log = saved?.length ? [greetingMessage(c, saved), ...saved] : [];
    engine.histories[c.id] = rebuildHistory(log);
  }
  const fresh = !log.length;
  if (fresh) log = [greetingMessage(c)];
  set({ current: c.id, logs: { ...logs, [c.id]: log } });
  return { fresh };
}

// Record a message for character `id` (the screen shows it if she is on stage).
function say(id: string, who: ChatMessage["who"], text: string, flags: Partial<ChatMessage> = {}, extra: Partial<ChatState> = {}) {
  const msg: ChatMessage = { who, text, t: Date.now(), ...flags };
  const log = saveLog(id, [...(get().logs[id] || []), msg]);
  set({ ...extra, logs: { ...get().logs, [id]: log } });
}

const bump = (id: string, by: number) => ({ pending: { ...get().pending, [id]: Math.max(0, (get().pending[id] || 0) + by) } });

async function botReply(c: ChatCharacter, text: string) {
  set(bump(c.id, 1));
  const delay = new Promise((r) => setTimeout(r, 600 + Math.random() * 700));
  let reply: string;
  let failed = false;
  try {
    const ctx = {
      tod: todOf(), // the hour in Jakarta: the ghost's mood follows it
      memory: memoryOf(c.id) || undefined, // signed-in players: what she remembers about them
    };
    ({ text: reply, error: failed = false } = await (replyFn ? replyFn(c, text) : getReply(c, text, ctx)));
  } catch (err) {
    reply = `Something went wrong (${(err as Error).message}).`;
    failed = true;
  }
  await delay;
  // After a few Gemini failures in a row the status line says so, until the next success.
  const troubleNow = engine.failures >= TROUBLE_AFTER ? inLang(trouble) || null : null;
  if (!failed) (engine.histories[c.id] ||= []).push({ role: "user", text }, { role: "model", text: reply });
  say(c.id, "bot", reply, failed ? { e: true } : {}, { ...bump(c.id, -1), trouble: troubleNow });
}

/** Called by the message box. Returns false if the chat isn't ready, so the text stays put. */
export function sendMessage(c: ChatCharacter, text: string): boolean {
  if (get().current !== c.id) return false;
  say(c.id, "user", text);
  maybeUpdateMemory(c.id, engine.histories[c.id] || []);
  void botReply(c, text);
  return true;
}

// ---- Stories and tests ----

/** Forget everything (the engine too), as a fresh page load would. */
export function resetChat() {
  resetEngine();
  replyFn = null;
  set(initial());
}

/** Stories: a reply on the way (the thinking dots), or the "having trouble" status. */
export const setPending = (id: string, n: number) => set({ pending: { ...get().pending, [id]: n } });
export const setTrouble = (on: boolean) => set({ trouble: on ? inLang(trouble) || null : null });
export const setStartError = (text: string | null) => set({ startError: text });
