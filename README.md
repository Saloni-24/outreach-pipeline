# Automated Cold Outreach Pipeline

> Type one company name. Walk away. Come back to sent emails.

---

## The Problem This Solves

Cold outreach is brutal. Finding the right companies, hunting down decision-makers, verifying emails, personalizing messages — it's hours of manual work that most SDRs do every single day.

This pipeline does all of it automatically. You type one seed domain. The system finds lookalike companies, surfaces their C-suite and VP contacts, verifies every email address, and sends personalized outreach — all without you touching anything in between.

One input. Four stages. Emails in inboxes. Zero human steps.

---

## How It Works

```
You type:  stripe.com
               ↓
   Stage 1 — Ocean.io
   Finds 10 companies similar to Stripe
   (same size, same market, same space)
               ↓
   Stage 2 — Prospeo
   Finds CEOs, VPs, and C-suite at each company
   + their LinkedIn profiles
               ↓
   Stage 3 — Hunter.io
   Resolves each person's verified work email
   with a confidence score (97/100 = real)
               ↓
   Stage 4 — Brevo
   Sends a personalized HTML email to each contact
   tailored to their name, title, and company
```

Every stage's output feeds directly into the next. No copy-paste. No manual handoffs. No humans in the loop.

---

## Built With

| Tool | Purpose |
|------|---------|
| **Node.js** | Runtime — CLI and web server |
| **Ocean.io** | Lookalike company discovery |
| **Prospeo** | Decision-maker finder (C-suite / VP) |
| **Hunter.io** | Email verification and finding |
| **Brevo** | Transactional email sending |
| **Express + WebSocket** | Real-time web dashboard |

---

## Getting Started

### What you need
- Node.js 18 or higher
- Free accounts at Ocean.io, Prospeo, Hunter.io, and Brevo
- 15 minutes to set up

### Step 1 — Clone and install

```bash
git clone https://github.com/Saloni-24/outreach-pipeline.git
cd outreach-pipeline
npm install
```

### Step 2 — Set up your API keys

```bash
cp .env.example .env
```

Open `.env` and fill in your keys:

```env
OCEAN_API_KEY=your_key_here
PROSPEO_API_KEY=your_key_here
HUNTER_API_KEY=your_key_here
BREVO_API_KEY=your_key_here

SENDER_NAME=Your Name
SENDER_EMAIL=you@youremail.com
```

### Step 3 — Run it

**Command line mode:**
```bash
node index.js stripe.com
```

**Web dashboard mode:**
```bash
node dashboard.js
```
Then open `http://localhost:3000` in your browser.

---

## Two Ways to Run

### Terminal (Classic)

```bash
node index.js stripe.com
```

You'll see each stage running in real time with colored logs. Before any emails fire, a safety checkpoint shows you exactly who's about to receive an email and asks for confirmation.

```
⚡ PRE-SEND SAFETY CHECK

  21 email(s) ready to send
  Subject: "Quick thought for Razorpay"

  NAME              TITLE                    EMAIL
  Vivek Agarwal     VP of Engineering        vivek.agarwal@razorpay.com
  Ashish Tewari     VP, Head of Engineering  ashish.tewari@razorpay.com
  ...

  → Send all emails now? (yes/no):
```

### Web Dashboard

```bash
node dashboard.js
```

Open `http://localhost:3000` and you get a real-time visual interface — stage cards that light up as each stage completes, a live log panel, and a contacts table that fills up with real names and emails as the pipeline runs.

---

## What a Real Run Looks Like

Here's actual output from running `node index.js stripe.com`:

```
Stage 1/4  Ocean.io — Find lookalike companies
✔  Found 10 companies: razorpay.com, cashfree.com, adyen.com...

Stage 2/4  Prospeo — Find decision-makers  
✔  razorpay.com → Vivek Agarwal (VP of Engineering)
✔  cashfree.com → Vikas Guru (Chief Financial Officer)
✔  adyen.com → Kane Lu (VP of Enterprise Sales)
... 21 contacts found across 10 companies

Stage 3/4  Hunter.io — Resolve emails
✔  Vivek Agarwal → vivek.agarwal@razorpay.com (score: 97, valid)
✔  Vikas Guru → vikas.guru@cashfree.com (score: 95, valid)
... 20 emails verified out of 21

Stage 4/4  Brevo — Send outreach
✔  Sent → vivek.agarwal@razorpay.com
✔  Sent → vikas.guru@cashfree.com
...

PIPELINE COMPLETE
Lookalikes: 10 | Contacts: 21 | Emails verified: 20 | Sent: 20
```

Total time: under 5 minutes.

---

## Project Structure

```
outreach-pipeline/
│
├── index.js                 # The brain — orchestrates all 4 stages
├── dashboard.js             # Web server for the visual dashboard
├── .env.example             # API keys template (copy to .env)
├── package.json
│
├── src/
│   ├── stages/
│   │   ├── 1-ocean.js       # Stage 1: Find lookalike companies
│   │   ├── 2-prospeo.js     # Stage 2: Find decision-makers
│   │   ├── 3-eazyreach.js   # Stage 3: Verify emails via Hunter.io
│   │   └── 4-brevo.js       # Stage 4: Send personalized emails
│   │
│   ├── utils/
│   │   ├── logger.js        # Colored terminal output
│   │   ├── rateLimiter.js   # Auto-retry on rate limits
│   │   └── checkpoint.js    # Pre-send safety confirmation
│   │
│   └── email-templates.js   # Personalized email copy
│
├── public/
│   └── index.html           # Dashboard UI (real-time WebSocket)
│
└── data/                    # JSON outputs saved per run (gitignored)
```

---

## Configuration

All settings live in your `.env` file:

| Variable | Default | What it does |
|----------|---------|-------------|
| `MAX_LOOKALIKES` | `10` | How many similar companies to find |
| `MAX_CONTACTS_PER_COMPANY` | `3` | Max executives per company |
| `API_DELAY_MS` | `1200` | Wait time between API calls (prevents rate limiting) |
| `REQUIRE_SEND_CONFIRMATION` | `true` | Show safety checkpoint before sending |
| `TEST_MODE` | `false` | Send all emails to TEST_EMAIL instead of real contacts |
| `TEST_EMAIL` | — | Your email for test mode |

---

## Error Handling

The pipeline is built to be resilient. It won't crash just because one company or one contact fails.

- **Rate limits (429)** → automatically retried with exponential backoff (1s, 2s, 4s)
- **Server errors (5xx)** → retried up to 3 times before skipping
- **Contact with no email** → skipped with a warning, rest continue
- **One company fails** → logged and skipped, other companies still process
- **Zero results at any stage** → pipeline exits early with a clear message

---

## Extending the Pipeline

Each stage is a completely independent async function. Swapping a tool or adding a new stage is straightforward:

1. Create `src/stages/N-yourtool.js`
2. Export an async function that takes the previous stage's output
3. Return clean data for the next stage
4. Import and call it in `index.js`

For example, you could replace Ocean.io with Apollo.io, or add a Stage 0 that reads seed domains from a CSV file — without touching any other part of the code.

---

## About

*This pipeline is production-ready — the kind of automation companies actually pay for.*
