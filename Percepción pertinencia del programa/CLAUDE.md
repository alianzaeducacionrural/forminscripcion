# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with this repository.

## What this is

Student survey **"Encuesta de valoración del Programa Técnico Profesional"** (*La Universidad en el Campo* – *Comunidades de Cambio*, CEPE). Source content: `Encuesta de valoración del Programa Técnico Profesional CEPE.docx` (a real Word file: read it with `unzip -p *.docx word/document.xml | sed 's/<\/w:p>/\n/g; s/<[^>]*>//g'`). Item wording and the purpose/instruction paragraphs are official copy — do not paraphrase. All end-user UI text is Spanish (Colombia); respondents are young students, so keep copy and the mobile Likert layout simple.

This folder is a subfolder of the monorepo `alianzaeducacionrural/forminscripcion` (repo root one level up, `Formularios/`). Sibling instruments (`../Pretest - Postest Educación Media/`, `../Comité académico 25-09-2026/`, …) follow the same layout; mirror them rather than inventing tooling.

## Commands

Frontend (run from `frontend/`): `npm run dev` | `npm run build` | `npm run lint` (oxlint) | `npm run preview`. No test suite.

Backend (run from `backend/`): `clasp push -f` to upload `Code.js`; `clasp create-deployment` for a new Web App version. Bound to a Sheet in Drive folder `1YR2JruHCSf7kmgFI0sbnytCcCTUfuEfn`.

`VITE_API_URL` (Apps Script Web App URL) is read from gitignored `frontend/.env` locally (see `.env.example`) and from the GitHub secret `VITE_API_URL_PERCEPCION_PERTINENCIA` in CI.

## Architecture

- **Two Vite entries, no router**: `index.html` → `src/main.jsx` → `src/App.jsx` (the survey wizard) and `admin/index.html` → `src/main-admin.jsx` → `src/admin/Admin.jsx` (panel at `/admin/`: filters, charts, open answers, records table with detail modal, CSV). Admin is an unlisted link, no auth. `/uam/` (`uam/index.html` → `main-uam.jsx`) is the same `Admin` with `universidad="Universidad Autónoma de Manizales"`: title, no university filter, and `getRespuestas?universidad=` filters server-side so other universities' rows never reach that link.
- **Data flow**: `src/api.js` is the only network layer. POST uses `Content-Type: text/plain` to avoid a CORS preflight (Apps Script can't answer OPTIONS). Submit is idempotent via a client-generated `idEnvio` UUID (backend returns success without rewriting if it already exists), so retrying after a timeout is safe. The draft lives in localStorage.
- **Survey copy** is in `src/data/encuesta.js`; Likert items are keyed `p01..p26` in both frontend and backend. Scale: 1–5 plus `N/A`. Admin math (per-item/block averages, distributions, CSV) is in `src/admin/calculos.js`.
- **Backend** (`backend/Code.js`): `doGet` (`ping`, `getRespuestas`) / `doPost` (`submitEncuesta`). One row per survey in sheet `Respuestas`, created on first request by `ensureSetup()`. Column order is defined by `headers()`; `ensureSetup` migrates **additively** (appends missing headers at the end, e.g. `nombre`), so new columns must be added at the end of `headers()`, never inserted. The admin reads rows as objects keyed by those header names.
- **Catalogs are duplicated** — `frontend/src/data/catalogos.js` and the constants at the top of `backend/Code.js` (backend validates against them). Change both, then `clasp push -f`. Cascading selects: Universidad→Programa, Municipio→Institución (all Caldas; Manizales limited to 12 approved institutions). User-requested rules: no IES CINOC, no Católica "Microcredenciales", Universidad de Manizales only "(modalidad combinada)" programs. Source sheet: `1sDwOuJk0x1mO6lxJbzzWTd088SOg7fAWEuXSZEM1Eog` (tabs Instituciones, Programas).
- **Question 8 rule**: permanence factors are multi-select, **max 3** (`MAX_FACTORES`), with "Ninguna" and "Otra"; "Otra" options carry a free-text companion field.

## Deploy

Deployed by `.github/workflows/deploy.yml` at the **repo root** (not in this folder): slot 5, slug `percepcion-pertinencia-programa`. `base` in `frontend/vite.config.js` must equal that `SITE_SLUG_5`. Adding or changing build/deploy behaviour means editing the root workflow.

## Conventions / gotchas

- No `PRODUCT.md`/`DESIGN.md` exist here yet; before substantial UI work, settle them with the user via the `impeccable` skill, as the siblings did.
- Backend test-data cleanup helpers are destructive once real submissions exist; prefer agent-scoped variants (see the Comité académico backend).
