# Genome Forge — Protein Foundry

**Protein Foundry** is the first playable module of Genome Forge: a premium, interactive molecular
laboratory that follows biological information from a DNA base pair to a real, experimentally
studied protein. It is built as a complete vertical slice — six sequential missions, real 3D
molecular views, a pure biological engine, guest play, optional accounts, tests, and deployment
notes.

> **Module 01 is complete. Modules 02+ are not implemented.** The module map shows a locked
> preview of Module 02 (“Molecular Machines”) as the next milestone only.

---

## What you can do

| Mission | Title               | Interaction                                                            | Science                                                        |
| ------- | ------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------- |
| 01      | The Four Letters    | Build the complementary DNA strand base by base                        | Nucleotides, antiparallel strands, A–T / C–G pairing           |
| 02      | The Messenger       | Transcribe `3′-TAC CCG AAA ATT-5′` into mRNA                           | Template vs coding strand, RNA base pairing                    |
| 03      | The Code            | Find the reading frame, decode codons, find a synonym                  | 64-codon standard genetic code, degeneracy, stop signals       |
| 04      | The Translator      | Operate a ribosome: dock tRNA, form a bond, translocate, release       | Codon–anticodon pairing, elongation, release factor            |
| 05      | The Protein         | Order the four structure levels and connect structure to function      | Primary → quaternary structure, folding context                |
| 06      | The First Component | Inspect PDB 1UCU, assemble the flagellum, separate filament from motor | Flagellin (FliC), real sequence and structure, machine context |

Supporting systems:

- Sequential mission unlocking and resumable progress.
- XP, ranks, achievements, and a 14-entry Molecular Encyclopedia.
- Guest play with device-local progress; optional account sync and merge on sign-in/sign-up.
- Server-authoritative progress canonicalisation (XP cannot be farmed or forged by the client).
- Responsive dark laboratory UI, keyboard-usable controls, and a 2D SVG fallback when WebGL is
  unavailable.
- Real Three.js scenes loaded on demand; no React Three Fiber and no global state library.

---

## Stack

- **SvelteKit 2** + **Svelte 5** (runes) + **TypeScript**
- **Tailwind CSS 4**, custom shadcn-svelte-style primitives (`bits-ui`, `tailwind-variants`)
- **Three.js 0.182** directly, with a scene registry and dynamic imports
- **MongoDB Atlas** via the official `mongodb` driver
- **Better Auth 1.7** with the MongoDB adapter (email/password, optional Google OAuth)
- **Zod 4** contracts shared by client and server
- **Vitest** for the pure engine; **Playwright** for end-to-end browser flows
- **Vite 8**, pnpm

The project versions are pinned in `pnpm-lock.yaml`. Important direct versions at the time of
writing: Svelte 5.57, SvelteKit 2.70, Three.js 0.182, Better Auth 1.7.5, MongoDB driver 7.6,
Zod 4.6, Vitest 4.1, Playwright 1.65.

---

## Quick start

```bash
pnpm install
cp .env.example .env      # then fill in the values
pnpm db:indexes           # optional; requires a reachable MongoDB
pnpm dev
```

Open `http://localhost:5173`. No account is required: the landing page and all six missions work in
guest mode with progress stored in `localStorage`.

### Environment variables

| Variable               | Required     | Purpose                                                                          |
| ---------------------- | ------------ | -------------------------------------------------------------------------------- |
| `MONGODB_URI`          | For accounts | MongoDB Atlas connection string. Guest play does not require it.                 |
| `MONGODB_DB_NAME`      | No           | Database name; defaults to `genome_forge`.                                       |
| `BETTER_AUTH_SECRET`   | For accounts | Long random secret used to sign sessions. Use a different value per environment. |
| `BETTER_AUTH_URL`      | For accounts | Public origin, e.g. `http://localhost:5173` or the deployed origin.              |
| `GOOGLE_CLIENT_ID`     | No           | Enables Google sign-in only when both Google values are present.                 |
| `GOOGLE_CLIENT_SECRET` | No           | Same as above.                                                                   |

`MONGODB_URI`, `BETTER_AUTH_SECRET`, and OAuth secrets are private server values. The repository’s
`.env` is git-ignored; `.env.example` contains placeholders only.

