# Lumora-Inspired Portfolio Redesign — Fasya Tri Nugroho

A complete UI and UX redesign of Fasya Tri Nugroho's (`Dioscuri222`) Software Engineer portfolio adopting the editorial rhythm, spring-driven motion, adaptive viewport scaling, and overlay workflows of the Lumora architecture—tailored with a Sky Blue & Cloud White palette, Space Grotesk typography, full English copy, a minimalist centered-name 2D interactive hero, and a 2D certificate showcase with Lightbox preview.

## User Review & Critical Decisions

> [!IMPORTANT]
> The design directions below reflect your confirmed choices and replace the previous split-hero and 3D sculpture sections.

- **Visual Theme & Typography**: **Sky Blue & Cloud White** palette (`#f8fbff` cloud canvas, `#edf5fd` soft sky surfaces, `#07111e` deep sky-ink contrast panels, `#0284c7` / `#38bdf8` sky blue accents) paired exclusively with **Space Grotesk** across all display, body, and tabular numeric text.
- **Hero Section Composition**: Full-bleed **2D interactive cursor-glow and topographic contour shader** backing **only your large centered name (`Fasya Tri Nugroho`)** in the center viewport, framed by a single-row overlay header and a quiet bottom scroll bar.
- **Credentials & Zero-3D Scope**: All **3D elements are removed** (`3D credential sculpture` and `3D mesh` cards). All **5 uploaded badges and certificates** (AWS Generative AI Foundations badge & PDF certificate, Cisco IT Essentials badge & certificate, and Apex Legends Indonesia 1st Champion e-certificate) are preserved with creative English meaning statements, category tabs, and a full-resolution PDF/image Lightbox.
- **Language**: **Full English** copy across navigation, intro loader, hero, narrative sections, certificate descriptions, contact modal, and footer.

---

## 1. Overview & Core Concept

