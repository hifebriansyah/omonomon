# Pocomon

Gloomy chatbot driven by pure JSON, no AI. Static, built for GitHub Pages.
Languages: English (`en`) and Indonesian (`id`).

The website also has an Android app (`../omonomon-android`) and an iOS app (`../omonomon-ios`), both without the games. See `AGENTS.md`.

## Content layout
- `source/persona.json`: per-language greeting, fallback replies and stopwords
  (stopwords are only used to detect which language the user is writing in).
- `source/rules/<topic>.<lang>.json`: rules, e.g. `daily.en.json`, `daily.id.json`.

Rule file:

    {"lang": "en", "rules": [{"triggers": ["rain", "how are you"], "priority": 0, "replies": ["..."]}]}

Matching: higher `priority` wins, then a rule in the user's language, then the longer
phrase. Rules that still tie share the turn at random. `safety.*.json` (priority 100)
answers crisis phrases with a caring, non-gloomy reply; keep it intact.

## Add a language (e.g. Spanish)
1. Add `"es": {"greeting": ..., "fallback": [...], "stopwords": [...]}` under `languages` in `persona.json`.
2. Add `source/rules/*.es.json` files with `"lang": "es"`. Write them natively, not as translations.
3. Add a Spanish `safety.es.json` with local crisis resources.

## Run locally
Needs Node 24+ and Python 3 with Pillow, numpy and scipy (`pip3 install pillow numpy scipy`). Run the Python asset/data build once (and again after you change the source rules or original art in `assets/img/`), then run the Vite dev server or production build:

    npm ci
    python3 tools/build_all.py          # images, scene cards, and rule shards in build/img/ and build/data/
    npm run dev                         # Vite dev server with HMR at http://localhost:5173
    npm run storybook                   # Storybook component workbench at http://localhost:6006

To build and serve the static production site locally:

    npm run build-storybook             # builds Storybook into build/client/storybook/
    npm run build                       # React Router pre-render + Workbox SW + postbuild into build/client/
    npx serve build/client              # or python3 -m http.server -d build/client

If your local server serves the repo folder itself (e.g. Apache at `/for-fun/chat-learning/`), the repo's `.htaccess`
maps `/`, `/<slug>/`, `/<slug>/history/`, `/games/...`, `/me/`, `/storybook/...`, `sitemap.xml` and `robots.txt` to the pages in
`build/client/` (run `python3 tools/build_all.py` and `npm run build` first; when serving from a subfolder such as `/for-fun/chat-learning`, build with `BASE_PATH=/for-fun/chat-learning npm run build`). Apache needs `LoadModule rewrite_module ...` enabled and
`AllowOverride FileInfo` (or `All`) on the web folder in `httpd.conf`, then `brew services restart httpd`.

## Deploy
Repo Settings > Pages > Source: **GitHub Actions**. Every push to `main` runs `python3 tools/build_all.py`, `npm run lint`, `npm run typecheck`, `npm run build-storybook`, and `npm run build`, then
publishes `build/client/` (including `/storybook/`). `build/` is generated and git-ignored.

## Addresses and SEO
GitHub Pages cannot route dynamically, so React Router (`react-router.config.ts`) pre-renders one real HTML file per address in both English (`/`) and Indonesian (`/id/`), and `scripts/postbuild.ts` stamps `<base href>` and generates `404.html`, `sitemap.xml` (`scripts/sitemap.ts`), and `robots.txt`. The app works like WhatsApp:
a chat list with a bottom tab bar (Chats, Whispers, Room, Games, Me); opening a ghost opens her chat with a back arrow.

