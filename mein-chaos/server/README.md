# Mein Chaos server (optional Live AI)

A Cloudflare Worker that keeps the Anthropic API key server-side and runs three separate jobs: the storyteller (After Dark, Ewig Dein, pitches, chapters), German feedback, and a continuity checker that reviews each story turn against canon and the known state before it is returned (one retry on a contradiction).

Canon and the writer-only season notes are in `prompts.js` and never sent to the browser.

## Deploy

```bash
cd mein-chaos/server
npm install
```

```bash
npx wrangler login
```

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

Edit `ALLOWED_ORIGIN` in `wrangler.toml` if your site isn't `https://ymv1992.github.io`, then:

```bash
npx wrangler deploy
```

Paste the printed `https://….workers.dev` address into the app under Settings → Live AI.

## Endpoints

`GET /health`, `POST /afterdark`, `/prose`, `/feedback`, `/game`, `/pitches`, `/chapter`. All responses are JSON validated against a schema (structured outputs). Model: `claude-opus-5-5` with server-side refusal fallback enabled (`fallbacks: "default"`); a declined turn returns HTTP 422 with a plain message and the app keeps working.

Status: syntax-checked and the health route was run locally. It has not been run against the live API from this repository.
