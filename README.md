# FOUNDER HUNTER — Autonomous Outreach Engine

Autonomous founder discovery, deep research, personalized `/before` funnel creation and
outreach engine. Built as a [Bankr](https://bankr.bot) app: a single-file dashboard plus
three sandbox scripts that the Bankr runtime schedules and executes.

## What's in here

| Path | What it is |
| --- | --- |
| `index.html` | The whole dashboard — markup, CSS and JS in one ~2.7k-line file. Renders prospects, metrics, activity feed and settings; every action is dispatched with `bankr.invokeScript(...)` and state is reloaded from `bankr.appKV`. |
| `manifest.json` | Bankr app manifest — slug, permissions (`fetch:http`, `read/write:appdata`, `read:secrets`), the daily 06:00 cron, and the script list. |
| `scripts/runHunterPipeline.ts` | Pipeline progression. Recomputes the metrics snapshot from the prospect list; `mode: "clear"` resets all app data. |
| `scripts/manageProspect.ts` | The engine: discovery, enrichment, research, `/before` page generation, outreach drafting/sending, reply classification. |
| `scripts/agent37Worker.ts` | Agent37 cloud sandbox control — billing/instance status, starting instances, dispatching deep-research jobs to a persistent worker. |
| `types/bankr-runtime.d.ts` | Ambient declarations for the globals the sandbox injects (`args`, `appKV`, `secrets`, `http`, `bankr`, `log`). |
| `tools/typecheck.mjs` | Typecheck harness (see [Typecheck](#typecheck)). |
| `.github/workflows/typecheck.yml` | CI: runs the typecheck on every push to `main` and every PR. |

## Local setup

Requires Node 20 or newer (Node 24 is what this was verified on).

```bash
npm install
npm run typecheck
```

There is no build step and no dev server: `index.html` is the app. The dashboard guards on
`window.bankr` at every call site, so opening the file directly in a browser works but
shows an empty dashboard — data and scripts only exist inside the Bankr host. To exercise
real behaviour, load the app in Bankr instead of a plain browser.

## Configuration

### Secrets

Set these in the Bankr app's secret store (`read:secrets` permission). Every one is read
with `secrets.get(...)` and the calling branch returns a clear error if it is missing.

| Secret | Used for |
| --- | --- |
| `EXA_API_KEY` | `api.exa.ai` — discovery, deep research and email lookups |
| `HUNTER_API_KEY` | `api.hunter.io/v2` — email enrichment and verification |
| `GOOGLE_PLACES_API_KEY` | `places.googleapis.com` — company/location resolution |
| `PLUNDER_AND_RIFFLE_API_KEY` | `bot.plunderandriffle.com` — `/before` funnel generation (MCP) |
| `AGENT37_API_KEY` | `api.agent37.com` — cloud instance status and job dispatch |

The manifest grants `fetch:http`, so all outbound calls go through the sandbox `http.fetch`
or `bankr.fetchHttp` helpers rather than a raw `fetch`.

### App data (`appKV`)

| Key | Contents |
| --- | --- |
| `prospects_snapshot` | Array of prospects: company, founder, score, research, funnel URL, outreach state |
| `metrics_snapshot` | Discovered / qualified / pages created / emails / DMs / replies / meetings / conversions |
| `activity_snapshot` | Rolling activity feed shown in the dashboard |
| `settings_snapshot` | Target per day, minimum quality score, preferred channel, outreach cap, follow-up days, `autonomousSending` flag |

`runHunterPipeline` with `mode: "clear"` empties all four.

## Scripts and actions

All three scripts read their input from the injected `args` object. Internally they look
like a module with top-level `await`/`return`, because the Bankr sandbox executes each file
as the body of an async function — not as a module.

**`manageProspect`** (`args.action`)

| Action | Effect |
| --- | --- |
| `list` (default) | Return the current prospects, metrics, activity and settings |
| `discover` | Find new founders (Exa, X, Google Places) |
| `deep_research` / `batch_deep_research` | Research a prospect, or all qualified ones |
| `create_funnel_and_outreach` | Build the Plunder & Riffle `/before` page and draft outreach |
| `poll_before_status` | Poll a render in progress |
| `send_outreach` | Send on the preferred channel |
| `classify_reply` | Classify an inbound reply |
| `update_settings`, `update_prospect_data`, `chat_update_copy` | Edit settings, a prospect, or outreach copy |
| `inject_vc_mix`, `batch_build_everything`, `stop_all_renders` | Seed an investor mix, batch-build (currently disabled in the UI), abort renders |

**`agent37Worker`** (`args.action`): `status` (default), `start_instance`,
`dispatch_deep_research`, `cloud_scout_hunt`.

**`runHunterPipeline`** (`args.mode`): `cron` (default) recomputes metrics, `clear` resets state.

### Schedule

`manifest.json` runs `runHunterPipeline` on `0 6 * * *` (06:00 daily, `enabled: true`).
Everything else is triggered from the dashboard or on demand.

## Typecheck

```bash
npm run typecheck
```

`tools/typecheck.mjs` wraps each file in `scripts/` in an async function (mirroring the
sandbox), writes the copies to `.typecheck/`, and runs `tsc --noEmit` over them together
with the ambient declarations. This is what makes the check possible at all: raw `tsc`
rejects the top-level `await`/`return` (TS1108) and would treat the three files as one
global scope, where their top-level `const action` declarations collide.

Scope note: `tsconfig.json` uses `"strict": false`. The scripts are untyped sandbox code
written against `any`-shaped API responses, so strict mode produces a long list of
inference cascades rather than real bugs. The check catches what has actually broken in
practice — syntax errors, undeclared identifiers (this is how the injected `log` helper was
found), wrong call signatures. Tightening to `"strict": true` would mean annotating
`manageProspect.ts`; that is a deliberate follow-up, not an accident.

CI runs the same command on Node 20 via `.github/workflows/typecheck.yml`.

## Deploying

The app is defined entirely by `manifest.json` plus the files it lists, so shipping means
uploading a new manifest version (currently `38`) with these files. Bump `version` in
`manifest.json` when the shipped behaviour changes, or the platform may keep serving the
previous build.