| address | page | route module | indexed |
|---|---|---|---|
| `/` (and `/id/`) | chat list: the four ghosts, newest chat first with last message and time (Chats tab) | `app/routes/home.tsx` | yes |
| `/<slug>/` e.g. `/pocomon/` | that character's chat | `app/routes/character.tsx` | yes |
| `/<slug>/history/` | her chat history panel open | `app/routes/character-history.tsx` | no (`noindex`) |
| `/<slug>/profile/` | ghost profile, bio, bond progress, unlocked stories | `app/routes/character-profile.tsx` | yes |
| `/whispers/` | public ghost feed and comments (Whispers tab) | `app/routes/whispers.tsx` | yes |
| `/loved/` | visitor's loved whispers saved in browser | `app/routes/loved.tsx` | no (`noindex`) |
| `/room/` | interactive 3D/2D ghost room with furniture & decorations | `app/routes/room.tsx` | yes |
| `/games/`, `/games/<slug>/` | the game hub (Games tab) and one game (no tab bar) | `app/routes/games-hub.tsx`, `app/routes/game.tsx` | yes |
| `/leaderboard/` | weekly and all-time game leaderboards | `app/routes/leaderboard.tsx` | yes |
| `/me/` | guest/Google profile, candles, bond levels, badges, Privacy link (Me tab) | `app/routes/me.tsx` | no (`noindex`) |
| `/privacy/` | privacy page | `app/routes/privacy.tsx` | yes |
| `/storybook/` | interactive component & scene workbench | Storybook static build | no |

Each page has its own `<title>`, description, canonical link, `hreflang` (`en`, `id`, `x-default`), Open Graph and Twitter tags, a square share
picture (a character on the 1:1 scene, `build/img/scenes/1_1/`, made by `tools/make_scenes.py`), and JSON-LD built from a single source of truth in `app/features/seo/head.ts`. Also generated: `404.html`
(a real 404), `sitemap.xml` and `robots.txt`.

- Each chat remembers the view it was left in (`ghostmode:v1:<id>` in localStorage). The chat list links a chat to
  `/<slug>/history/` when it was last left in history, and to `/<slug>/` otherwise. Clearing a chat resets it.
- The first time a ghost is shown, the browser stores that time (`ghostseen:v1:<id>`). It is the time on a chat-list row
  without a chat and the date of her greeting in the history panel, like a new WhatsApp contact.
- The **slug** is the address and is its own field in `characters.json` (next to the numeric id), so renaming a
  label does not have to change the URL. Changing a slug changes a public link: do it rarely.
- Page text lives in `characters.json` (`seo.tagline`, `seo.description` with `{name}`) and `site.json`
  (site address, name, home title and description). `site.json` > `url` must match your custom domain.
- `<base href>` is `./`, `../`, `../../`, or `../../../` per page (stamped by `scripts/postbuild.ts`), so the site also works from a sub-folder.

## Benchmark
    python3 tools/gen_synthetic.py /tmp/syn
    python3 tools/make_shard.py --src /tmp/syn --out /tmp/syn-data

## Gemini replies (optional)
The page asks Gemini first and falls back to the local JSON rules if Gemini is
unreachable, slow (`TIMEOUT_MS`) or out of quota. Crisis phrases (priority 100) are
always answered by the local safety rule and never sent to Gemini.

The API key never goes in the page. It lives in a Cloudflare Worker, **omonomon-gemini**
(`worker/gemini.js`, at `geminimon.securhat.com`), which also holds the persona prompt, caps reply length and only accepts
requests from your site's origin. It does only two things: Gemini replies and the request log (Axiom). Everything else
(accounts, game progress, later features) lives in the separate **omonomon-api** Worker (`worker/api.js`,
at `apimon.securhat.com`), so nothing there can touch the Gemini key or budget.

Setup (no Node needed for deploying the Workers):
1. Get a key at https://aistudio.google.com/apikey (use a dedicated key/project).
2. Deploy from your machine (see "Deploy the Workers" below): `python3 tools/deploy_worker.py`.
3. dash.cloudflare.com > Workers & Pages > omonomon-gemini > Settings > Variables and Secrets:
   add `GEMINI_API_KEY` (type **Secret**) = your key. Deploys keep it. The other settings (`ALLOWED_ORIGINS`,
   `THINKING_BUDGET`) are plain variables kept in `worker/gemini.jsonc` and set on every deploy; optional
   `GEMINI_MODEL` (default `gemini-3.8-flash`) can be added there too.