- **What It Does**: Presents Fasya Tri Nugroho's engineering profile, architectural projects, verified certifications, competitive achievements, and direct contact workflow inside a cohesive, scroll-choreographed single-page portfolio.
- **Target Audience / Persona**: Engineering recruiters, technical founders, collaborators, and clients evaluating backend, full-stack, cloud/AI, and team-leadership capabilities.
- **Key Value**: Pairs an immediate, distraction-free opening statement (only the interactive 2D atmosphere and Fasya's centered name) with high-contrast dark ink proof cards, interactive hover-fill capability rows, and instant in-page document verification via Lightbox.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Intro Curtain (`PageLoader`)**: Opens on a deep sky-ink screen (`#07111e`) counting `000` to `100` in tabular numerals over `1300ms` (`easeInOutCubic`), locking scroll, then lifting upward to reveal the hero and trigger entrance choreography.
  2. **Minimalist 2D Interactive Hero (`#home`)**: Moving the pointer across the screen shifts a smooth Sky Blue radial glow and illuminates animated 2D topographic contour lines beneath the large, centered **Fasya Tri Nugroho** display heading.
  3. **Navigation & Full-Screen Overlay (`Header` + `NavMenu`)**: A top overlay bar holds the brand mark, concise English nav links (`Home`, `About`, `Work`, `Certificates`, `Services`), live local clock chip, and a `Menu` button that reveals a full-screen staggered dark navigation drawer.
  4. **Editorial Narrative & Principle Band (`#about` + Band)**: Word-by-word scroll reveal introduces Fasya's Software Engineering focus with direct `GitHub`, `LinkedIn`, and `Email` links, followed by a four-pill statement band (`Systems / Built / → / Right`).
  5. **Selected Work (`#works`)**: Large deep sky-ink project cards with hover lift, rotating arrow badges, technology metadata (`TypeScript · Node.js · PostgreSQL`), and click-to-inspect architecture modals.
  6. **Certificates & Achievements (`#credentials`)**: Category tabs (`Technical (AWS & Cisco)`, `Esports`, `All (5)`) filter the 5 verified credentials, each pairing a thumbnail/document icon, creative meaning quote, and click-to-open **Document Lightbox** (inline PDF `<iframe>` or high-res PNG viewer, paired badge/certificate switcher, download action, and Credly verification link).
  7. **Services (`#services`) & Milestones (`#stats`)**: Full-width interactive hover-fill rows detail engineering capabilities, followed by a rounded deep sky-ink stats panel with scroll-driven count-up figures.
  8. **Contact Flow (`Footer` + `ContactModal`)**: Clicking `Contact` or `Let's Talk` opens a blur-backdrop modal with scope selection, copy-email/mailto action, and an instant confirmation state.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: High-contrast editorial minimalism combining airy Cloud White whitespace with crisp Deep Sky Ink (`#07111e`) monolith cards, rounded `2rem` architectural corners, and smooth spring physics.
  - *Color Palette Tokens* (60-30-10 discipline):
    - `--background: #ffffff` / `--canvas-cloud: #f8fbff` (60% airy cloud canvas)
    - `--surface: #edf5fd` & `--ink: #07111e` (30% structural sky-tinted surfaces & deep navy-ink showcase cards)
    - `--accent: #0284c7`, `--accent-bright: #38bdf8`, `--accent-deep: #0369a1` (10% interactive Sky Blue highlights)
    - `--line: rgba(2, 132, 199, 0.14)`, `--muted: #5c7693`
  - *Typography & Hierarchy*: **Space Grotesk** (`400`, `500`, `600`, `700`) across all UI text, scaled proportionally via an adaptive `rem` grid (`1920 / 1440 / 1024 / 360` breakpoints plus runtime scale-up above `1920px`), with `tabular-nums` for clocks, loaders, indices, and counters and `text-wrap: balance` on display headings.
  - *Anti-Slop Restraint*: Zero faded background watermark text behind content, zero static pill badge clutter on metadata (clean `·` typographic separators), and accessible `focus-visible` outlines plus `prefers-reduced-motion` support.

- **Interactive Feedback & Motion**:
  - **Lenis Smooth Scroll**: Synchronized scroll loop with explicit scroll locking whenever the loader, full-screen nav overlay, Lightbox, or contact modal is active.
  - **Spring Physics & Reveals**: Line-clip and word-stagger reveals on scroll (`IntersectionObserver` once, hero gated on loader `ready`), tactile desktop-only hover springs (`scale`, card lift, rotating arrow badges, full-row sky-tint fill), and scroll-progress-driven count-up metrics.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Preserve React/Vite App Architecture vs. Literal Single HTML File**
  - *Chosen Approach*: Implement the entire Lumora-inspired UI, adaptive `rem` grid, PageLoader, Lenis scroll, WebGL2 2D shader, and modals cleanly inside the existing React + Vite TypeScript application.
  - *Why*: Keeps TypeScript safety, bundled `@fontsource/space-grotesk` reliability (offline-safe in sandboxed previews), and modular WebGL cleanup intact while delivering the exact Lumora visual structure and behavior.
  - *Alternatives Considered*: Replacing the project with a standalone raw HTML file using external CDN imports, which would risk font/CDN loading failures and discard React state ergonomics for the 5-item Lightbox.

- **Decision 2: Centered Name Only Hero over 2D Interactive Shader**
  - *Chosen Approach*: Replace the dual-photo `LiquidReveal` canvas and split hero copy with the 2D WebGL2 cursor-glow and topographic contour canvas centered behind only `Fasya Tri Nugroho`.
  - *Why*: Directly fulfills your instruction (*"background interactive 2D dan nama saya saja yang besar berada di tengah"*) and your preference for the cursor-glow contour shader, establishing an unmistakable, uncluttered first impression.

- **Decision 3: Zero-3D Credential Grid with Lightbox Verification**
  - *Chosen Approach*: Remove Three.js 3D sculpture and wireframe mesh modules completely; integrate the 5 uploaded AWS, Cisco, and Apex Legends credentials into a Lumora-styled 2-column card grid paired with the existing PDF/PNG Lightbox.
  - *Why*: Eliminates heavy WebGL/Three.js overhead and honors your decision to exclude 3D elements while keeping every credential interactive, verifiable, and meaningful.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```text
┌──────────────────────────────────────────────────────────────────────┐
│                       Portfolio Application Shell                    │
│  [Adaptive rem Grid + Space Grotesk + Lenis Scroll Lock Controller]  │
└───────────────┬──────────────────────────────────────┬───────────────┘
                │                                      │
                ▼                                      ▼
┌───────────────────────────────┐      ┌───────────────────────────────┐
│      Full-Screen Overlays     │      │      Main Scroll Sections     │
│ • PageLoader (000→100 Curtain)│      │ • #home  (2D Shader + Name)   │
│ • NavMenu (Staggered Overlay) │      │ • #about (Word-Reveal Bio)    │
│ • Project Detail Modal        │      │ • Principle Pill Band (4x)    │
│ • Certificate Lightbox (PDF)  │      │ • #works (Ink Project Cards)  │
│ • ContactModal (Form/Mailto)  │      │ • #credentials (5 Items + Tab)│
└───────────────────────────────┘      │ • #services (Hover-Fill Rows) │
                                       │ • #stats (Scroll Count-Up)    │
                                       │ • Footer (CTA + Links)        │
                                       └───────────────────────────────┘
```

- **Data Model & State**:
  - `loaderDone` (`boolean`) & `scrollLocked` (`boolean`): Gates hero entrance animations and pauses Lenis + document overflow during loader and active overlays.
  - `navOpen` (`boolean`), `contactOpen` (`boolean`): Controls full-screen dark navigation overlay and contact modal (with form state, scope selector, and instant confirmation view).
  - `credCategory` (`'tech' | 'esports' | 'all'`), `activeCredModal` (`CredentialItem | null`): Filters the 5 real assets (`/assets/aistudio/...`) and drives the interactive Lightbox including paired-document toggling (`AWS Badge ↔ AWS PDF`, `Cisco Badge ↔ Cisco Cert`).
  - `activeProject` (`ProjectItem | null`): Drives the Selected Work detail modal.
  - `liveTime` / `liveDate`: 1-second interval clock formatted cleanly for the header and overlay footer.

- **Interactive Component & State Mapping**:
  - **2D Interactive Hero Canvas**: Listens to pointer coordinates with smoothed interpolation (`mouseX/Y`) to shift the Sky Blue spotlight and subtle contour mist on `requestAnimationFrame`, disabling animation cleanly when `prefers-reduced-motion` is enabled.
  - **Scroll-Driven Stats Count-Up**: Tracks viewport intersection and scroll progress between element entry and viewport center to interpolate displayed integers (`tabular-nums`) smoothly without layout shifts.
  - **Modal Accessibility**: Clicking backdrops or pressing `Escape` closes any open overlay and restores Lenis scroll state immediately.
