# Marietta Muse — Login Analytics Dashboard, Lead Attribution, SEO & AI SEO Plan

> [!IMPORTANT]
> This blueprint covers the complete architecture for:
> 1. **First-Party Visitor Journey & Click/Interest Tracking** (where they came from, every click, which cottage they liked most, and which page/form they submitted from).
> 2. **Protected Admin Login & Lead Attribution Dashboard** (`/login` and `/dashboard`, already linked in the footer sitemap).
> 3. **Google Analytics 4 (GA4)** custom event integration.
> 4. **Technical SEO, Dynamic XML Sitemaps, Robots & OpenGraph**.
> 5. **AI SEO / Generative Engine Optimization (GEO)** (`llms.txt`, `llms-full.txt`, Schema.org JSON-LD graph for ChatGPT, Perplexity, Gemini, and Google AI Overviews).

---

## 1. System Architecture Overview

```mermaid
flowchart LR
  subgraph Visitor["Visitor Browser (Next.js Client)"]
    A["Landing & Referrer Capture<br/>(UTM, Referrer, Device, Landing Page)"] --> B["Behavior & Click Tracker<br/>(1BHK vs 2BHK views, Plan, Tour, Likes)"]
    B --> C["Enquiry Form Submission<br/>(Home #contact or /contact page)"]
  end

  subgraph Tracking["Dual Analytics Pipeline"]
    B --> D["GA4 (gtag.js)<br/>Custom Events"]
    B --> E["POST /api/analytics/track<br/>First-Party Session Store"]
    C --> F["POST /api/leads<br/>Attaches Full Session Journey to Lead"]
  end

  subgraph Admin["Admin Portal (/login → /dashboard)"]
    E --> G["Admin Dashboard UI"]
    F --> G
  end
```

---

## 2. Visitor Tracking & "What They Liked" Engine

Every visitor gets an anonymous `sessionId` stored in `localStorage` / HTTP-only cookie on first arrival. We record:

### A. Acquisition ("Where the user came from")
| Field | Source | Example |
|---|---|---|
| `referrer` | `document.referrer` + `Referer` header | `https://www.google.com/`, `instagram.com`, `Direct` |
| `utmSource` / `utmMedium` / `utmCampaign` | URL query params (`?utm_source=...`) | `meta` / `cpc` / `oklahoma-retreat` |
| `landingPage` | First route visited in session | `/`, `/cottages/two-bedroom`, `/location` |
| `device` & `viewport` | User-Agent + screen width | `Mobile (iOS)` / `Desktop (1920×1080)` |
| `geoRegion` | Request headers (`x-vercel-ip-city` / timezone) | `Dallas, TX` / `America/Chicago` |

### B. Click & Engagement Stream ("Where they clicked")
Tracked automatically via a lightweight `<AnalyticsTracker />` provider in `src/app/layout.tsx`:
- **Masterplan interactions**: Switched between `Complete Vision`, `Phase One`, `Open Nature`; clicked `Cottages` pin or `Gathering Area` lifestyle film.
- **Cottage exploration**:
  - Clicked **`1 BHK · Full feeling`** vs **`2 BHK · Room to grow`**.
  - Clicked **`See plan`** (`/cottages/one-bedroom/plan` or `/cottages/two-bedroom/plan`).
  - Clicked **`Take interior tour ▶`** and which rooms they viewed inside the tour (`Bedroom`, `Bath & Laundry`, `Kitchen & Living`, `Outdoor Deck`).
- **Location interactions**: Clicked `Get directions`, `Lake Murray State Park`, `WinStar World Casino & Resort`.

### C. Interest & Preference Scoring ("Which cottage they liked")
We determine which cottage a visitor liked through **both explicit and implicit signals**:
1. **Explicit "Like / Save" Heart Button**:
   - Add a subtle `"Save / Like this cottage"` pill on the **1 BHK** and **2 BHK** overview, plan, and interior tour pages.
2. **Implicit Interest Score** (auto-calculated per session):
   - Viewing cottage overview: **+10 pts**
   - Opening floor plan (`/plan`): **+20 pts**
   - Taking interior video tour (`/interior`): **+30 pts**
   - Clicking through all room slides / spending >30s in tour: **+25 pts**
   - Clicking `Like / Save` heart: **+50 pts**
   - *Result*: Each visitor and lead gets an automatic badge in the dashboard: e.g., **`Preferred: 2 BHK (85% affinity)`** or **`Preferred: 1 BHK (Liked ♥)`**.

