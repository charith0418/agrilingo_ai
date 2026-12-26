# Govi Saviya AI — Agricultural Officer Portal (stage 1)

This is a separate React + Vite + TypeScript project. Place the **officer-web** folder beside backend/ and frontend/ inside agrilingo_team. Do not replace anything in the mobile app.

## Start on Windows PowerShell

Use a supported Node.js LTS version (Node 22 or 24 recommended). From your repository:

```powershell
cd D:\Project2\agrilingo_team\officer-web
npm.cmd install
npm.cmd run check
npm.cmd run dev
```

Open http://localhost:5174 in your browser. Click Fill demo credentials, then Sign in. Sample login: officer@example.invalid / Officer123. No real credentials or registration data should be entered.

Run `npm.cmd run build` to type-check and create the build. The production build intentionally disallows the development-only login. Secure authentication must be connected before a deployed build can sign in. For the dependency-free fixture test, run `npm.cmd run test:demo` on Node 22+ supporting strip-types.

## Included
- Desktop and responsive mobile login, overview, sidebar and light/dark theme.
- Fictional application records, computed dashboard totals, registration breakdown, action queue, searchable and filterable record views.
- Separate read-only farmer registrations, field verification, inspection, subsidy, distribution and reports views; case detail panel.
- Settings and confirmed sign-out. No external images or APIs required at runtime.

## Not connected
The next phase is actual farmer registration review, inspection scheduling and approval workflows. This starter deliberately does not approve official registrations, subsidies, or distributions. All fixtures are synthetic. Authentication, permissions, GPS data, persistent records and eligibility checks need FastAPI and database integration. This preview is English-first; Sinhala and Tamil can be added after deciding officer UI translation requirements.

Images are existing Govi Saviya project artwork (AI-generated illustrative field inspection and crop photography), not photos of actual applicants.
