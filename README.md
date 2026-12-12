# TestCraft — CTFL Learning Workspace

Independent, non-accredited study companion for CTFL syllabus v4.0.1. Not an official ISTQB product or official examination material.

## Run
Node 22.23.4 or newer required by Astro 7.5.1 (CI uses Node 22). `npm ci`, `npm test`, `npm run dev`, `npm run build`, `npm run preview`. Browser acceptance: `npx playwright install --with-deps chromium firefox webkit`, then `npm run test:e2e`.

## Inventory
Four-week roadmap, 19 lessons, 14 milestones, 244 unique practice questions (180 original + 64 objective items), six chapter sets, six objective sets, 100-question extended final and 40-question independent mock. Original HTML and answer data are preserved; edition-2 overlays provide corrected learner delivery. Full independent academic and glossary validation remains outstanding. No claim of official certification.

## Architecture
Static Astro pages, local versioned learner progress, portable .testcraft backups, optional passphrase protection, downloadable completion certificates. Optional consented registration uses a Vercel Function and a private Blob JSON registry; separate preview and production records. No learner accounts. See [certificate registry](docs/CERTIFICATE-REGISTRY.md), [portable progress](docs/PORTABLE-PROGRESS.md) and [certificate policy](docs/CERTIFICATE.md). Configure a separate production owner secret in Vercel; never commit credentials.

## License
Proprietary; all rights reserved. See LICENSE. Third-party materials and ISTQB names/marks remain with their rights holders; no endorsement or accreditation is implied.
