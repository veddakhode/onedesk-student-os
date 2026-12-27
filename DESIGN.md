# OneDesk OS — Design System & Product Alignment (`DESIGN.md`)

## 1. Surface Mode & Product Intent
- **Primary Mode:** Student Daily OS (`Today`, `Learn`, `Campus`, `Rooms & Reels`, `Career Proof`)
- **Secondary Mode:** Founder & Architecture Blueprint (discrete header switch opening `Whole Picture`, `22 Competitors`, `System Map`, `Money Plan`, `Live Backend`)
- **User:** Students moving across 4 real stages (`Entrance Prep` → `College & Hostel` → `In College` → `Job Hunt`), plus founders/investors inspecting the full modular platform.
- **Visual Feel:** Calm, readable academic & engineering workbench — crisp hairlines, disciplined accent hierarchy, liquid glass chrome only on sticky navigation, floating dock, and modals, and zero template card noise.

## 2. Multiple Appearances (`data-appearance` × `data-theme`)

Every appearance supports both **Dark** and **Light** mode with consistent hue relationships and WCAG AA+ contrast:

### A. Studio Carbon & Cobalt (`carbon` — Default)
- **Dark:** Canvas `#0d1017` · Sunken `#131722` · Surface `#191f2c` · Primary Ink `#f3f4f6` · Accent Cobalt `#2f6fed` · Secondary Steel-Blue `#60a5fa` · Win Mint `#1fa971`
- **Light:** Studio Paper `#f6f7f9` · Sunken `#eceff4` · Surface `#ffffff` · Primary Ink `#111827` · Accent Cobalt `#2563eb` · Secondary `#0284c7` · Win `#059669`

### B. Obsidian & Warm Paper (`obsidian` — Long-Reading Eye Comfort)
- **Dark:** Charcoal Obsidian `#0c0d10` · Sunken `#14161d` · Surface `#1b1e28` · Accent Scholar Indigo `#6366f1` · Secondary `#818cf8` · Win Emerald `#10b981`
- **Light:** Ivory Paper `#faf9f5` · Sunken `#f1efe8` · Surface `#ffffff` · Ink `#18181b` · Accent Indigo `#4f46e5` · Secondary `#6366f1` · Win `#059669`

### C. Refined Sapphire (`sapphire` — Clean Ocean Frost)
- **Dark:** Deep Navy `#080c17` · Sunken `#0f1526` · Surface `#121c33` · Accent Sapphire `#3b82f6` · Highlight Sky `#0ea5e9` · Win `#10b981`
- **Light:** Crisp Sky `#f2f5fb` · Sunken `#e7edf8` · Surface `#ffffff` · Ink `#0f172a` · Accent Sapphire `#2563eb` · Sky `#0284c7`

### D. Playful UI (`playful` — Vibrant Expressive Palette)
- **Core Brand Variables:** `--playful-blue: #0096FF` · `--playful-pink: #FF69B4` · `--playful-lime: #CCFF00` · `--playful-burgundy: #800020` · `--playful-orange: #FF5733`
- **Dark:** Plum Burgundy Canvas `#120914` · Sunken `#190c1f` · Surface `#221128` · Ink `#fff8fc` · Action `#0096FF` · Highlight `#FF69B4` · Win `#CCFF00` · Warn `#FF5733`
- **Light:** Blossom Paper `#fff7fb` · Sunken `#fcecf4` · Surface `#ffffff` · Ink `#2b0714` · Highlight `#800020` · Lime Win Chip (`rgba(204, 255, 0, 0.36)` with `#4b6b00` ink) · Orange Warn (`#c83717`)

Semantic tokens shared across all themes: `--tone-win`, `--tone-warn`, `--tone-risk` appear **only** on real status, deadlines, mastery, and verified proof badges—never decorative chrome.

## 3. Typography & Hierarchy
- **UI Sans:** `Plus Jakarta Sans`, system sans fallback (zero novelty pixel fonts).
- **Numeric / Code:** `JetBrains Mono` with `font-variant-numeric: tabular-nums`.
- **Scale (`~1.18` ratio):** `12px` caption/meta · `13px` controls · `14px` prose/inputs · `16px` card title · `22px` view title · `28px` hero/KPI headline.
- **Rules:** Sentence-case labels, max `70ch` prose measure, single-line button labels (`white-space: nowrap`, opting multi-line card containers in via `.card-btn`), `.hanging-quote` marks outside left text edge, and `.text-highlight` extending softly past key callouts.

## 4. Layout & Closed-Loop Product Rules
- **Single Primary Navigation Layer:** Sticky top bar (`5` Student Modes + right-side `Blueprint` switch, `Ctrl K` search, `Appearance` switcher); floating bottom dock rendered **only** on mobile (`< 768px`).
- **280px Rail Workspaces:** Multi-item learning/diagnostic modules (`Study`, `Writing Desk`, `Oral Check`, `Exam Coach`, `Live Backend`) pair a `280px` bounded scrollable queue beside a fluid `minmax(0, 1fr)` workbench.
- **One Clear Next Action on Today:** Home stage surfaces a single recommended **Do Next** step from real database urgency (mistake queue, upcoming class deadline, or sprint unlock), keeping secondary stats compact underneath.
- **Connected Cross-Module Loop:**
  1. Wrong DPP answer in **Doubts** → auto-saves a due **Flashcard** (`study_cards`) and surfaces in **Today**.
  2. Pinning a **College + Hostel** in **Campus** → calculates net monthly shortfall against scholarships in **Wallet**.
  3. **Writing Desk**, **Oral Check**, and **Career Scenarios** → roll into one unified **Verified Student Proof** view under **Career**.
- **Accessibility & Motion:** High-contrast `:focus-visible` (`2px solid var(--accent-action)`), `overflow-x: clip`, GPU-composited transitions (`>= 24 FPS`), and `0s` duration override in `prefers-reduced-motion: reduce`.
