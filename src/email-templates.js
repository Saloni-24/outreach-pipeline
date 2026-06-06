// src/email-templates.js
// Personalized outreach email templates.
// Each template takes a contact object and returns { subject, html, text }.

/**
 * Main outreach email.
 * Personalized by: first name, company, title
 *
 * @param {{ name, title, company, email, domain }} contact
 * @returns {{ subject: string, htmlContent: string, textContent: string }}
 */
export function buildOutreachEmail(contact) {
  const firstName = getFirstName(contact.name);
  const company = contact.company ?? contact.domain ?? 'your company';

  const subject = `Quick thought for ${company}`;

  const textContent = `Hi ${firstName},

I came across ${company} while researching companies in your space — genuinely impressed by what you're building.

I'm reaching out because we help ${getTitleContext(contact.title)} teams cut the time-to-first-meeting by automating how they identify and connect with the right prospects — without blowing up the marketing budget.

We've seen teams go from manually cobbling together contact lists to having a full outreach pipeline running hands-free in under a week.

Worth a 15-minute call to see if there's a fit? I'm happy to show you exactly how it works for companies your size.

[Your Name]
[Your Company]
[Your Website]

P.S. Happy to send over a short breakdown of results first if that's easier.`;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #2d2d2d; margin: 0; padding: 0; background: #f5f5f5; }
  .wrapper { max-width: 560px; margin: 32px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
  .header { background: #0f172a; padding: 28px 36px; }
  .header-dot { width: 8px; height: 8px; border-radius: 50%; background: #22d3ee; display: inline-block; margin-right: 8px; }
  .header-title { color: #f8fafc; font-size: 13px; letter-spacing: 0.05em; }
  .body { padding: 36px 36px 28px; }
  p { margin: 0 0 18px; font-size: 15px; line-height: 1.7; color: #374151; }
  p:last-of-type { margin-bottom: 0; }
  .highlight { color: #0369a1; font-weight: 500; }
  .cta-box { background: #f0f9ff; border-left: 3px solid #0ea5e9; border-radius: 0 6px 6px 0; padding: 16px 20px; margin: 24px 0; }
  .cta-box p { margin: 0; font-size: 14px; color: #0c4a6e; font-weight: 500; }
  .signature { border-top: 1px solid #e5e7eb; margin-top: 28px; padding-top: 20px; }
  .sig-name { font-weight: 600; font-size: 15px; color: #111827; }
  .sig-details { font-size: 13px; color: #6b7280; margin-top: 4px; }
  .footer { background: #f9fafb; padding: 14px 36px; border-top: 1px solid #e5e7eb; }
  .footer p { font-size: 12px; color: #9ca3af; margin: 0; }
</style>
</head>
<body>
<div class="wrapper">
  <div class="header">
    <span class="header-dot"></span>
    <span class="header-title">Outreach from ${process.env.SENDER_NAME ?? 'Team'}</span>
  </div>
  <div class="body">
    <p>Hi <strong>${firstName}</strong>,</p>

    <p>I came across <span class="highlight">${company}</span> while researching companies in your space — genuinely impressed by what you're building.</p>

    <p>I'm reaching out because we help ${getTitleContext(contact.title)} teams cut the time-to-first-meeting by automating how they identify and connect with the right prospects — without blowing up the marketing budget.</p>

    <p>We've seen teams go from manually cobbling together contact lists to having a full outreach pipeline running hands-free in under a week.</p>

    <div class="cta-box">
      <p>Worth a 15-minute call to see if there's a fit? I can show you exactly how it works for companies like ${company}.</p>
    </div>

    <p>Happy to send over a short results breakdown first if that's easier.</p>

    <div class="signature">
      <div class="sig-name">${process.env.SENDER_NAME ?? '[Your Name]'}</div>
      <div class="sig-details">${process.env.SENDER_EMAIL ?? ''}</div>
    </div>
  </div>
  <div class="footer">
    <p>You're receiving this because you lead ${getTitleContext(contact.title)} at ${company}. Reply STOP to unsubscribe.</p>
  </div>
</div>
</body>
</html>`.trim();

  return { subject, htmlContent, textContent };
}

/** Pull first name from full name */
function getFirstName(fullName) {
  if (!fullName) return 'there';
  return fullName.trim().split(/\s+/)[0];
}

/** Context-aware phrase based on job title */
function getTitleContext(title = '') {
  const t = title.toLowerCase();
  if (t.includes('sales') || t.includes('revenue') || t.includes('growth')) return 'sales and revenue';
  if (t.includes('market')) return 'marketing';
  if (t.includes('engineer') || t.includes('tech') || t.includes('cto'))   return 'engineering and product';
  if (t.includes('founder') || t.includes('ceo') || t.includes('president')) return 'leadership';
  if (t.includes('operat') || t.includes('coo')) return 'operations';
  return 'go-to-market';
}