4. `VITE_WORKER_URL` in `.env.production` (read by `app/config.ts`) is the Worker's domain (`https://geminimon.securhat.com/`). Commit and push.

Where the Worker runs matters: Google refuses the Gemini API from some places Cloudflare has data centres (Hong Kong
answers "User location is not supported"), and a Worker normally runs in the data centre nearest the visitor. So
`worker/gemini.jsonc` pins it near Singapore (`placement`, sent by `tools/deploy_worker.py`). If chat suddenly
falls back to canned lines, check the Axiom log for `status` 502 with `upstream` 400.

Instruction privacy: Gemini occasionally echoes part of its instructions (for example after a vague
message like "kenapa?"). Before a reply is returned, the Worker drops any sentence that repeats 7 or more
words in a row from the private instructions (not the examples), and asks Gemini again if nothing real is
left; if it still fails, the page shows its backup reply. Replies that leak nothing pass through unchanged.
The Worker's log says "stripped leaked instructions" when it happens. It catches word-for-word repeats only,
not paraphrases.

Cost safety: the origin check only stops other websites, not scripts that fake the
Origin header. Prefer a free-tier key (hard rate limits), or set a quota/budget cap on
the Google Cloud project, and watch usage.

## Deploy the Workers (from your machine, no Node, no GitHub)
1. Cloudflare dashboard > My Profile > API Tokens > Create Token with: Account > Workers Scripts > Edit,
   Account > D1 > Edit (for omonomon-api), Zone > Workers Routes > Edit and Zone > DNS > Edit on your domain.
2. Account ID: Workers & Pages overview page, right-hand side.
3. `cp .env.example .env` and fill in the values (file is git-ignored; `AXIOM_TOKEN` is optional).
4. Deploy after every edit:

       python3 tools/deploy_worker.py        # omonomon-gemini (worker/gemini.js, settings in worker/gemini.jsonc)
       python3 tools/setup_api.py            # once: the D1 database for omonomon-api
       python3 tools/deploy_worker.py api    # omonomon-api (worker/api.js, settings in worker/api.jsonc)
       python3 tools/deploy_worker.py edge   # omonomon-edge (worker/edge.js): each whisper link (/whispers/?n=7) gets its own
                                             # preview (that ghost's picture and her words), because the page is static and
                                             # link previews do not run scripts. A route on omonomon.securhat.com/whispers*,
                                             # no secrets; it reads the API Worker through a service binding.
                                             # Check it: curl -s -D - -o /dev/null "https://omonomon.securhat.com/whispers/?n=7" | grep -i x-omon-edge

   Each deploy also attaches the Worker's domain (the edge Worker its route) and turns its workers.dev address off.

## Limits
- `INPUT_MAX_CHARS` in `app/config.ts` (default 200) caps what a visitor can type; the Worker also cuts every
  message to 300 characters (`MAX_CHARS`), because a page-only limit can be bypassed.
- `HISTORY_TURNS` (default 8) is how many earlier messages go to Gemini.
- The Worker allows 20 requests a minute per IP (`ratelimits` in `worker/gemini.jsonc`, sent as a Cloudflare
  rate-limit binding by `tools/deploy_worker.py`). The `Origin` check only stops other websites: a script can fake
  that header, so this limit is what slows scripts down. Over the limit the Worker answers 429 and the page
  shows a 429 line in the character's voice (`busy` in `characters.json`; kept out of Gemini's context). Other failures use the
  backup replies, and after 3 in a row the status line shows `trouble` until the next success. For a stronger guard add a Cloudflare WAF rate-limiting rule on the Worker's own domain.

- Chats are saved per character in the visitor's own browser (`localStorage`, last 60 messages each) and
  restored on reload. Nothing is sent to a server for this. The chat list's ... menu > Clear chat deletes one character's chat.

## Games
`/games/` lists the mini-games and `/games/<slug>/` is one game (pre-rendered from `games.json`; a game only gets a page once `"ready": true`). Code is in `app/features/games/`:

| game | ghost | folder | how it plays |
|---|---|---|---|
| Hop Hop | 1 | `runner/` | one-button endless runner: hop over tombstones |
| Night Rounds | 2 | `rounds/` | tap the rooms that light up before the timer runs out; 3 missed calls end the shift |
| Quiet Wish | 3 | `memory/` | slow memory game with four petals; no timer, 3 sighs |
| Hair Catch | 4 | `catch/` | slide to catch falling secrets with her hair, dodge the dark ones; 3 lives |
| Congklak | 1 | `congklak/` | traditional Indonesian mancala board against Pocomon |
| Ghost Riddles | 3 | `ghost-riddles/` | bilingual Indonesian folklore word-guessing riddles |
| Dare Night | all | `dare-night/` | pass-and-play or solo party prompts with the ghosts |
| Daily Challenge | all | `daily/` | daily seeded game challenge with streak bonus |
| Hop Hop 3D | 1 | `hop-hop-3d/` | 3D endless lane hopper in React Three Fiber (with 2D fallback) |
| Lantern Flight | 4 | `lantern-flight/` | 3D lantern flight through banyan branches (with 2D fallback) |
| Haunted Ward | 2 | `haunted-house/` | 3D corridor inspection puzzle (with 2D fallback) |

`games.json` holds each game's text, `type`, reactions per score tier, and its balance:
`tiers` (score limits for the low/mid reactions), `recordMin` (score from which a new best gets the record reaction) and
`scorePerCandle` (points per candle; the games score on different scales). See `app/features/games/README.md` for how to add a new game.

## Whispers (the 2nd tab)
Each ghost posts short public updates in her own voice, written by Gemini, the same for every visitor.
- **Timer, not visitors:** `omonomon-api` has a cron trigger (`crons` in `worker/api.jsonc`, every 15 minutes). The timer ticks every 15 minutes (it also
  redraws pictures), and the first tick of each 30-minute slot (`WHISPER_EVERY_MS`) asks the Gemini Worker's `/whisper` route for one
  whisper. Every two hours is a round in which each ghost posts once, in an order shuffled from the round's number (`roundOrder` in
  `worker/api.js`; a round never opens with the ghost who closed the last one), so 48 whispers a day (plus retries), with a topic
  (a thought, a complaint, a question for followers, ...) and the Jakarta time of day. English and Indonesian come in one call.
  Posts are kept for good in the D1 table `whispers` (`WHISPER_KEEP_MS` in worker/api.js: null keeps them, a number of ms deletes older ones); `GET /whispers` (public, cached 2 minutes) pages through them, newest first.
- **Safety:** `/whisper` needs the shared secret `INTERNAL_TOKEN` (in `.env`; the deploy script sets it on both Workers) on top of the
  origin rules. Gemini's answer is rejected if it has links, handles, self-harm wording, a bad length or copies the instructions
  (`cleanWhisper` in `worker/gemini.js`), and the last 3 whispers of the ghost are passed along so it does not repeat itself.
- **What a whisper is about:** every whisper points to something from Indonesia that the ghost "found", shown as a card with its picture,
  title and source (opens the original in a new tab); the ghost writes her own short thought about it. The API Worker (`findLinks` in
  `worker/api.js`) takes turns between three sources: **news articles** (RSS of Antara and CNN Indonesia, light sections only: technology,
  lifestyle, entertainment, sport), **trending topics** (Google Trends for Indonesia, only through news items from Indonesian sites) and
  **popular videos** (YouTube's most popular in Indonesia from channels that say they are in Indonesia; needs the optional secret
  `YOUTUBE_API_KEY` in `.env`, otherwise this source is skipped). A candidate is dropped when it is already used, has no https picture, or
  its title or summary has a heavy subject (crime, disasters, death, politics, religion: the word list `HEAVY`); the Gemini Worker can still
  turn one down (`skip`), and then the next candidate is tried. With nothing usable the whisper is a plain thought, as before. TikTok and
  Instagram are not used: they have no public way to read what is popular, and scraping them breaks their terms. Only links and the
  sites' own pictures are shown (never their text), the picture is loaded from the site itself. The picture is the article page's own
  `og:image` when it exists and really is a picture (`betterThumb`: the page's `<head>` is read, the image is checked with a small
  request, tiny placeholders are refused); otherwise the picture from the feed is used. New columns on `whispers`
  (`link_url`, `link_title`, `link_source`, `thumb_url`) come from `python3 tools/setup_api.py`.