### D. Form Attribution ("If filled form, from where")
Currently the site has two enquiry forms plus `mailto:` buttons:
1. **Home Page Footer Form** (`/#contact` in `src/app/page.tsx`)
2. **Dedicated Contact Page Form** (`/contact` in `src/app/contact/page.tsx`)
3. **Contextual Enquire Buttons** (`Ask about availability` on 1 BHK / 2 BHK / Location)

We will replace the `action="mailto:..."` form submission with a real Next.js API endpoint (`POST /api/leads`) that captures:
- **Contact info**: `name`, `email`, `phone`, `interest`, `message`.
- **Exact Form Origin (`formSource`)**: e.g., `"Contact Page (/contact)"`, `"Home Masterplan Form (/#contact)"`, or `"2 BHK Interior Tour CTA"`.
- **Last Cottage Viewed Before Form (`lastCottageViewed`)**: e.g., `"1 BHK Interior Tour"`.
- **Full Session Journey Timeline**: Every page and button they clicked prior to submitting the form.

---

## 3. Admin Login & Dashboard (`/login` & `/dashboard`)

Notice that `src/app/page.tsx` already has `<a href="/login">Login</a>` in the footer sitemap. We will build:

### A. `/login` — Editorial Admin Sign-In
- Styled in the Marietta Muse Masterplan theme (deep forest `#1a2b24`, warm ivory `#f2ecdf`, muted gold `#bfa75a`, Baskerville serif).
- Email + Password authentication verified via signed HTTP-only session cookie (`ADMIN_EMAIL` & `ADMIN_PASSWORD` in `.env.local`).

### B. `/dashboard` — Protected Analytics & Lead Intelligence Dashboard
1. **KPI Summary Cards**:
   - Total Visitors & Unique Sessions
   - Top Traffic Sources (Google Search, Direct, Social, Referral, AI Search)
   - Most Popular Cottage (**1 BHK** vs **2 BHK** views, likes, and interior tours completed)
   - Total Form Enquiries & Conversion Rate
2. **Cottage Preference Breakdown**:
   - Visual comparison of **1 BHK** vs **2 BHK**: Page views → Plan views → Interior tour completions → Explicit Likes (♥) → Form Submissions.
   - Room popularity inside the Interior Tours (`Kitchen & Living`, `Bedroom`, `Bath & Laundry`, `Outdoor Deck`).
3. **Enquiries & Lead Attribution Table**:
   - Lists every form submission with:
     - **Lead Details**: Name, Email, Phone, Selected Interest, Message.
     - **Submitted From**: Badge showing exact form location (`/contact`, `/#contact`, etc.).
     - **Traffic Source**: Where they originally came from (e.g., `Google Organic`, `Instagram`, `ChatGPT / Perplexity`, `Direct`).
     - **Liked Cottage**: `1 BHK` or `2 BHK` (with ♥ badge and time spent).
     - **Expandable Click Timeline**: Step-by-step path (e.g. `Google → / → /cottages → /cottages/one-bedroom → /plan → /interior (Liked 1 BHK) → /contact (Submitted Form)`).
4. **Live Visitor Activity Feed & CSV/Markdown Export**:
   - Real-time stream of recent visitor sessions and a 1-click export button.

---

## 4. Google Analytics 4 (GA4) Integration

- **Component**: `src/app/components/GoogleAnalytics.tsx` loaded in `src/app/layout.tsx` using `next/script` (`NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX`).
- **Custom GA4 Events Fired Automatically**:
  - `page_view` (with route, referrer, and UTM parameters)
  - `cottage_view` (`{ cottage_type: '1BHK' | '2BHK' }`)
  - `plan_view` (`{ cottage_type: '1BHK' | '2BHK' }`)
  - `interior_tour_start` & `interior_tour_room_view` (`{ cottage_type, room_name }`)
  - `cottage_like` (`{ cottage_type: '1BHK' | '2BHK' }`)
  - `generate_lead` (`{ form_source, preferred_cottage, interest_category }`)

---

## 5. Technical SEO & Dynamic Sitemaps

### A. Per-Page Metadata & OpenGraph (`src/app/**/page.tsx`)
- Configure `metadataBase: new URL("https://mariettamuse.com")` in `src/app/layout.tsx`.
- Rich `title`, `description`, `keywords`, `alternates.canonical`, `openGraph` images, and `twitter:card` (`summary_large_image`) for all 8 routes:
  - `/` (Masterplan & Vision)
  - `/cottages` (Cottage Collection & FAQs)
  - `/cottages/one-bedroom`, `/cottages/one-bedroom/plan`, `/cottages/one-bedroom/interior`
  - `/cottages/two-bedroom`, `/cottages/two-bedroom/plan`, `/cottages/two-bedroom/interior`
  - `/location` (Marietta, OK · Lake Murray · WinStar World Casino · I-35 Corridor)
  - `/contact`

