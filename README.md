# Automated Outreach Pipeline

> One domain in. Four stages. Emails sent. Zero manual steps.

---

## What It Does

Takes a single seed domain (a company you know is a strong customer) and automatically:

1. **Ocean.io** → finds lookalike companies with similar firmographics
2. **Prospeo** → surfaces C-suite/VP decision-makers + LinkedIn URLs
3. **Eazyreach** → resolves each LinkedIn profile to a verified work email
4. **Brevo** → sends personalized outreach emails to every contact

No copy-paste. No manual handoffs. One command, fully automated.

---

## Setup

### Prerequisites
- Node.js 18+ (ESM support required)
- Accounts at: Ocean.io, Prospeo, Eazyreach, Brevo
- A domain email address for sending (required by Brevo)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your API keys:

```env
OCEAN_API_KEY=your_ocean_api_key
PROSPEO_API_KEY=your_prospeo_api_key
EAZYREACH_API_KEY=your_eazyreach_api_key
BREVO_API_KEY=your_brevo_api_key

SENDER_NAME=Your Name
SENDER_EMAIL=you@yourdomain.com
```

### 3. Run the pipeline

```bash
# Interactive (prompts for domain)
node index.js

# Pass domain directly
node index.js stripe.com

# Or via environment variable
SEED_DOMAIN=stripe.com node index.js
```

---

## How to Get API Keys

| Tool | URL | Notes |
|------|-----|-------|
| Ocean.io | https://ocean.io → Settings → API | Needs company email to sign up |
| Prospeo | https://app.prospeo.io/api | Free tier available |
| Eazyreach | https://eazyreach.app | Credits provided by Vocallabs |
| Brevo | https://app.brevo.com → SMTP & API | Free tier: 300 emails/day |

> **Important:** Ocean.io requires a company email to sign up. Get your domain first, create a company email, then create the Ocean.io account.

---

## Pipeline Output

Each run saves JSON files to `./data/` for debugging and auditing:

```
data/
├── 2024-01-15-10-30-00-stage1-domains.json    # Lookalike company domains
├── 2024-01-15-10-30-00-stage2-contacts.json   # Decision-makers + LinkedIn URLs
├── 2024-01-15-10-30-00-stage3-emails.json     # Contacts with verified emails
└── 2024-01-15-10-30-00-stage4-results.json    # Send results per contact
```

---

## Safety Checkpoint

Before any emails are sent, the pipeline shows a summary table of all recipients and asks for confirmation:

```
⚡ PRE-SEND SAFETY CHECK

  8 email(s) ready to send
  Subject: "Quick thought for Acme Inc."

  ────────────────────────────────────────
  NAME          TITLE          EMAIL
  ────────────────────────────────────────
  Jane Smith    CEO            jane@acme.com
  John Doe      VP Sales       john@acme.com
  ...

  → Send all emails now? (yes/no):
```

To disable the checkpoint (for automation), set `REQUIRE_SEND_CONFIRMATION=false` in `.env`.

---

## Configuration Options

| Variable | Default | Description |
|----------|---------|-------------|
| `MAX_LOOKALIKES` | `10` | Max lookalike companies from Ocean.io |
| `MAX_CONTACTS_PER_COMPANY` | `3` | Max contacts per company from Prospeo |
| `API_DELAY_MS` | `1200` | Delay between API calls (rate limit safety) |
| `REQUIRE_SEND_CONFIRMATION` | `true` | Show checkpoint before sending |

---

## Project Structure

```
outreach-pipeline/
├── index.js                      # Orchestrator — runs all 4 stages
├── .env.example                  # Environment variable template
├── package.json
├── src/
│   ├── stages/
│   │   ├── 1-ocean.js            # Stage 1: Lookalike companies
│   │   ├── 2-prospeo.js          # Stage 2: Decision-makers
│   │   ├── 3-eazyreach.js        # Stage 3: Email resolution
│   │   └── 4-brevo.js            # Stage 4: Email sending
│   ├── utils/
│   │   ├── logger.js             # Colored CLI logging
│   │   ├── rateLimiter.js        # Delay + exponential retry
│   │   └── checkpoint.js         # Pre-send safety confirmation
│   └── email-templates.js        # Personalized email copy
└── data/                         # Stage output JSONs (gitignored)
```

---

## Error Handling

- **Rate limits (429):** Automatically retried with exponential backoff
- **Server errors (5xx):** Retried up to 3 times
- **Missing contacts:** Skipped with a warning, pipeline continues
- **Single stage failure:** Doesn't crash the whole run (per-contact isolation)
- **No emails resolved:** Pipeline exits early with a clear message

---

## Extending the Pipeline

Each stage is a self-contained async function. To add a stage or swap a tool:

1. Create `src/stages/N-newtool.js`
2. Export a function that takes the previous stage's output and returns clean data
3. Import and call it in `index.js` between the existing stages

---

## Demo

Record your demo at: https://explaino.app

Suggested demo flow:
1. Show the `.env.example` and explain each API key
2. Run `node index.js` with a real seed domain
3. Watch each stage log its progress live
4. Show the safety checkpoint
5. Confirm send and show Brevo dashboard with delivered emails
6. Open `./data/` and show the JSON outputs from each stage

---

## Submission

- GitHub repo: push all code (do **not** commit `.env`)
- Demo video: https://explaino.app
- Submit: https://jobapply.site/d09ca246-605e-47ca-a59c-f802dfc6f5cd
- Deadline: 8th June EOD