- **Language:** the pages and whispers use English or Indonesian. Language is managed by `i18next` (`app/i18n/index.ts`, stored in
  the browser as `ghostlang`) and defaults to Indonesian until a visitor chooses or visits an `/id/` URL. UI strings live in `app/i18n/en.ts` and `app/i18n/id.ts`; text that lives in data files has
  an Indonesian version next to the English one: `games.json` > `hub.id` and each game's `id` (tagline, description), `characters.json` > `statusId` and `seo.id`, `site.json` >
  `titleId`/`descriptionId`. When you add a game or a ghost, add those Indonesian fields too, or the English text shows.
- **Page:** `/whispers/` (`app/features/whispers/WhispersFeed.tsx`) and an unread dot on the tab (`app/features/whispers/whisper-badge.ts`).
- **Comments:** under each whisper anyone can comment, no sign-in. The nickname is made up for the visitor (`app/features/whispers/identity.ts`) and can
  be changed on the Me page. Each comment goes to the Gemini Worker's `/comment` route, which in one call decides whether it may be
  shown (no hate, sexual content, threats, personal data, spam, links; talk of self-harm is not posted and the writer gets a kind
  message) and writes the ghost's short reply in her voice. If Gemini cannot answer, nothing is posted. Limits: 200 characters,
  10 comments per browser per day, 4 per minute per IP (`COMMENT_LIMITER`), 300 per day in total (a circuit breaker for the Gemini
  cost). Authors can delete their own comment: the row stays in the database with `deleted = 1` and the page shows "deleted" instead of the text (old databases get the column from `python3 tools/setup_api.py`); comments stay with their whisper. The browser's random id is stored
  server-side only as a hash. `setup_waf.py` keeps `/whisper` and `/comment` out of the edge rate limit because only the API Worker calls them.
- **Moderate:** `python3 tools/whisper_now.py --comments` lists the newest comments with numbers, `--delete-comment 7` removes one.
- **Love:** a heart with a public count on each whisper (`PUT/DELETE /whispers/<n>/love`, one love per browser: the table `loves` keeps a hash
  of the browser's random id, and a repeat love is ignored). The tap shows at once; taps are combined (only the last state is sent, after half a second, and an earlier request still on its way is cancelled), and it is undone if the server cannot be reached. The feed
  list is cached for 2 minutes, so other people's counts can lag a little. The visitor's own loves also go to *Loved whispers* (`/loved/`,
  linked from the Me page, with a count): that list lives in the browser (`app/features/whispers/loved-store.ts`) together with a copy of each whisper's
  text, so a loved whisper stays even if the feed ever deletes it. It is not saved to the account yet.
- **Make them whisper now:** `python3 tools/whisper_now.py` writes one new whisper from every ghost (`... 2 4` for only some,
  `--list` shows the latest with their numbers, `--delete 12` removes one). Each whisper is one Gemini call.
- **Or by hand** with curl (needs the secret; send an `Origin: https://omonomon.securhat.com` header too, the edge rule requires it):

      # write one now (optional {"ghost": "1"} to choose who)
      curl -X POST https://apimon.securhat.com/internal/whisper -H "Origin: https://omonomon.securhat.com" \
        -H "Content-Type: application/json" -H "X-Internal-Token: $INTERNAL_TOKEN" -d '{}'
      # delete post number 12
      curl -X DELETE https://apimon.securhat.com/internal/whisper/12 -H "Origin: https://omonomon.securhat.com" \
        -H "Content-Type: application/json" -H "X-Internal-Token: $INTERNAL_TOKEN"

- The tab is called "Whispers" ("Bisikan" in Indonesian): change `tabWhispers` in `app/i18n/en.ts` and `app/i18n/id.ts`.

## Bond, quests and streak
- **Bond XP** (per ghost, levels 1 to 10, titles from Stranger to Soulmate in `app/i18n/`): games give 5 XP plus 2 per candle; every
  message sent gives 2 XP, up to 20 XP a day per ghost. Level-ups show a toast in the chat.
- **Payoffs:** the Me page and character profile page open each ghost's stories (`stories.json`, at bond levels 3 and 6); Gemini gets the bond level
  and lets it colour the ghost's tone in four steps (levels 1-2, 3-5, 6-8, 9-10; `BOND_TONES` in `worker/gemini.js`).
- **Daily quests:** three a day, the same for everyone, picked from the date (`app/features/games/quests.ts`: one about
  chatting, one about games, one about bond XP). Each pays candles; finishing all three adds a 10 candle bonus.
- **Streak:** finishing at least one quest a day keeps it going; a missed day resets it to 1. The best streak is kept.
- Today's counters stay on the device; candles, bond, bests and the streak are saved to the account and merged (larger value wins,
  the streak with the later day wins).

