# optimal-floorcare-v2 — Reference Architecture & Parity Baseline

Complete Astro 5 + Tailwind CSS v4 + Cloudflare Routing Worker reconstruction example for **https://optimalfloorcare.com** (Optimal Hard Surface Restoration / Optimal Enterprises LLC).

## Purpose
This repository serves as the **working reference example and strict parity baseline** for reconstructing `optimalfloorcare.com` with maximum visual craft, dual-audience conversion (Commercial & Residential), technical SEO, and AI search visibility—without breaking a single existing URL, redirect, structured data entity, or lead-intake field.

## Non-Negotiable Production Contracts Preserved Here
1. **Lead Intake Hook (`/estimate/`):** Exact live `#estimate-form` wire contract posting to `https://app.optimalai.systems/api/website-estimates` (`_next`, `_honey`, `propertyType`, `service`, `details`, `name`, `phone`, `email`, `attachment1`, `/estimate.js?v=contact-3`, `/assessment-draft.js`, `data-clarity-mask="true"`, HubSpot `247363545.js`, noindexed `/estimate/thanks/`).
2. **All 55 Live Sitemap URLs + Edge Routing (`routing-worker.js`):**
   - `www.optimalfloorcare.com` → `308` to apex `https://optimalfloorcare.com`
   - 26 legacy Wix `301` redirects (`src/data/legacy-redirects.json`)
   - Dynamic `/estimate/` `<head>` metadata (`src/data/estimate-metadata.json`)
   - All 7 `/services/*/` pages, 18 `/service-areas/*/` pages (126 city-to-service connections), 4 verified `/projects/*/` case studies, 12 `/learn/*/` answer-first guides, and 4 interactive planning tools
3. **SEO & AI Search Visibility:**
   - 100% pre-rendered static HTML (readable with JS disabled by Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User)
   - `robots.txt` allow-all + IndexNow verification file (`fa4fa8ea69624c1e9e79436ac8337a3d.txt`) + `sitemap.xml` with `<image:image>` tags
   - Unified `@graph` JSON-LD (`Organization`, `WebSite`, `WebPage`, `BreadcrumbList`, `Service`, `FAQPage`, `Article`)
   - Strict truthfulness: verified Northeast Ohio project photos & published customer quote only (zero invented reviews, ratings, awards, or fake branch offices)

## Build & Verify
```bash
npm install
npm run build
npm run check
```
