// Mein Chaos server: a Cloudflare Worker that keeps the Anthropic key server-side.
// Each turn runs the storyteller, then a separate continuity check; a contradiction triggers one retry before returning.
import Anthropic from "@anthropic-ai/sdk";
import { AFTERDARK, FEEDBACK, GAME, WRITER_ONLY, PITCHES, CHAPTER, CONTINUITY, TRANSLATE } from "./prompts.js";

const MODEL = "claude-opus-5-5";

const S = {
  str: { type: "string" },
  bool: { type: "boolean" },
  obj: (props, req) => ({ type: "object", properties: props, required: req || Object.keys(props), additionalProperties: false }),
  arr: (items) => ({ type: "array", items }),
};
const BUBBLE = S.obj({ de: S.str, en: S.str, voice: S.bool });
const SCHEMAS = {
  afterdark: S.obj({ bubbles: S.arr(BUBBLE), call: S.bool }),
  prose: S.obj({ paragraphs: S.arr(S.str) }),
  feedback: S.obj({ natural: S.str, conveyed: S.str, changes: S.arr(S.obj({ from: S.str, to: S.str, why: S.str, kind: { type: "string", enum: ["grammar", "register", "regional", "spelling"] } })) }),
  game: S.obj({
    paragraphs: S.arr(S.str),
    choices: S.arr(S.obj({ id: S.str, label: S.str, de: S.str, en: S.str })),
    inspect: S.arr(S.obj({ id: S.str, label: S.str, text: S.str })),
    stateDelta: S.obj({
      clues: S.arr(S.obj({ id: S.str, title: S.str, text: S.str })),
      flags: S.arr(S.str), knows: S.arr(S.obj({ who: S.str, fact: S.str })),
      promises: S.arr(S.obj({ who: S.str, text: S.str })), pending: S.arr(S.str),
      stage: { type: "string", enum: ["strangers", "acquaintances", "friends", "almost", "together"] },
      location: S.str, time: S.str, episode: { type: "integer" },
    }),
  }),
  pitches: S.obj({ pitches: S.arr(S.obj({
    title: S.str, location: S.str, relationship: S.str, trope: S.str, problem: S.str, de: S.str, en: S.str, tone: S.str, intensity: S.str, length: S.str, hook: S.str,
    dims: S.obj({ setting: S.str, relationship: S.str, inciting: S.str, conflict: S.str, device: S.str, resolution: S.str }),
  })) }),
  chapter: S.obj({ title: S.str, paras: S.arr(S.str), choices: S.arr(S.obj({ after: { type: "integer" }, replace: { type: "integer" }, end: S.bool, prompt: S.str, options: S.arr(S.obj({ id: S.str, label: S.str, de: S.str, en: S.str, main: S.bool, paras: S.arr(S.str), next: S.str })), own: S.arr(S.str) })), vocab: S.arr(S.arr(S.str)), notes: S.obj({ outline: S.str, timeline: S.arr(S.str), promises: S.arr(S.str), ending: S.str }) }),
  check: S.obj({ ok: S.bool, issues: S.arr(S.str) }),
  translate: S.obj({ options: S.arr(S.obj({ de: S.str, en: S.str, style: { type: "string", enum: ["natural", "simpler", "bolder"] } })), note: S.str }),
};

class Refused extends Error {}

async function ask(client, { system, user, schema, effort = "medium", maxTokens = 16000, extra = [] }) {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    output_config: { effort, format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: user }, ...extra],
  });
  if (response.stop_reason === "refusal") throw new Refused("The storyteller declined this turn. Try rephrasing or steering the scene.");
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return JSON.parse(text);
}

// Storyteller → continuity check → one retry with the issues.
async function tell(client, mode, system, user, schema, state, opts = {}) {
  let draft = await ask(client, { system, user, schema, ...opts });
  const check = await ask(client, { system: CONTINUITY, schema: SCHEMAS.check, effort: "low", maxTokens: 4000,
    user: JSON.stringify({ mode, state, draft }) });
  if (!check.ok && check.issues.length) {
    draft = await ask(client, { system, schema, ...opts,
      user: user + "\n\nYour previous draft was rejected by the continuity checker for: " + check.issues.join("; ") + ". Write the turn again without these problems." });
  }
  return draft;
}

