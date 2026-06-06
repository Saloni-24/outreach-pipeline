// src/stages/2-prospeo.js
// Stage 2: Find C-suite/VP decision-makers using Prospeo API.
//
// Docs: https://prospeo.io/api-docs/search-person
// Auth: X-KEY header

import axios from 'axios';
import { logger } from '../utils/logger.js';
import { withRetry, sleep } from '../utils/rateLimiter.js';

const BASE_URL = 'https://api.prospeo.io';

export async function findDecisionMakers(domains) {
  const apiKey = process.env.PROSPEO_API_KEY;
  if (!apiKey || apiKey.includes('your_')) {
    throw new Error('PROSPEO_API_KEY is not set. Check your .env file.');
  }

  const maxPerCompany = parseInt(process.env.MAX_CONTACTS_PER_COMPANY ?? '3', 10);
  const delay = parseInt(process.env.API_DELAY_MS ?? '1200', 10);

  const client = axios.create({
    baseURL: BASE_URL,
    headers: {
      'X-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    timeout: 20000,
  });

  logger.info(`Prospeo → searching ${domains.length} domains for decision-makers`);
  const allContacts = [];

  for (const domain of domains) {
    try {
      // Correct format from docs: company.websites.include is an array
      const searchRes = await withRetry(async () => {
        return await client.post('/search-person', {
          page: 1,
          filters: {
            company: {
              websites: {
                include: [domain],
              },
            },
            person_seniority: {
              include: ['Founder/Owner', 'C-Suite', 'Vice President'],
            },
          },
        });
      });

      const results = searchRes.data?.results ?? [];

      if (!results.length) {
        logger.warn(`${domain} → no decision-makers found`);
        await sleep(delay);
        continue;
      }

      // Enrich each person to get email + LinkedIn
      for (const r of results.slice(0, maxPerCompany)) {
        const personId = r.person?.person_id;
        if (!personId) continue;

        try {
          const enrichRes = await withRetry(async () => {
            return await client.post('/enrich-person', {
              only_verified_email: false,
              enrich_mobile: false,
              data: { person_id: personId },
            });
          });

          const p = enrichRes.data?.person;
          if (!p) continue;

          const contact = {
            name: p.full_name ?? `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim(),
            title: p.current_job_title ?? '',
            email: p.email?.email ?? null,
            linkedinUrl: p.linkedin_url ?? '',
            domain,
            company: r.company?.name ?? domain,
          };

          allContacts.push(contact);
          logger.success(`${domain} → ${contact.name} (${contact.title})${contact.email ? ' → ' + contact.email : ''}`);
          await sleep(delay);
        } catch (enrichErr) {
          logger.warn(`enrich failed: ${enrichErr?.response?.data?.error ?? enrichErr.message}`);
        }
      }

      await sleep(delay);
    } catch (err) {
      const body = err?.response?.data;
      const msg = body?.error_message ?? body?.message ?? body?.filter_error ?? body?.error ?? JSON.stringify(body) ?? err.message;
      logger.error(`${domain} → Prospeo failed (${err?.response?.status}): ${msg}`);
    }
  }

  logger.success(`Total decision-makers found: ${allContacts.length}`);
  return allContacts;
}