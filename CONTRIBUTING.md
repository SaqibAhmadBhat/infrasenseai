# Contributing to InfraSense AI

Thank you for helping improve InfraSense AI. We welcome bug fixes, documentation clarifications, wheel-path geometry tests, and edge hardware improvements.

## Development Workflow

1. Create a feature branch from `main` (`feat/...`, `fix/...`, or `docs/...`).
2. Keep changes focused and preserve provenance separation (`Public benchmark`, `Simulation`, and `Pending` must never be blended).
3. Never commit API keys, ThingSpeak read/write tokens, passwords, private GPS logs, or external research reports.

## Local Verification Commands

Run the full validation suite before opening a pull request:

```bash
# Research data + generated Markdown tables sync
node scripts/validate-research.mjs
node scripts/validate-research.mjs --check

# Internal link and hygiene checks
node scripts/check-links.mjs

# Python AI detector and wheel-path geometry tests
python3 -m unittest discover -s tests -v

# TypeScript workbench, GPS alignment, and GeoJSON/KML/KMZ/PDF tests
node --import ./tests/node-loader.mjs --experimental-strip-types --test tests/workbench.test.mjs

# Vite dashboard bundle check and rebuild into public/app/
npm --prefix frontend run lint
npm --prefix frontend run build

# Next.js lint and production build
npm run lint
npm run build
```

## Updating Research Figures

All summary numbers shown on `/research`, `/demo`, `docs/RESULTS.md`, and `README.md` originate from [`data/research-evidence.json`](./data/research-evidence.json). Edit the versioned JSON source and regenerate downstream documentation with:

```bash
node scripts/validate-research.mjs
```

Pull requests that fail `node scripts/validate-research.mjs --check` will fail CI.
