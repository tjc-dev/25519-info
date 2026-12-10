# Contributing to 25519.info

Thanks for helping document the ZAILGO (`25519.ai`) chapters! Pull requests for fixes, clearer explanations, diagrams, and newly solved chapters (04–08) are all welcome.

---

## Rules of the Road

1. **Teach the method, never leak secrets or personal credentials.**
   - Every player's parameters and answers on `25519.ai` are tied to their SSH key (`~/.ssh/id_ed25519`).
   - Never commit private keys, personal `player_id`s, session tokens, or player-specific hex receipts/certificates.
   - Placeholder/example values in code snippets are great; keep walkthroughs reproducible for any player.
2. **Never commit generated output.**
   - `public/` and `resources/` are gitignored and built automatically by Cloudflare Pages on deploy. Only commit Hugo source files (`content/`, `data/`, `layouts/`, `static/`, `hugo.toml`).
3. **Verify your build locally before opening a PR.**
   - CI runs `hugo --gc --minify --panicOnWarning` plus an internal link/image check on every pull request.

---

## Local Setup

Install **Hugo Extended** (`v0.154.5` or compatible):

```bash
# macOS
brew install hugo
```

Run the live preview server from the repo root:

```bash
hugo server -D
```

Visit `http://localhost:1313/` — changes to Markdown, `data/chapters.yaml`, CSS, or layouts hot-reload automatically.

---

## Editing an Existing Guide

- Getting-started guide: `content/guide/index.md`
- Chapters 01–03: `content/chapters/01/index.md`, `content/chapters/02/index.md`, `content/chapters/03/index.md`
- Math uses standard LaTeX delimiters (`$inline$` and `$$block$$`, rendered via KaTeX when `math: true` is set in front matter).
- Diagrams live beside each chapter inside `content/chapters/<NN>/images/` and are referenced as `![Caption](images/filename.jpg)`.

---

## Adding a New Chapter (04–08)

1. **Scaffold the page bundle:**
   ```bash
   hugo new chapters/04/index.md
   mkdir -p content/chapters/04/images
   ```
2. **Fill in the front matter** in `content/chapters/04/index.md`:
   ```yaml
   ---
   title: "Chapter 04 — Bob"
   chapter: 4
   door: "ssh -tt bob@25519.ai"
   acts: "Layer-0 · Strata I–IV · Topdoor"
   subtitle: "One-sentence summary of the chapter's cryptographic ideas."
   status: "solved"
   math: true
   weight: 4
   ---
   ```
   - `chapter: 4` automatically renders the 4-ring sigil, the `IV` Roman numeral badge, and Chapter 04's rose accent color.
   - Put diagrams in `content/chapters/04/images/` and embed them as `![Caption](images/01_roadmap.jpg)`.
3. **Flip the chapter to `solved` in `data/chapters.yaml`:**
   ```yaml
   - number: 4
     slug: "04"
     roman: "IV"
     badgeClass: "iv"
     title: "Bob"
     door: "ssh -tt bob@25519.ai"
     status: "solved"
     acts: "Layer-0 · Strata I–IV · Topdoor"
     topics:
       - "Topic one"
       - "Topic two"
   ```
   Hugo automatically updates the homepage epigraph, 8-segment progress bar, seals ledger, and prev/next chapter links.
4. **Also update the chapter table** in `content/guide/index.md` to link the newly opened chapter.

---

## Pre-PR Check

Run the exact same build check that GitHub Actions runs:

```bash
hugo --gc --minify --panicOnWarning
```

If it exits cleanly with zero warnings, you're good to open a PR!
