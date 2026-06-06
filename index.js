// index.js
// ─────────────────────────────────────────────────────────────────────────────
//  AUTOMATED COLD-OUTREACH PIPELINE
//  One input → four stages → emails sent. Zero manual handoffs.
//
//  Usage:
//    node index.js                        ← prompts for domain
//    node index.js stripe.com             ← domain as CLI arg
//    SEED_DOMAIN=stripe.com node index.js ← domain as env var
// ─────────────────────────────────────────────────────────────────────────────

import 'dotenv/config';
import readline from 'readline';
import fs from 'fs';
import path from 'path';
import chalk from 'chalk';
import { logger } from './src/utils/logger.js';
import { findLookalikes } from './src/stages/1-ocean.js';
import { findDecisionMakers } from './src/stages/2-prospeo.js';
import { resolveEmails } from './src/stages/3-eazyreach.js';
import { sendOutreach } from './src/stages/4-brevo.js';

// ── Banner ────────────────────────────────────────────────────────────────────

function printBanner() {
  console.log(chalk.cyan(`
╔══════════════════════════════════════════════════════════════╗
║            AUTOMATED OUTREACH PIPELINE  v1.0.0              ║
║    Domain → Lookalikes → Contacts → Emails → Sent  🚀       ║
╚══════════════════════════════════════════════════════════════╝
`));
}

// ── Domain input ──────────────────────────────────────────────────────────────

async function getDomain() {
  // Priority: CLI arg → env var → interactive prompt
  const fromArg = process.argv[2];
  const fromEnv = process.env.SEED_DOMAIN;

  if (fromArg) return fromArg.trim();
  if (fromEnv) return fromEnv.trim();

  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(chalk.bold('  Enter seed domain (e.g. stripe.com): '), (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// ── Save stage output ─────────────────────────────────────────────────────────

function saveJSON(filename, data) {
  const dir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const filepath = path.join(dir, filename);
  fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
  logger.data('saved', filepath);
}

// ── Main pipeline ─────────────────────────────────────────────────────────────

async function main() {
  printBanner();

  const seedDomain = await getDomain();
  if (!seedDomain) {
    logger.error('No domain provided. Exiting.');
    process.exit(1);
  }

  logger.divider();
  logger.info(`Seed domain: ${chalk.bold(seedDomain)}`);
  logger.info(`Started at: ${new Date().toLocaleString()}`);
  logger.divider();

  const runId = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

  // ── STAGE 1: Lookalike companies ───────────────────────────────────────────
  logger.step(1, 4, 'Ocean.io — Find lookalike companies');
  let lookalikeDomains;
  try {
    lookalikeDomains = await findLookalikes(seedDomain);
    saveJSON(`${runId}-stage1-domains.json`, { seedDomain, lookalikeDomains });
  } catch (err) {
    logger.error(`Stage 1 failed: ${err.message}`);
    process.exit(1);
  }

  if (!lookalikeDomains.length) {
    logger.warn('No lookalike companies found. Exiting early.');
    process.exit(0);
  }

  // ── STAGE 2: Decision-makers ──────────────────────────────────────────────
  logger.step(2, 4, 'Prospeo — Find decision-makers');
  let contacts;
  try {
    contacts = await findDecisionMakers(lookalikeDomains);
    saveJSON(`${runId}-stage2-contacts.json`, contacts);
  } catch (err) {
    logger.error(`Stage 2 failed: ${err.message}`);
    process.exit(1);
  }

  if (!contacts.length) {
    logger.warn('No decision-makers found. Exiting early.');
    process.exit(0);
  }

  // ── STAGE 3: Email resolution ─────────────────────────────────────────────
  logger.step(3, 4, 'Eazyreach — Resolve work email addresses');
  let resolvedContacts;
  try {
    resolvedContacts = await resolveEmails(contacts);
    saveJSON(`${runId}-stage3-emails.json`, resolvedContacts);
  } catch (err) {
    logger.error(`Stage 3 failed: ${err.message}`);
    process.exit(1);
  }

  if (!resolvedContacts.length) {
    logger.warn('No email addresses resolved. Exiting early.');
    process.exit(0);
  }

  // ── STAGE 4: Send emails ──────────────────────────────────────────────────
  logger.step(4, 4, 'Brevo — Send personalized outreach emails');
  let emailResults;
  try {
    emailResults = await sendOutreach(resolvedContacts);
    saveJSON(`${runId}-stage4-results.json`, emailResults);
  } catch (err) {
    logger.error(`Stage 4 failed: ${err.message}`);
    process.exit(1);
  }

  // ── Final summary ─────────────────────────────────────────────────────────
  logger.blank();
  logger.divider();
  console.log(chalk.bgGreen.black(' ✔  PIPELINE COMPLETE '));
  logger.blank();
  logger.data('Seed domain',       seedDomain);
  logger.data('Lookalikes found',  String(lookalikeDomains.length));
  logger.data('Contacts surfaced', String(contacts.length));
  logger.data('Emails resolved',   String(resolvedContacts.length));

  if (emailResults.aborted) {
    logger.warn('Send was cancelled at the safety checkpoint.');
  } else {
    logger.data('Emails sent',     chalk.green(String(emailResults.sent)));
    logger.data('Emails failed',   emailResults.failed ? chalk.red(String(emailResults.failed)) : '0');
  }

  logger.blank();
  logger.info(`All stage outputs saved to ./data/${runId}-stage*.json`);
  logger.divider();
}

// ── Entry ─────────────────────────────────────────────────────────────────────

main().catch((err) => {
  logger.error(`Unhandled error: ${err.message}`);
  if (process.env.DEBUG) console.error(err);
  process.exit(1);
});
