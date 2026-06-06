// src/stages/1-ocean.js
// Stage 1: Find lookalike companies using Ocean.io v3 API.
//
// Docs: https://docs.ocean.io/search/searchCompaniesV3
// Auth: X-Api-Token header
// Endpoint: POST /v3/search/companies

import axios from 'axios';
import { logger } from '../utils/logger.js';
import { withRetry, sleep } from '../utils/rateLimiter.js';

const BASE_URL = 'https://api.ocean.io';

export async function findLookalikes(seedDomain) {
  const apiKey = process.env.OCEAN_API_KEY;
  if (!apiKey || apiKey.includes('your_')) {
    throw new Error('OCEAN_API_KEY is not set. Check your .env file.');
  }

  const maxResults = parseInt(process.env.MAX_LOOKALIKES ?? '10', 10);
  logger.info(`Ocean.io → finding up to ${maxResults} lookalikes for: ${seedDomain}`);

  const client = axios.create({
    baseURL: BASE_URL,
    headers: {
      'X-Api-Token': apiKey,
      'Content-Type': 'application/json',
    },
    timeout: 20000,
  });

  const response = await withRetry(async () => {
    return await client.post('/v3/search/companies', {
      companiesFilters: {
        lookalikeDomains: [seedDomain],
      },
      size: maxResults,
      fields: ['domain', 'name'],
    });
  });

  // Response: { companies: [{ company: { domain, name }, relevance }] }
  const raw = response.data?.companies ?? [];

  if (!raw.length) {
    logger.warn('Ocean.io returned 0 lookalikes. Verify your seed domain and API key.');
    return [];
  }

  const domains = raw
    .map((c) => c.company?.domain ?? c.domain)
    .filter(Boolean)
    .map((d) => d.replace(/^https?:\/\//, '').replace(/\/$/, '').toLowerCase())
    .filter((d) => d !== seedDomain.toLowerCase())
    .filter((d, i, arr) => arr.indexOf(d) === i)
    .slice(0, maxResults);

  logger.success(`Found ${domains.length} lookalike companies`);
  domains.forEach((d) => logger.data('company', d));

  await sleep(parseInt(process.env.API_DELAY_MS ?? '1200', 10));
  return domains;
}