# FOODGRID

**Every meal counts. Every contribution matters.**

A Karachi food ecosystem: discover kitchens, plan catering with an AI agent, sponsor community meals, and rescue surplus food — with an admin control centre.

## Run locally

```bash
npm install
# create .env.local with:
#   GEMINI_API_KEY=your-key      (from aistudio.google.com)
#   GEMINI_MODEL=gemini-3.5-flash   (optional)
npm run dev
```

## What works now

| Area | Status |
|---|---|
| Landing, discovery, business profiles | Working. Listings are real Karachi businesses compiled from public sources, marked **Unclaimed**. |
| AI catering agent (`/catering`) | Working. Gemini parses the request; FOODGRID data ranks providers with a transparent score and flags anything unconfirmed. |
| Sponsor a meal (`/campaigns`) | Working with **simulated** contributions. New campaigns go to admin review. |
| Food rescue (`/rescue`) | Working. Listings expire automatically at their deadline. |
| Business plans + bank-transfer payment | Working. Screenshot upload, AI reads it to assist the admin, admin approves. |
| Admin centre (`/admin`) | Working: overview, payments, campaigns, rescue, businesses, audit log. |

## Known limitations (hackathon build)

- **Data is in memory** — resets on restart / redeploy. Firestore is the next step.
- **No login yet** — the admin area is open. Firebase Auth + roles is the next step.
- Bank details on the subscribe screen are placeholders.
- Google Places integration not connected yet (ratings shown come from the research data).
