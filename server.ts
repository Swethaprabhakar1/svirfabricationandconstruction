import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const DEDUPE_TTL_MS = 5 * 60 * 1000;

const PHONE_REGEX = /^[+]?[0-9\s\-()]{10,20}$/;
const REF_ID_REGEX = /^[a-zA-Z0-9_-]{6,64}$/;

const enquirySchema = z.object({
  referenceId: z.string().trim().regex(REF_ID_REGEX).optional(),
  idempotencyKey: z.string().trim().max(128).optional().default(''),
  startedAt: z.string().trim().max(32).optional().default(''),
  website: z.string().optional().default(''),
  fullName: z.string().trim().min(2, 'Please enter your name.').max(100),
  phone: z
    .string()
    .trim()
    .min(10, 'Please enter a valid mobile number.')
    .max(20)
    .regex(PHONE_REGEX, 'Use only digits, spaces, +, -, or parentheses.')
    .refine((val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 15;
    }, 'Please enter a valid 10 to 15 digit mobile number.'),
  projectLocation: z.string().trim().min(2, 'Please enter your location.').max(160),
  serviceRequired: z.string().trim().min(2, 'Please select a service.').max(120),
  projectDescription: z
    .string()
    .trim()
    .min(10, 'Please share a brief description of your project.')
    .max(2000),
});

const ipHits = new Map<string, number[]>();
const recentSubmissions = new Map<string, number>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const existing = (ipHits.get(ip) || []).filter((ts) => ts > windowStart);
  if (existing.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(ip, existing);
    return false;
  }
  existing.push(now);
  ipHits.set(ip, existing);
  if (ipHits.size > 500) {
    for (const [key, timestamps] of ipHits.entries()) {
      const kept = timestamps.filter((ts) => ts > windowStart);
      if (kept.length === 0) ipHits.delete(key);
      else ipHits.set(key, kept);
    }
  }
  return true;
}

function checkAndRecordDuplicate(key: string): boolean {
  const now = Date.now();
  for (const [storedKey, expiresAt] of recentSubmissions.entries()) {
    if (expiresAt <= now) recentSubmissions.delete(storedKey);
  }
  if (recentSubmissions.has(key)) return true;
  recentSubmissions.set(key, now + DEDUPE_TTL_MS);
  return false;
}

function generateServerReferenceId(): string {
  const now = new Date();
  const datePart = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
  return `SVIR-${datePart}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      emailEnabled: false,
      messagingChannels: ['instagram', 'whatsapp'],
    });
  });

  app.post('/api/enquiry', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        referenceId: '',
        message:
          'Too many enquiries submitted. Please wait a few minutes or message us directly on Instagram or WhatsApp.',
      });
      return;
    }

    const parsed = enquirySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      res.status(400).json({
        ok: false,
        referenceId: '',
        message: 'Please fill in all required fields correctly.',
        fieldErrors,
      });
      return;
    }

    const data = parsed.data;
    if (data.website && data.website.trim().length > 0) {
      res.status(400).json({
        ok: false,
        referenceId: '',
        message: 'Submission could not be verified. Please refresh and try again.',
      });
      return;
    }

    if (data.startedAt) {
      const started = Number(data.startedAt);
      if (Number.isFinite(started) && Date.now() - started < 1000) {
        res.status(400).json({
          ok: false,
          referenceId: '',
          message: 'Please review your details before submitting.',
        });
        return;
      }
    }

    const contentHash = crypto
      .createHash('sha256')
      .update(
        `${data.fullName}|${data.phone.replace(/\D/g, '')}|${data.serviceRequired}|${data.projectDescription.slice(0, 120)}`.toLowerCase(),
      )
      .digest('hex');
    const dedupeKey = data.idempotencyKey
      ? `idem:${data.idempotencyKey}`
      : `hash:${contentHash}`;
    if (checkAndRecordDuplicate(dedupeKey)) {
      res.status(409).json({
        ok: false,
        referenceId: data.referenceId || '',
        message: 'This enquiry was already submitted. Please wait a few minutes.',
      });
      return;
    }

    const referenceId = data.referenceId || generateServerReferenceId();
    res.status(200).json({
      ok: true,
      referenceId,
      message: 'Enquiry validated. Send it via Instagram or WhatsApp.',
    });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, message: 'API endpoint not found.' });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' && fs.existsSync(distIndex));

  if (isProd) {
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(
      `SVIR FABRICATION server listening on http://${HOST}:${PORT} (${isProd ? 'production' : 'development'})`,
    );
  });
}

void startServer();
