// dashboard.js — Express + WebSocket server for the pipeline dashboard
// Run with: node dashboard.js
// Then open: http://localhost:3000

import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

// Store connected clients
const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  ws.on('close', () => clients.delete(ws));
});

// Broadcast to all connected clients
function broadcast(data) {
  const msg = JSON.stringify(data);
  clients.forEach(ws => {
    if (ws.readyState === 1) ws.send(msg);
  });
}

// Override console to broadcast logs
function patchLogger(logger) {
  const original = {};
  ['info', 'success', 'warn', 'error', 'step', 'data', 'divider', 'blank'].forEach(method => {
    original[method] = logger[method].bind(logger);
    logger[method] = (...args) => {
      original[method](...args);
      const text = args.join(' ');
      const type = method;
      broadcast({ type: 'log', level: type, text, ts: new Date().toISOString() });
    };
  });
}

// Pipeline runner endpoint
app.post('/api/run', async (req, res) => {
  const { domain } = req.body;
  if (!domain) return res.status(400).json({ error: 'domain required' });

  res.json({ ok: true, message: 'Pipeline started' });

  // Run pipeline asynchronously
  runPipeline(domain);
});

async function runPipeline(seedDomain) {
  broadcast({ type: 'start', domain: seedDomain });

  try {
    const { logger } = await import('./src/utils/logger.js');
    patchLogger(logger);

    const { findLookalikes } = await import('./src/stages/1-ocean.js');
    const { findDecisionMakers } = await import('./src/stages/2-prospeo.js');
    const { resolveEmails } = await import('./src/stages/3-eazyreach.js');
    const { sendOutreach } = await import('./src/stages/4-brevo.js');

    broadcast({ type: 'stage', stage: 1, label: 'Ocean.io — Finding lookalike companies' });
    const domains = await findLookalikes(seedDomain);
    broadcast({ type: 'stage1_done', domains });

    if (!domains.length) {
      broadcast({ type: 'error', message: 'No lookalike companies found' });
      return;
    }

    broadcast({ type: 'stage', stage: 2, label: 'Prospeo — Finding decision-makers' });
    const contacts = await findDecisionMakers(domains);
    broadcast({ type: 'stage2_done', contacts });

    if (!contacts.length) {
      broadcast({ type: 'error', message: 'No decision-makers found' });
      return;
    }

    broadcast({ type: 'stage', stage: 3, label: 'Hunter.io — Resolving email addresses' });
    const resolved = await resolveEmails(contacts);
    broadcast({ type: 'stage3_done', contacts: resolved });

    if (!resolved.length) {
      broadcast({ type: 'error', message: 'No emails resolved' });
      return;
    }

    broadcast({ type: 'stage', stage: 4, label: 'Brevo — Sending outreach emails' });
    // Auto-confirm for dashboard
    process.env.REQUIRE_SEND_CONFIRMATION = 'false';
    const results = await sendOutreach(resolved);
    broadcast({ type: 'stage4_done', results });

    broadcast({
      type: 'complete',
      stats: {
        lookalikes: domains.length,
        contacts: contacts.length,
        resolved: resolved.length,
        sent: results.sent,
        failed: results.failed,
      }
    });

  } catch (err) {
    broadcast({ type: 'error', message: err.message });
  }
}

app.get('/', (req, res) => {
  res.sendFile(join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🚀 Dashboard running at http://localhost:${PORT}\n`);
});