### B. Dynamic `src/app/sitemap.ts` (`/sitemap.xml`)
- Auto-generates standards-compliant XML sitemap with all public routes, priority weights (`1.0` for `/`, `0.9` for `/cottages` & cottage pages, `0.8` for `/location` & `/contact`), and `lastModified` timestamps.
- Excludes `/login`, `/dashboard`, and `/api/*`.

### C. Dynamic `src/app/robots.ts` (`/robots.ts` → `/robots.txt`)
- Allows all search crawlers AND AI search crawlers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Applebot-Extended`, `Google-Extended`) on public routes.
- Disallows `/login`, `/dashboard`, and `/api/`.
- Points directly to `Sitemap: https://mariettamuse.com/sitemap.xml`.

---

## 6. AI SEO / Generative Engine Optimization (GEO)

To ensure AI engines (**ChatGPT Search, Perplexity, Google AI Overviews, Claude, Gemini**) cite and recommend Marietta Muse accurately when users ask about *"tiny homes or cottages near Marietta Oklahoma / Lake Murray / WinStar Casino / North Texas border"*:

### A. `public/llms.txt` & `public/llms-full.txt` (The AI Crawler Standard)
- **`/llms.txt`**: Concise, structured markdown index of Marietta Muse—community concept (65% dedicated open nature), exact location (`16983 Tabler Rd, Marietta, OK`), proximity (`~15 min to I-35 & Texas border`, `~15 min to Lake Murray State Park`, `~20 min to WinStar World Casino & Resort`), cottage configurations (**1 BHK** and **2 BHK** room-by-room specs), and direct contact (`hello@mariettamuse.com`).
- **`/llms-full.txt`**: Complete fact sheet with full FAQ answers, room-by-room descriptions, architectural materials (sage siding, standing-seam metal roof, cedar decks), and enquiry instructions for zero-hallucination AI answers.

### B. Rich Schema.org JSON-LD Graph (`src/app/components/StructuredData.tsx`)
Injected into `<head>` across the site:
1. **`RealEstateProject` / `Place` / `LocalBusiness`**:
   - Name: *Marietta Muse*
   - Address: *16983 Tabler Rd, Marietta, OK 73448, USA*
   - GeoCoordinates & areaServed (*Marietta, Thackerville, Love County, Southern Oklahoma, North Texas / DFW Corridor*)
2. **`Accommodation` / `House` / `Product` Schema for 1 BHK & 2 BHK Cottages**:
   - Explicit `numberOfBedrooms` (`1` and `2`), `numberOfBathroomsTotal` (`1`), `floorSize`, `amenityFeature` (Full Kitchen, Covered Wooden Deck, Walk-in Closet, Laundry Nook, 65% Open Nature Community).
3. **`FAQPage` Schema** on `/cottages`:
   - Structured Q&A matching the visible FAQ accordion so Google and AI engines extract direct answers.
4. **`BreadcrumbList` Schema** across all nested cottage, plan, and interior routes.

---

## 7. File-by-File Implementation Checklist

| File to Create / Update | Purpose |
|---|---|
| `src/lib/analytics-store.ts` | Persistent JSON store (`data/analytics.json`) for sessions, clicks, cottage likes, and form leads |
| `src/app/api/analytics/track/route.ts` | First-party endpoint recording arrivals, referrers, clicks, cottage views, tours, and likes |
| `src/app/api/leads/route.ts` | Form submission endpoint linking contact forms to the visitor's full session journey |
| `src/app/api/auth/login/route.ts` & `logout/route.ts` | Admin credential authentication & session cookie management |
| `src/app/components/AnalyticsTracker.tsx` | Client provider auto-tracking route changes, clicks, cottage affinity, and GA4 events + "Like ♥" button |
| `src/app/components/GoogleAnalytics.tsx` | GA4 `gtag.js` script loader & event helper |
| `src/app/components/StructuredData.tsx` | JSON-LD Schema.org graph for SEO & AI engines |
| `src/app/login/page.tsx` | Masterplan-themed Admin Login screen |
| `src/app/dashboard/page.tsx` | Admin Dashboard (Traffic sources, 1BHK vs 2BHK engagement, Click paths, Form attribution) |
| `src/app/sitemap.ts` & `src/app/robots.ts` | Dynamic `/sitemap.xml` and AI-friendly `/robots.txt` |
| `public/llms.txt` & `public/llms-full.txt` | AI SEO / LLM knowledge files |
| `src/app/page.tsx` & `src/app/contact/page.tsx` | Wire both enquiry forms to `/api/leads` with exact `formSource` attribution |

