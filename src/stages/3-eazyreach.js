// src/stages/3-eazyreach.js
// Stage 3: Resolve work emails using Hunter.io (replaces Eazyreach).
//
// Hunter.io API docs: https://hunter.io/api-reference
// Auth: api_key query param
// Endpoints used:
//   GET /email-finder  — find email by name + domain
//   GET /email-verifier — verify an email address

import axios from 'axios';
import { logger } from '../utils/logger.js';
import { withRetry, sleep } from '../utils/rateLimiter.js';

const BASE_URL = 'https://api.hunter.io/v2';

/**
 * Resolve work emails for a list of contacts using Hunter.io.
 *
 * Strategy:
 *   1. Try email-finder with first name + last name + domain
 *   2. If no result, try domain-search and match by name
 *   3. Return contacts that have a verified/valid email
 *
 * @param {Array<{ name, title, linkedinUrl, domain, company, seniority }>} contacts
 * @returns {Promise<Array<{ name, title, email, emailStatus, domain, company }>>}
 */
export async function resolveEmails(contacts) {
  const apiKey = process.env.HUNTER_API_KEY;
  if (!apiKey || apiKey.includes('your_')) {
    throw new Error('HUNTER_API_KEY is not set. Check your .env file.');
  }

  const delay = parseInt(process.env.API_DELAY_MS ?? '1200', 10);

  const client = axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
  });

  logger.info(`Hunter.io → resolving emails for ${contacts.length} contacts`);
  const resolved = [];

  for (const contact of contacts) {
    if (!contact.domain) {
      logger.warn(`${contact.name} — no domain, skipping`);
      continue;
    }

    const { firstName, lastName } = splitName(contact.name);

    try {
      // ── Strategy 1: Email Finder (name + domain) ────────────────────────
      const finderRes = await withRetry(async () => {
        return await client.get('/email-finder', {
          params: {
            domain: contact.domain,
            first_name: firstName,
            last_name: lastName,
            api_key: apiKey,
          },
        });
      });

      const found = finderRes.data?.data;
      const email = found?.email;
      const score = found?.score ?? 0;
      const status = score >= 80 ? 'valid' : score >= 50 ? 'likely' : 'risky';

      if (email && score >= 50) {
        logger.success(`${contact.name} → ${email} (score: ${score}, ${status})`);
        resolved.push({ ...contact, email, emailStatus: status, emailScore: score });
        await sleep(delay);
        continue;
      }

      // ── Strategy 2: Domain Search fallback ─────────────────────────────
      logger.info(`${contact.name} → email-finder scored ${score}, trying domain search...`);

      const domainRes = await withRetry(async () => {
        return await client.get('/domain-search', {
          params: {
            domain: contact.domain,
            limit: 10,
            api_key: apiKey,
          },
        });
      });

      const people = domainRes.data?.data?.emails ?? [];
      const match = people.find((p) => {
        const fullName = `${p.first_name ?? ''} ${p.last_name ?? ''}`.toLowerCase().trim();
        return fullName.includes(firstName.toLowerCase()) ||
               firstName.toLowerCase().includes((p.first_name ?? '').toLowerCase());
      });

      if (match?.value) {
        const matchStatus = match.confidence >= 80 ? 'valid' : 'likely';
        logger.success(`${contact.name} → ${match.value} (domain search, confidence: ${match.confidence})`);
        resolved.push({
          ...contact,
          email: match.value,
          emailStatus: matchStatus,
          emailScore: match.confidence,
        });
      } else {
        logger.warn(`${contact.name} → no email found on ${contact.domain}`);
      }

      await sleep(delay);
    } catch (err) {
      const errMsg = err?.response?.data?.errors?.[0]?.details ?? err.message;
      logger.error(`${contact.name} → Hunter.io failed: ${errMsg}`);
      // Don't crash the pipeline for one contact
    }
  }

  logger.success(`Emails resolved: ${resolved.length} / ${contacts.length}`);
  return resolved;
}

/** Split "Jane Smith" → { firstName: "Jane", lastName: "Smith" } */
function splitName(fullName = '') {
  const parts = fullName.trim().split(/\s+/);
  return {
    firstName: parts[0] ?? '',
    lastName: parts.slice(1).join(' ') ?? '',
  };
}