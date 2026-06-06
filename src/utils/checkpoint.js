// src/utils/checkpoint.js
// Shows a summary of who's about to be emailed, asks for confirmation.

import readlineSync from 'readline-sync';
import chalk from 'chalk';
import { logger } from './logger.js';

/**
 * Shows a pre-send summary table and prompts for yes/no confirmation.
 *
 * @param {Array}  contacts  — [{ name, email, company, title }]
 * @param {string} emailSubject — the subject line being sent
 * @returns {boolean} — true if user confirmed, false if aborted
 */
export function preFlightCheck(contacts, emailSubject) {
  const skip = process.env.REQUIRE_SEND_CONFIRMATION === 'false';
  if (skip) return true;

  logger.blank();
  console.log(chalk.bgYellow.black(' ⚡ PRE-SEND SAFETY CHECK '));
  logger.blank();
  console.log(chalk.bold(`  ${contacts.length} email(s) ready to send`));
  console.log(chalk.gray(`  Subject: "${emailSubject}"`));
  logger.blank();

  // Print a compact table
  const rows = contacts.slice(0, 20); // cap preview at 20
  console.log(chalk.gray('  ' + '─'.repeat(72)));
  console.log(
    chalk.gray('  ') +
    chalk.bold(padEnd('NAME', 22)) +
    chalk.bold(padEnd('TITLE', 22)) +
    chalk.bold(padEnd('COMPANY', 18)) +
    chalk.bold('EMAIL')
  );
  console.log(chalk.gray('  ' + '─'.repeat(72)));

  for (const c of rows) {
    console.log(
      chalk.gray('  ') +
      padEnd(c.name ?? '—', 22) +
      padEnd(c.title ?? '—', 22) +
      padEnd(c.company ?? '—', 18) +
      chalk.cyan(c.email ?? '—')
    );
  }
  if (contacts.length > 20) {
    console.log(chalk.gray(`  ... and ${contacts.length - 20} more`));
  }
  console.log(chalk.gray('  ' + '─'.repeat(72)));
  logger.blank();

  const answer = readlineSync.question(
    chalk.yellow('  → Send all emails now? (yes/no): ')
  );
  logger.blank();
  return answer.trim().toLowerCase() === 'yes';
}

function padEnd(str, len) {
  return (str ?? '').slice(0, len).padEnd(len);
}
