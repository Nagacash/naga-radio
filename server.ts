import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return {};
    return JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
  } catch {
    return {};
  }
}

const firebaseConfig = loadFirebaseConfig();
const hasValidProject =
  Boolean(firebaseConfig.projectId) && firebaseConfig.projectId !== 'remixed-project-id';

const adminApp = hasValidProject
  ? getApps().length > 0
    ? getApp()
    : initializeApp({ projectId: firebaseConfig.projectId })
  : null;

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function clamp(raw: unknown, max: number): string {
  return typeof raw === 'string' ? raw.trim().slice(0, max) : '';
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  app.post('/api/notify-submission', async (req: Request, res: Response) => {
    if (!adminApp) {
      res.status(503).json({ sent: false, reason: 'FIREBASE_NOT_CONFIGURED' });
      return;
    }

    const authHeader = req.headers.authorization;
    const token =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';

    if (!token) {
      res.status(401).json({ sent: false, reason: 'UNAUTHORIZED' });
      return;
    }

    let decodedUid = '';
    let decodedEmail = '';
    try {
      const decoded = await getAuth(adminApp).verifyIdToken(token);
      decodedUid = decoded.uid;
      decodedEmail = decoded.email ?? '';
    } catch {
      res.status(401).json({ sent: false, reason: 'INVALID_TOKEN' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const ticketId = clamp(body.ticketId, 64);
    const djName = clamp(body.djName, 120);
    const mixTitle = clamp(body.mixTitle, 200);
    const mixUrl = clamp(body.mixUrl, 500);
    const platform = clamp(body.platform, 32) || 'Mixcloud';
    const genre = clamp(body.genre, 60) || 'ELECTRONIC';
    const duration = clamp(body.duration, 20) || '60:00';
    const notes = clamp(body.notes, 500);
    const senderEmail = clamp(body.senderEmail, 254) || decodedEmail;

    if (!ticketId || !djName || !mixTitle || !mixUrl.startsWith('https://')) {
      res.status(400).json({ sent: false, reason: 'INVALID_PAYLOAD' });
      return;
    }

    const resendApiKey = (process.env.RESEND_API_KEY ?? '').trim();
    if (!resendApiKey) {
      res.status(200).json({ sent: false, reason: 'EMAIL_NOT_CONFIGURED' });
      return;
    }

    const notifyEmail =
      (process.env.SUBMISSION_NOTIFY_EMAIL ?? '').trim() || 'maurice@nagacodex.cloud';
    const fromEmail =
      (process.env.RESEND_FROM_EMAIL ?? '').trim() ||
      'Naga Radio Hub <onboarding@resend.dev>';
    const appUrl = (process.env.APP_URL ?? '').trim();

    const safeTicket = escapeHtml(ticketId);
    const safeDj = escapeHtml(djName);
    const safeTitle = escapeHtml(mixTitle);
    const safeUrl = escapeHtml(mixUrl);
    const safePlatform = escapeHtml(platform);
    const safeGenre = escapeHtml(genre);
    const safeDuration = escapeHtml(duration);
    const safeSender = escapeHtml(senderEmail || decodedUid);
    const safeNotes = escapeHtml(notes || 'No notes provided.');

    const html = `
      <div style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; max-width: 600px; border: 3px solid #121316; background: #FFFDF7; padding: 24px; color: #121316;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: bold; color: #2E6BFF; text-transform: uppercase;">
          NAGA RADIO HUB · NEW MIX SUBMISSION
        </p>
        <h2 style="margin: 0 0 16px; font-size: 20px; text-transform: uppercase;">
          ${safeTitle}
        </h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
          <tr><td style="padding: 6px 0; font-weight: bold;">Ticket ID:</td><td>${safeTicket}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">DJ / Selector:</td><td>${safeDj}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Platform:</td><td>${safePlatform}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Genre / Duration:</td><td>${safeGenre} · ${safeDuration}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Submitted By:</td><td>${safeSender}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Source Link:</td><td><a href="${safeUrl}">${safeUrl}</a></td></tr>
        </table>
        <p style="font-size: 13px; background: #FAF5E8; border: 2px solid #121316; padding: 12px;">
          <strong>Notes:</strong> ${safeNotes}
        </p>
        ${
          appUrl
            ? `<p style="margin-top: 16px;"><a href="${escapeHtml(appUrl)}" style="display: inline-block; padding: 10px 16px; background: #22C58B; color: #121316; font-weight: bold; text-decoration: none; border: 2px solid #121316;">OPEN APPROVAL QUEUE</a></p>`
            : ''
        }
      </div>
    `;

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [notifyEmail],
          subject: `[Naga Mix Submission] ${djName} - ${mixTitle} (${ticketId})`,
          html,
        }),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        let providerMessage = '';
        try {
          const parsed = JSON.parse(errText) as { message?: string };
          providerMessage = typeof parsed.message === 'string' ? parsed.message : '';
        } catch {
          providerMessage = errText.slice(0, 240);
        }

        const isSandboxRestriction =
          response.status === 403 &&
          providerMessage.toLowerCase().includes('only send testing emails');

        console.warn('Resend email delivery skipped:', response.status, providerMessage || errText);
        res.status(200).json({
          sent: false,
          reason: isSandboxRestriction ? 'EMAIL_SANDBOX_RESTRICTION' : 'EMAIL_PROVIDER_ERROR',
          status: response.status,
          message: providerMessage,
        });
        return;
      }

      res.status(200).json({ sent: true, recipient: notifyEmail });
    } catch (err) {
      console.warn('Email notification request could not complete:', err);
      res.status(200).json({ sent: false, reason: 'EMAIL_NETWORK_ERROR' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Naga Radio Hub server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
