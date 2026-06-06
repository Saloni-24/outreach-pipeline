// src/utils/rateLimiter.js
// Delay helper + exponential backoff retry wrapper

import { logger } from './logger.js';

/**
 * Sleep for `ms` milliseconds
 */
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Retry an async function with exponential backoff.
 * @param {Function} fn          — async function to retry
 * @param {number}   maxAttempts — total attempts before throwing
 * @param {number}   baseDelay   — initial delay in ms (doubles each retry)
 */
export async function withRetry(fn, maxAttempts = 3, baseDelay = 1000) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const isRateLimit = err?.response?.status === 429;
      const isServerErr  = err?.response?.status >= 500;
      if (!isRateLimit && !isServerErr) throw err; // don't retry client errors

      if (attempt < maxAttempts) {
        const delay = baseDelay * Math.pow(2, attempt - 1);
        logger.warn(`Attempt ${attempt}/${maxAttempts} failed (${err?.response?.status ?? err.message}). Retrying in ${delay}ms…`);
        await sleep(delay);
      }
    }
  }
  throw lastError;
}
