# Loan EMI Calculator

A React-based EMI (loan installment) calculator, inspired by emicalculator.net, with:

- Loan amount / interest rate / tenure sliders (years or months)
- Live EMI, total interest, and total payment summary with a principal-vs-interest chart
- Full month-by-month amortization schedule
- A **Report settings** panel to set a custom first due date, loan reference, borrower name, and custom instructions text
- A live **document preview** ("passbook" style) that updates as you edit those fields
- **Download PDF** — opens the browser's print dialog scoped to just the report; choose "Save as PDF" as the destination
- **Download Excel** — generates a real `.xlsx` file (Summary + Amortization Schedule sheets) using SheetJS

## Run it locally

```bash
npm install
npm run dev
```

Then open the printed local URL (usually `http://localhost:5173`).

## Build for production

```bash
npm run build
```

This outputs a static site in `dist/` that you can host anywhere (Vercel, Netlify, Cloudflare Pages, S3 + CloudFront, your own server, etc.) — it's a plain static bundle with no backend required.

### Deploying to Vercel (fastest path)

```bash
npm install -g vercel
vercel
```

Follow the prompts — Vercel auto-detects Vite projects.

### Deploying to Netlify

1. Push this folder to a GitHub repo.
2. In Netlify, "Add new site" → "Import an existing project" → pick the repo.
3. Build command: `npm run build`, publish directory: `dist`.

## Notes on the PDF export

This project uses the browser's native print-to-PDF (`window.print()`) rather than a PDF-generation library, scoped via print CSS so only the report prints, not the input form. This keeps the bundle small and avoids font/layout fidelity issues that PDF libraries like jsPDF often have with complex layouts. If you'd rather generate the PDF programmatically (e.g., to email it automatically, or skip the print dialog), swap in a library like `@react-pdf/renderer` or call a server-side PDF service — happy to wire that up if you want it.

## Notes on styling

Tailwind is loaded via CDN script in `index.html` for simplicity. For a production app, replace this with a proper Tailwind build:

```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

Fonts (IBM Plex Serif/Sans/Mono) are loaded via Google Fonts `@import` inside `App.jsx`.