## Accounts and saved progress (omonomon-api)
Optional. Without it, candles, bonds and best scores are kept in this browser only (guest mode). With it, a player can
sign in with Google on the Me page and their progress follows them across devices.

- `worker/api.js` is the **omonomon-api** Cloudflare Worker (separate from the Gemini one, so it can never touch the Gemini budget) with a D1 database named `omonomon`
  (`worker/schema.sql`: users, sessions, progress). It verifies Google's ID token (signature, issuer, audience, expiry),
  creates the account on first sign-in, and gives back a random session token (only its SHA-256 hash is stored).
  Endpoints: `POST /auth/google`, `GET /me`, `PUT /progress`, `POST /auth/logout`, `DELETE /me`.
  Progress is merged, never overwritten: for every number the larger value wins. Numbers are capped and odd keys dropped.
- Client: `app/features/account/account.ts` (sign-in, refresh, sign out, delete account, push after each run) and the
  Me page (`app/features/shell/MePage.tsx`). The session token is kept in `localStorage` (Bearer header, not a cookie, so sign-in also works on localhost).
- `erd.html` is a diagram of the D1 tables (one file, open it in a browser). Update it when the schema changes.
- Setup (needs an API token with Account > D1 > Edit; the other permissions are the ones the chat Worker already uses):

      python3 tools/setup_api.py           # create the D1 database and its tables (writes worker/api-db.json)
      python3 tools/deploy_worker.py api   # upload worker/api.js (settings in worker/api.jsonc) and attach apimon.securhat.com

  Then set `VITE_API_URL` in `.env.production` and push. The sign-in button appears only when `API_URL` is set.
- Google console: the OAuth client needs `https://omonomon.securhat.com` and `http://localhost` as authorized
  JavaScript origins. The client ID is public (`.env.production` and `worker/api.jsonc`); the client secret is not used.
- Privacy: the account stores the Google id and email only. Chat logs are never linked to accounts. Delete account on the
  Me page removes the user, sessions and progress.

## Edge rules (Cloudflare WAF)
New hostnames are probed by scanners within minutes, and every request that reaches a Worker counts toward the free
plan's 100,000 a day, even when the Worker answers 403. `python3 tools/setup_waf.py` creates two rules that stop them
at Cloudflare's edge, before the Worker runs (needs a token with Zone > Zone WAF > Edit): requests to the Worker
hostnames without the site's `Origin` header are blocked, and each IP is limited to 40 requests per 10 seconds there (generous on purpose: many people share one address on mobile networks, and a country exemption such as "not Indonesia" needs a paid Cloudflare plan).
The hostnames and allowed origins are read from `worker/gemini.jsonc` and `worker/api.jsonc`; run it again after a
change. Check usage any time with the Workers analytics in the dashboard.

