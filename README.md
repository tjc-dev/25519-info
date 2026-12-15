# 25519.info — ZAILGO Field Notes

Source repository for **[25519.info](https://25519.info/)** — unofficial illustrated field guides for the [`25519.ai`](https://25519.ai/) cryptography challenge, built with Hugo (zero external themes).

## What's Inside

- **Eight Seals Index** (`/`) — tracks all 8 chapters with `25519.ai`-matched Roman numeral SVG badges (`I`–`VIII`) and an interactive 5-ring orbital sigil.
- **Getting Started Field Guide** (`/guide/`) — SSH Ed25519 setup, `player_id` derivation, Python toolkit, `STEP <payload> <mac>` ratchet, and survival rules.
- **Chapters 01–05 Illustrated Guides** (`/chapters/01/`, `/chapters/02/`, `/chapters/03/`, `/chapters/04/`, `/chapters/05/`) — plain-English walkthroughs, KaTeX math, syntax-highlighted Python snippets, chapter-numbered orbital sigils, and click-to-zoom diagrams.

---

## Local Development

Requires **Hugo Extended** (`v0.154.5` recommended):

```bash
hugo server -D
```

Open `http://localhost:1313/` to preview live changes.

To verify a strict production build locally:

```bash
hugo --gc --minify --panicOnWarning
```

---

## Contributing

Contributions are welcome — typos, clearer explanations, diagrams, or full guides for Chapters 06–08! See **[CONTRIBUTING.md](CONTRIBUTING.md)** for the full workflow and guidelines.

---

## Deployment (Cloudflare Pages)

This repo only tracks Hugo source files (`public/` is gitignored). Connect the repository directly to **Cloudflare Pages** with:

- **Framework preset:** `Hugo`
- **Build command:** `hugo --gc --minify`
- **Build output directory:** `public`
- **Environment variable:** `HUGO_VERSION = 0.154.5`

Every PR runs [`.github/workflows/check.yml`](.github/workflows/check.yml) (`hugo --gc --minify --panicOnWarning` + broken-link audit) automatically.