MongoDB collections created by the app:

- `gameProgress` — one canonical progress document per user.
- `lessonAttempts` — append-only attempt/duration records.
- `achievements` — one unlock record per user and achievement.
- Better Auth’s own `user`, `session`, `account`, and `verification` collections.

`pnpm db:indexes` creates the progress indexes idempotently. The app also attempts index creation
lazily at runtime; failures are logged and never block guest play.

### Build and deploy

The default adapter is **`@sveltejs/adapter-node`**, so a production build runs anywhere Node runs
and avoids Windows symlink restrictions during local builds:

```bash
pnpm build
node build
```

The Node server listens on `PORT` (default `3000`) and expects the production environment variables
to be present. Set `ORIGIN` if the app is served behind a proxy.

To deploy on Vercel instead:

```bash
ADAPTER=vercel pnpm build
```

`vite.config.ts` selects the Vercel adapter when `ADAPTER=vercel`; this keeps Vercel deployment
available without making local builds depend on symlink privileges.

---

## Architecture

The codebase enforces three layers. The pure engine never imports Svelte, the DOM, Three.js, or the
server.

```
src/
├── lib/
│   ├── game-engine/              # Pure TypeScript biology and game rules
│   │   ├── genetics/             # DNA, RNA, codons, sequence validation
│   │   ├── amino-acids/          # 20 amino acids, peptide and protein concepts
│   │   ├── translation/          # Genetic code (all 64 codons), tRNA, translation
│   │   ├── missions/             # Six lesson definitions, tasks, flagellin reference data
│   │   ├── progression/          # Versioned progress, scoring, unlocks, achievements, encyclopedia
│   │   └── events/               # Typed, framework-free event bus
│   ├── three/                    # Rendering layer
│   │   ├── core/                 # LabScene lifecycle, animator, materials, geometry helpers
│   │   └── scenes/               # Six scenes + lazy registry
│   ├── components/
│   │   ├── lesson/               # Six mission workbenches + shared LabScaffold
│   │   ├── molecular-scene/      # WebGL stage, detection, 2D fallback
│   │   ├── layout/               # Site and app navigation
│   │   ├── game/                 # Progress ring, achievements
│   │   └── ui/                   # Button, badge, input, card, progress, modal primitives
│   ├── stores/progress.svelte.ts # Svelte 5 client store (guest/auth hydration, sync, merge)
│   ├── shared/schemas/           # Zod contracts shared by client and server
│   └── server/                   # Lazy Mongo client, Better Auth, repositories, service
├── routes/
│   ├── +page.svelte              # Marketing landing page
│   ├── app/                      # Module dashboard
│   ├── laboratory/[lesson]/      # Mission loader, guard, completion dialog
│   ├── encyclopedia/             # Unlockable reference
│   ├── account/                  # Account and progress controls
│   ├── auth/                     # Sign-in and sign-up
│   └── api/progress/             # Authenticated progress PUT/GET and guest merge
├── static/
│   ├── favicon.svg
│   └── assets/flagellin-1ucu-ca.json   # Real PDB 1UCU Cα coordinates
└── tests/
    ├── unit/                     # 65 Vitest tests
    └── e2e/                      # Playwright browser flows
```

### Rendering and interaction

- `MolecularStage.svelte` detects WebGL, dynamically imports the requested scene, mounts it,
  pauses it when off-screen, and disposes it on unmount.
- A 2D SVG schematic is shown automatically when WebGL is unavailable or scene initialisation
  fails. The top molecular viewer itself is dedicated to the interactive 3D model; the Base Pairing
  Bench below provides the flat 2D ladder representation.
- The six scenes share `LabScene`, an `Animator`, and reusable materials/geometry. There is no
  React Three Fiber and no external 3D asset pipeline.
- All molecular geometry except the Lesson 06 Cα backbone is a procedural teaching model.

### Progress and trust boundary

The client submits scores and stats, but the server recomputes the canonical values:

1. The payload is validated with Zod (`gameProgressSchema`).
2. Only the best score per lesson is kept.
3. XP is recomputed from the lesson base value and the score; replaying cannot farm XP.
4. Completed lessons are derived from the kept results.
5. Encyclopedia unlocks are derived from completed lessons.
6. Achievements are evaluated from predicates, not trusted from the request.