## Request log (Axiom, optional)
If the Worker has the secret `AXIOM_TOKEN` (an ingest-only token for one dataset), it sends one line per request to
Axiom (both Workers, one dataset; the `worker` field says which): time, HTTP `status`, error word, `method`, `url` (host, path
and query, at most 200 characters), `ua` (browser type), country and duration. The Gemini Worker also logs character id,
Gemini calls and upstream status, **and the visitor's IP address, their message and the reply**; the API Worker logs the IP
address too (`LOG_IP` = `off` leaves it out) but never a credential, token, email or progress. That is personal data, so the site needs a privacy notice
that says so, and the dataset's retention (30 days by default) should stay short. Set the Worker text variable
`LOG_CHAT` to `off` to log only the technical fields. Optional text variables on the Worker:
`AXIOM_DATASET` (default `omonomon`) and `AXIOM_URL` (the dataset's edge address; default
`https://us-east-1.aws.edge.axiom.co`, the other is `https://eu-central-1.aws.edge.axiom.co`; it must match the account's region). Without the token nothing is sent. Useful questions to ask the data: how many 429s
per hour, which character is busiest, how many Gemini calls (cost), which countries.

## Code layout
```
app/
  root.tsx, routes.ts        React Router 7 root layout, route table (English + /id/ prefix)
  routes/                    thin route modules (meta + page component)
  config.ts                  typed config from import.meta.env (VITE_WORKER_URL, VITE_API_URL, ...)
  data/                      static JSON imports (characters.json, games.json, site.json, stories.json)
  i18n/                      i18next setup and EN/ID translation dictionaries
  lib/                       storage.ts (sole localStorage/sessionStorage wrapper), util.ts (fnv1a, normalize)
  styles/                    tokens.css, tailwind.css, chat.css, shell.css
  features/
    chat/                    ChatScreen, Stage2D, Composer, HistoryDrawer, rules, replies, chat store
    shell/                   TabShell, HomeList, Profile, MePage, PrivacyPage, TopBar, InstallBanner, ToastHost
    whispers/                WhispersFeed, WhisperCard, CommentPanel,LovedList, identity, badge-toast
    games/                   Hub, GamePage, LeaderboardPage, progress, quests, sound, and 11 games
    three/                   React Three Fiber StageCanvas, ChatBackdrop, RoomPage, Room2D, scene-kit
    seo/                     head.ts (single source of truth for titles, meta, canonical, hreflang, JSON-LD)
    account/                 Google Sign-In and cloud progress sync (account.ts)
    pwa/                     Workbox service worker (sw.ts) and registration (register.ts)
.storybook/                  Storybook 10 configuration and global decorators (lang, 3D, ghost, viewport)
scripts/                     postbuild.ts (<base href>, 404.html, robots.txt, assets copy) and sitemap.ts
characters.json, games.json, site.json, stories.json   character, game, SEO, and story definitions
assets/img/                  your big original art, 2048px (not published)
build/                       generated output (git-ignored, never edit by hand):
  img/                       web images (WebP) made from assets/img by tools/make_images.py and tools/make_scenes.py
  data/                      the reply library made by tools/make_shard.py
  client/                    static site output generated by `npm run build` (published to GitHub Pages)
source/                      the rule library source (tools/make_shard.py builds it into build/data/)
worker/                      the Cloudflare Workers: gemini.js, api.js, and edge.js
tools/                       build_all.py, make_images.py, make_scenes.py, make_shard.py, deploy_worker.py, setup_api.py, setup_waf.py, whisper_now.py, gen_synthetic.py
```

## Characters
The chat list has four ghost characters (`characters.json`, web images in `build/img/`;
the 2048px originals are in `assets/img/` and are not published):

| id | name (a label) | personality |
|---|---|---|
| `1` | Pocomon (pocong, purple bow) | gloomy and the most direct: blunt, no sugarcoating; also has the 700-rule JSON library as backup |
| `2` | Ngesomon (suster ngesot) | busy big sister: brisk, nagging out of love, no pet names for you |
| `3` | Sundemon (sundel bolong, sunflower) | the most despairing: bleak, hollow, resigned; never tells you to give up, softens if you sound hopeless |
| `4` | Kuntimon (kuntilanak) | hyper and the most curious about you: asks one nosy question every reply |

**The id is a number and never changes; the name is only a label.** Everything that must stay put is keyed by
the number: saved chats in people's browsers (`ghostchat:v1:2`), the Worker's persona (`CHARACTERS["2"]`),
the original art (`assets/img/2.png`) and the generated images (`build/img/2.webp`). So you can rename a
character by editing only `name` (and the greeting/typing text that mentions it) in `characters.json`: her
saved history, images and persona are untouched. Saved chats don't store the greeting, so even that
text follows the new name. New character: use the next number (highest + 1) and never reuse a retired one.
Keep names out of the `greeting`, `fallback` and `status` text (say "Hey!", not "Hey! Ngesomon here"), so a rename is
one edit. `python3 tools/make_shard.py` warns if `characters.json`, the image names, the original art and the Worker drift apart,
or if a name appears in that text.

- Each character has her own chat and memory; switching keeps the other chats.
- Personas live in `worker/gemini.js` (`CHARACTERS`), so visitors can't swap prompts.
  **After editing a persona, run `python3 tools/deploy_worker.py`.**
- If Gemini fails: Pocomon uses the JSON library; the others use a few backup lines
  from `characters.json` (`fallback`). Crisis phrases always use the local safety rule.
- Add a character: pick the next id (say `5`), put the big PNG (white background is fine) in `assets/img/5.png` and the head-only one in `assets/img/head-5.png`,
  add an entry to `characters.json` (`id`: `"5"`, `image`: `build/img/5.webp`, `stage`: `build/img/stage/5.webp`, `head`: `build/img/heads/5.webp`, and the head art in `assets/img/head-5.png`),
  add `"5": {...}` to `CHARACTERS` in `worker/gemini.js`, and run `python3 tools/build_all.py` and `npm run build`
  (needs `pip3 install pillow numpy scipy`; GitHub Actions does the same on deploy) to cut out the background and make the web images.

## Site icons (two separate sets)
| Source (you edit) | Becomes | Used for |
|---|---|---|
| `assets/img/favicon.png` | `build/img/favicon.ico` (16/32/48 px, **transparent**) | the browser tab |
| `assets/img/appicon.png` | `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` (opaque) | phone home screens, Android/Chrome install |

`python3 tools/make_images.py` builds both sets. For the favicon, the white background of your picture is removed
(only the white connected to the outside edge, like the characters), so draw it on plain white or already
transparent. The app icon stays a full opaque square, which phones need. `app/root.tsx` links only the favicon
as `rel="icon"` and the app icon as `apple-touch-icon`, so the tab never shows the busy app icon.
If a source file is missing its set is skipped. Browsers cache favicons hard: after changing one,
hard-refresh or reopen the tab.

## Install as an app (PWA)
`manifest.webmanifest` makes the site installable ("Install app" in Chrome and Edge, "Add to Home screen"
on Android; iPhone uses the `apple-touch-icon`). Edit it for the name and colours. Its icons are
`build/img/icon-192.png` and `icon-512.png`, which `make_images.py` builds from **`assets/img/appicon.png`**
(never from `favicon.png`, which is only the tab icon). `id` gives the installed app a fixed identity, so later edits to
`start_url` or the name don't make Chrome treat it as a different app. Don't rename or move
`manifest.webmanifest`: browsers then stop updating apps people already installed. `app/features/pwa/sw.ts` (built with `vite-plugin-pwa` `injectManifest`) precaches hashed assets and caches `build/img/` and `build/data/` while keeping Worker requests (`geminimon`, `apimon`) `NetworkOnly`.

## Look
Comic style: the selected character is shown big on a halftone panel in her accent colour (with an optional React Three Fiber 2.5D backdrop).
Her reply appears in a speech bubble (typed out letter by letter, click to skip); your last
message is the small bubble at the bottom right. The History button opens the full log.
