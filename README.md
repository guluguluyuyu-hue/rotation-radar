# Rotation Radar — Solana Narrative & Long-Tail Tracker

**Entry for:** Superteam Earn · CoinGecko "Long Tail" Hackathon — **Analytics, Data & Media** track (build window 1–15 Dec 2026).
**Built from 1 Dec onwards:** this is a new project created during the hackathon window (first built 5 Dec 2026); it is not a pre-existing project or a Builder Kit recipe reskin.

## What it does

Most dashboards show prices. Rotation Radar shows **where attention and liquidity are moving next** in the Solana ecosystem, and turns it into a briefing people can share:

1. **Narrative Rotation Board** — CoinGecko coin categories (Solana Ecosystem, AI, DePIN, RWA, memes, DeFi, payments, liquid staking…) ranked by a transparent rotation score blending 24h market-cap momentum with turnover (volume ÷ market cap).
2. **Under the Radar** — Solana-ecosystem tokens outside the top ranks trading an unusually high share of their market cap: liquidity arriving *before* attention.
3. **Long-Tail Movers** — biggest 24h gainers/losers in the Solana ecosystem, filtered to ≥ $100k volume so illiquid spikes can't fake a signal.
4. **Solana Onchain: Trending DEX Pools** — live Solana DEX pools (price, 24h change, volume, transactions, reserves).
5. **Today's Rotation Note** — an auto-written, copy-ready briefing generated from the live numbers, for X/newsletters. Insight is the product; the note is the shareable media layer.

If the live API is rate-limited, the app falls back to a clearly badged snapshot (`data/fallback.json`, captured from the public API at build time) instead of breaking.

## How CoinGecko API is used

Data is a core part of the product — every number on the page comes from CoinGecko:

| Section | Endpoint |
|---|---|
| Narrative categories | `GET /api/v3/coins/categories` |
| Solana ecosystem tokens, movers, radar | `GET /api/v3/coins/markets?category=solana-ecosystem&price_change_percentage=24h,7d` |
| Trending Solana DEX pools (onchain) | GeckoTerminal (CoinGecko onchain) `GET /api/v2/networks/solana/trending_pools` |

Runs on the **free public API with no key**. An optional Analyst/Pro key (higher limits, exclusive endpoints such as onchain megafilter) can be added via `src/config.js` — see `src/config.example.js` and `.env.example`. Keys are never committed (`.gitignore` covers `src/config.js` and `.env`).

**Attribution:** "Data by CoinGecko API" is shown next to every data section, per the CoinGecko attribution guide.

## How Solana is used

Solana is not decoration — it is the universe of the product:

- The token/mover/radar datasets are the **Solana ecosystem** category on CoinGecko.
- The pools section is **live Solana onchain DEX data** (network `solana` on CoinGecko's onchain API): real pools, real transactions, real reserves on Solana.
- The insight note is a Solana-market briefing, written for Solana readers/traders.

## Run it locally

No build step, no dependencies:

```bash
cd long-tail-analytics
python3 -m http.server 4173
# open http://localhost:4173
```

(Any static host works — GitHub Pages, Vercel, Netlify. Opening `index.html` via `file://` will block the fallback-data fetch in some browsers; use the local server.)

## Screenshots

Captured from the working app (snapshot-fallback mode, using real CoinGecko data captured in `data/fallback.json`):

![Overview — KPIs and narrative rotation board](docs/screenshots/screenshot-1-overview.png)

![Narrative rotation board](docs/screenshots/screenshot-2-rotation-board.png)

![Under the Radar and Long-Tail Movers](docs/screenshots/screenshot-3-radar-movers.png)

![Today's Rotation Note](docs/screenshots/screenshot-4-rotation-note.png)

## Submission checklist (from the listing)

- [x] Working build a judge can run from this README
- [ ] Live app / demo link
- [x] Public GitHub repo
- [ ] Demo video ≤ 3 minutes (YouTube / Loom / X, viewable by anyone with the link)
- [x] README with setup steps, `.env.example` (no real keys), "How CoinGecko API is used", "How Solana is used"
- [x] 2–4 screenshots or GIFs in this README
- [x] CoinGecko attribution wherever data is shown

Not financial advice.