const novel = (dims, prior) => !prior.some((p) => p.inciting === dims.inciting) &&
  prior.every((p) => ["setting", "relationship", "inciting", "conflict", "device", "resolution"].filter((k) => String(p[k]).toLowerCase() !== String(dims[k]).toLowerCase()).length >= 4);

const ROUTES = {
  async afterdark(client, b) {
    return tell(client, "afterdark", AFTERDARK, JSON.stringify(b), SCHEMAS.afterdark, { facts: b.facts, paused: b.paused }, { effort: "low", maxTokens: 8000 });
  },
  async prose(client, b) {
    return tell(client, "afterdark-prose", AFTERDARK + "\nNow continue the latest exchange as a written scene in second person, present tense, 3–6 paragraphs, German dialogue as {German|English}.", JSON.stringify(b), SCHEMAS.prose, {}, { maxTokens: 12000 });
  },
  async feedback(client, b) {
    return ask(client, { system: FEEDBACK, user: JSON.stringify(b), schema: SCHEMAS.feedback, effort: "low", maxTokens: 4000 });
  },
  async translate(client, b) {
    return ask(client, { system: TRANSLATE, user: JSON.stringify({ text: b.text, level: b.level, recent: b.recent }), schema: SCHEMAS.translate, effort: "low", maxTokens: 4000 });
  },
  async game(client, b) {
    return tell(client, "game", GAME + "\n\n" + WRITER_ONLY, JSON.stringify(b), SCHEMAS.game, b.slot);
  },
  async pitches(client, b) {
    const prior = b.history || [];
    let out = [];
    for (let attempt = 0; attempt < 3 && out.length < 5; attempt++) {
      const res = await ask(client, { system: PITCHES, user: JSON.stringify({ prior, titles: b.titles, have: out }), schema: SCHEMAS.pitches });
      for (const p of res.pitches) if (out.length < 5 && novel(p.dims, prior.concat(out.map((x) => x.dims)))) out.push(p);
    }
    return { pitches: out, limited: out.length < 5 };
  },
  async chapter(client, b) {
    return tell(client, "chapter", CHAPTER, JSON.stringify(b), SCHEMAS.chapter, { notes: b.notes }, { effort: "high", maxTokens: 32000 });
  },
};

function cors(env, req) {
  const origin = req.headers.get("origin") || "";
  const allowed = (env.ALLOWED_ORIGIN || "").split(",").map((s) => s.trim());
  return {
    "access-control-allow-origin": allowed.includes(origin) ? origin : allowed[0] || "",
    "access-control-allow-methods": "POST, GET, OPTIONS",
    "access-control-allow-headers": "content-type",
    vary: "origin",
  };
}

export default {
  async fetch(req, env) {
    const headers = { ...cors(env, req), "content-type": "application/json" };
    if (req.method === "OPTIONS") return new Response(null, { headers });
    const url = new URL(req.url);
    if (url.pathname === "/health") return new Response(JSON.stringify({ ok: true, model: MODEL, configured: !!env.ANTHROPIC_API_KEY }), { headers });
    const route = ROUTES[url.pathname.replace(/^\//, "")];
    if (req.method !== "POST" || !route) return new Response(JSON.stringify({ error: "not found" }), { status: 404, headers });
    if (!env.ANTHROPIC_API_KEY) return new Response(JSON.stringify({ error: "Server has no ANTHROPIC_API_KEY secret." }), { status: 500, headers });
    try {
      const body = await req.json();
      const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
      const out = await route(client, body);
      return new Response(JSON.stringify(out), { headers });
    } catch (e) {
      if (e instanceof Refused) return new Response(JSON.stringify({ error: e.message }), { status: 422, headers });
      if (e instanceof Anthropic.RateLimitError) return new Response(JSON.stringify({ error: "Rate limited. Try again in a moment." }), { status: 429, headers });
      if (e instanceof Anthropic.APIError) return new Response(JSON.stringify({ error: "Model API error " + (e.status || "") }), { status: 502, headers });
      return new Response(JSON.stringify({ error: String(e.message || e) }), { status: 500, headers });
    }
  },
};
