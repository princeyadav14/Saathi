# Saathi

Campus ride-sharing prototype for IIT Kanpur. Find students going your way and share the cab.

**Live app: https://saathi-one-silk.vercel.app** (no login needed)

**For reviewers:** Use "Try demo as…" to switch between students and see both sides of a request.

- Product brief: [CLAUDE.md](CLAUDE.md)
- Every prompt used to build it: [PROMPT_LOG.md](PROMPT_LOG.md)
- Evals (rules → tests, scripted scenarios, known limitations): [EVALS.md](EVALS.md)

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 202 tests, about 10 seconds
npm run build    # production build into dist/
npm run preview  # serve the production build at http://localhost:4173
```

Stack: Vite, React, TypeScript, Tailwind CSS v4, react-router-dom, lucide-react, date-fns, Vitest.
Needs Node 22 (Vite 8 requires 20.19+ or 22.12+).

## Try it

Open the app and pick "Try demo as…" on the first screen. The demo data is stored in your browser only,
so a fresh browser starts with the seeded students, trips, rides and requests. "Reset demo data" in
Settings brings the seed back.

## Deploy (Vercel)

`vercel.json` sets the Vite build and rewrites every path to `index.html` so deep links such as `/trips` work.
`.vercelignore` keeps the personal `reference/` PDFs out of the upload. No environment variables are needed.

```bash
npm install -g vercel
vercel login
vercel --prod
```