Guest progress lives under `genome-forge:progress:v1` and is schema-versioned. When a guest signs
in or creates an account, the layout detects the identity change and posts the local snapshot to
`/api/progress/merge`. The merge is a union that prefers the stronger result per lesson, then runs
the same server canonicalisation. If a sync fails, the client keeps a user-scoped backup
(`genome-forge:progress-backup:<userId>`) and shows a non-blocking warning.

---

## Scientific accuracy

The biological engine is deterministic and unit-tested. All 64 codons are present in the standard
genetic code table: **61 sense codons and 3 stop codons** (`UAA`, `UAG`, `UGA`). A codon is treated
as an instruction rather than an amino acid. Amino acid one-letter and three-letter codes are fixed
data, and the genetic code is not inferred at runtime.

The required Module 01 example is used exactly:

```
DNA template   3′-TAC CCG AAA ATT-5′
mRNA           5′-AUG GGC UUU UAA-3′
Translation    Met → Gly → Phe → STOP
```

Lesson 04 requires the player to select the correct aminoacyl-tRNA, dock it in the A site, form the
peptide bond, translocate, repeat for each sense codon, and finally use a release factor at `UAA`.

### Verified flagellin reference

- **Sequence:** UniProt **P06179** (`FLIC_SALTY`), _Salmonella enterica_ subsp. _enterica_ serovar
  Typhimurium str. LT2, reviewed entry, **495 aa precursor**, **51,612 Da**.
- **Structure:** RCSB PDB **1UCU**, an X-ray model of an R-type straight flagellar filament,
  **4.0 Å**, **494 modelled residues** (mature flagellin without the initiator methionine).
- The 3D asset in `static/assets/flagellin-1ucu-ca.json` is generated from that PDB entry by
  `scripts/build-flagellin-asset.mjs`. It is Cα-only.
- 1UCU is a straight-filament mutant containing an **A449V** substitution. It is a representative
  experimental model, not a high-resolution native filament, and the UI labels it as such.
- **Flagellin is the filament subunit and propeller, not the rotary motor.** Torque is generated by
  a separate motor complex; this distinction is explicitly assessed in Lesson 06.

### Educational simplifications (labelled in the UI)

- Lesson 01 uses an eight-base teaching fragment; it is not a gene.
- Lesson 02’s 12-nucleotide fragment is illustrative and is not the real `fliC` gene.
- Met–Gly–Phe is a three-amino-acid teaching peptide, not a folded functional protein.
- Lesson 04 uses AUG initiation, shows methionine instead of N-formylmethionine, ignores the
  Shine–Dalgarno sequence, uses strict Watson–Crick pairing with no wobble, and places the first
  tRNA in the A site. Real bacterial initiation differs in all of these details.
- Lesson 05’s folding views are conceptual animations, not molecular dynamics or experimental
  structures.
- Lesson 06’s assembly schematic is a teaching model; only the FliC backbone is experimental data.

Primary scientific references are linked inside the lessons and include OpenStax Biology 2e,
NCBI’s genetic code table, UniProt, and RCSB PDB.

---

## Tests and verification

Everything below was actually run in this repository on **1 December 2026**, on Windows, against
the code in this working tree.

| Command         | Result                                                               |
| --------------- | -------------------------------------------------------------------- |
| `pnpm test`     | **9 test files passed, 65 tests passed**                             |
| `pnpm check`    | **0 errors, 0 warnings** (`svelte-check`)                            |
| `pnpm lint`     | **Passed** (Prettier + ESLint)                                       |
| `pnpm build`    | **Passed** with `adapter-node`; Vite reports one chunk over 500 kB   |
| `pnpm test:e2e` | **5 Playwright tests passed** in Chromium (headless)                 |
| `node build`    | **HTTP 200** for `/`, `/laboratory/1`, `/sitemap.xml`, `/robots.txt` |

The Playwright suite covers:

1. Guest entry from the landing page and the sequential lock on Lesson 02.
2. Completing Lesson 01, verifying the versioned `localStorage` payload, following the next-mission
   link, and reloading without losing access.
3. Automatic 2D fallback when WebGL is unavailable.
4. A complete six-mission guest run to 100%, including 670 XP, all 14 encyclopedia entries, and the
   Module 02 locked preview.
