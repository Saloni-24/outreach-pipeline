// src/stages/4-brevo.js
// Stage 4: Send personalized outreach emails via Brevo (formerly Sendinblue).
//
// Brevo API docs: https://developers.brevo.com
// Auth: api-key header
// Endpoint: POST /v3/smtp/email  (transactional send)

import axios from 'axios';
import { logger } from '../utils/logger.js';
import { withRetry, sleep } from '../utils/rateLimiter.js';
import { buildOutreachEmail } from '../email-templates.js';
import { preFlightCheck } from '../utils/checkpoint.js';

const BASE_URL = 'https://api.brevo.com/v3';

/**
 * Send personalized outreach emails to all resolved contacts.
 *
 * @param {Array<{ name, title, email, company, domain }>} contacts
 * @returns {Promise<{ sent: number, failed: number, results: Array }>}
 */
export async function sendOutreach(contacts) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey || apiKey.includes('your_')) {
    throw new Error('BREVO_API_KEY is not set. Check your .env file.');
  }

  const senderName  = process.env.SENDER_NAME  ?? 'Outreach Pipeline';
  const senderEmail = process.env.SENDER_EMAIL ?? '';

  if (!senderEmail || senderEmail.includes('your_')) {
    throw new Error('SENDER_EMAIL is not set. Check your .env file.');
  }

  const delay = parseInt(process.env.API_DELAY_MS ?? '1200', 10);

  // Build one sample email to show subject in checkpoint
  const sample = buildOutreachEmail(contacts[0]);

  // ── Safety checkpoint ─────────────────────────────────────────────────────
  const confirmed = preFlightCheck(contacts, sample.subject);
  if (!confirmed) {
    logger.warn('Send aborted by user at safety checkpoint.');
    return { sent: 0, failed: 0, results: [], aborted: true };
  }

  const client = axios.create({
    baseURL: BASE_URL,
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
    },
    timeout: 15000,
  });

  logger.info(`Brevo → sending ${contacts.length} personalized emails`);
  let sent = 0, failed = 0;
  const results = [];

  for (const contact of contacts) {
    const { subject, htmlContent, textContent } = buildOutreachEmail(contact);

    try {
      const response = await withRetry(async () => {
        return await client.post('/smtp/email', {
          sender: { name: senderName, email: senderEmail },
          to: [{ email: contact.email, name: contact.name }],
          subject,
          htmlContent,
          textContent,
          // Brevo allows tagging for analytics
          tags: ['outreach-pipeline', contact.domain ?? 'unknown'],
          headers: {
            // Enables reply tracking in Brevo dashboard
            'X-Mailin-custom': `pipeline_contact_${encodeURIComponent(contact.email)}`,
          },
        });
      });

      const messageId = response.data?.messageId ?? 'sent';
      logger.success(`Sent → ${contact.email} (${contact.name} @ ${contact.company})`);
      logger.data('messageId', messageId);
      sent++;
      results.push({ ...contact, status: 'sent', messageId });

      await sleep(delay);
    } catch (err) {
      const errMsg = err?.response?.data?.message ?? err.message;
      logger.error(`Failed → ${contact.email}: ${errMsg}`);
      failed++;
      results.push({ ...contact, status: 'failed', error: errMsg });
    }
  }

  return { sent, failed, results };
}