5. The custom 404/error page.

The full-run test found and drove a real fix: SvelteKit reuses the `laboratory/[lesson]` page
component between missions, so the previous completion dialog had to be cleared when the lesson ID
changes. That regression is now covered.

Unit coverage includes DNA complementarity and validation, transcription, codon splitting, the
complete genetic code, tRNA pairing, translation and stop handling, the flagellin reference data,
progress/scoring/unlocks, the Zod progress contract, validators, and the event bus.

### Not yet automated

- Account creation, sign-in, database writes, and guest-to-account merging were **not** exercised in
  Playwright, because that would create real users in the configured MongoDB Atlas database. The
  server routes and client flow are implemented and type-checked, but an authenticated E2E run with
  a disposable test database remains a recommended next step.
- No screen-reader or full accessibility audit was run. The 3D canvas is decorative and the lesson
  logic is operable from the DOM controls, but keyboard-only traversal of every scene interaction
  has not been formally audited.
- No load, penetration, or cross-browser testing beyond Chromium was run.

---

## Assets and licensing

| Asset                                                       | Origin                                        | License / status                                                                              |
| ----------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `static/favicon.svg`                                        | Original project artwork                      | Created for this project; no third-party license needed                                       |
| `static/assets/flagellin-1ucu-ca.json`                      | Derived Cα coordinates from RCSB PDB **1UCU** | PDB archive data are released under **CC0 1.0**; attribution is retained in the UI and README |
| FliC sequence data                                          | UniProt **P06179**                            | UniProt data are available under **CC BY 4.0**; attribution retained                          |
| Molecular geometry and 2D schematics                        | Procedural code in this repository            | Original project code                                                                         |
| Fonts: Inter, JetBrains Mono                                | Google Fonts                                  | **SIL Open Font License 1.1**                                                                 |
| Icons: Lucide                                               | `@lucide/svelte`                              | **ISC**                                                                                       |
| Three.js                                                    | npm package                                   | **MIT**                                                                                       |
| Better Auth, bits-ui, Zod, MongoDB driver, Svelte/SvelteKit | npm packages                                  | Their respective open-source licenses (MIT / Apache-2.0)                                      |
| Audio, stock photography, video                             | —                                             | None used                                                                                     |

**Unlicensed assets: none identified.** Every visual is either procedural, original, or derived from
a source with an explicit open license. There are no unlicensed images, fonts, sounds, or 3D models
in the repository.

The project source itself does not currently include a top-level license file. Add one before public
redistribution if you intend to license the code separately from the third-party dependencies.

---

## Known limitations

- Only Module 01 is implemented. Module 02 is a locked preview, not a stub feature.
- The scientific views are teaching models, not simulations. Only PDB 1UCU is experimental
  structural data.
- Lesson 04 intentionally teaches a simplified initiation and elongation model; see the
  simplifications above.
- 1UCU is 4.0 Å and contains the A449V mutation. It is not a native high-resolution filament.
- Better Auth email/password is enabled without an email-verification or password-reset delivery
  pipeline. Google sign-in is optional and only activates when both Google variables are set.
- The production client build includes a large vendor chunk (Three.js and auth-related code). It is
  lazily used where possible; further manual chunking is a performance follow-up, not a functional
  blocker.
- Authenticated persistence and merge were not E2E-tested against a disposable database.
- No future modules, payment, social, or multiplayer systems were added.

---

## Next milestone

**Module 02 — Molecular Machines** will move outward from one component to the machine: the rotary
motor, stator, switch complex, export apparatus, and the coordination that turns proton motive force
into torque. Its preview is visible after Module 01 completion and is intentionally locked.

---

## Useful commands

```bash
pnpm dev              # development server
pnpm build            # production build (Node adapter by default)
node build            # run the built Node server
pnpm preview          # Vite preview of the build
pnpm check            # svelte-check + TypeScript
pnpm test             # Vitest unit suite
pnpm test:e2e         # Playwright (installs no browsers automatically)
pnpm exec playwright install chromium
pnpm lint             # Prettier check + ESLint
pnpm format           # Prettier write
pnpm db:indexes       # create MongoDB indexes
```
