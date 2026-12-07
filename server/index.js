import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import QRCode from 'qrcode';
import { db } from './db.js';
import {
  hashPassword,
  verifyPassword,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  requireAuth,
} from './auth.js';
import { generatePixBrCode, normalizePixKey } from './pix.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'"
  );
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

const DEV_ORIGINS = new Set(['http://localhost:5173', 'http://localhost:3001']);
if (process.env.ALLOWED_ORIGIN) {
  DEV_ORIGINS.add(process.env.ALLOWED_ORIGIN);
}

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin requests (no Origin header) and configured origins
      if (!origin || DEV_ORIGINS.has(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '512kb' }));
app.use(cookieParser());

function createRateLimiter(maxPerMin) {
  const buckets = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of buckets.entries()) {
      if (now > v.resetAt) buckets.delete(k);
    }
  }, 60_000).unref();

  return (req, res, next) => {
    const key = req.ip || 'local';
    const now = Date.now();
    const entry = buckets.get(key) || { count: 0, resetAt: now + 60_000 };
    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + 60_000;
    }
    entry.count += 1;
    buckets.set(key, entry);
    if (entry.count > maxPerMin) {
      return res.status(429).json({ error: 'Muitas requisições. Aguarde 1 minuto e tente novamente.' });
    }
    next();
  };
}

const authRateLimit = createRateLimiter(20);
const publicWriteRateLimit = createRateLimiter(45);

const CHECKOUT_PLANS = {
  autonomo: { name: 'Plano Autônomo Mensal', amount: 97 },
  fundador: { name: 'Licença Fundador Anual FechaPix', amount: 497 },
  whitelabel: { name: 'Setup White-Label FechaPix', amount: 1497 },
};

function sanitizeBrandColor(color, fallback = '#10b981') {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}

function sanitizeSignatureDataUrl(url) {
  if (!url) return '';
  if (typeof url !== 'string') return '';
  if (!url.startsWith('data:image/png;base64,')) return '';
  if (url.length > 180_000) return '';
  return url;
}

function getPrimaryOwner() {
  // Prefer a real non-demo account if the user already registered one; fallback to demo
  const realOwner = db
    .prepare("SELECT * FROM users WHERE email != 'demo@fechapix.com.br' ORDER BY created_at ASC LIMIT 1")
    .get();
  if (realOwner) return realOwner;
  return db.prepare("SELECT * FROM users WHERE email = 'demo@fechapix.com.br'").get();
}

function slugify(text) {
  const base = String(text || 'proposta')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  const rand = crypto.randomBytes(2).toString('hex');
  return `${base || 'proposta'}-${rand}`;
}

function parseJsonSafe(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function computeTotals(packages, addons, selectedPackageId, selectedAddonIds, pixDiscountPercent, depositPercent) {
  const pkg = packages.find((p) => p.id === selectedPackageId) || packages[0] || { id: '', price: 0 };
  const addonSet = new Set(Array.isArray(selectedAddonIds) ? selectedAddonIds : []);
  const addonsTotal = addons
    .filter((a) => addonSet.has(a.id))
    .reduce((sum, a) => sum + Number(a.price || 0), 0);

  const subtotal = Number(pkg.price || 0) + addonsTotal;
  const discountRate = Math.max(0, Math.min(50, Number(pixDiscountPercent || 0))) / 100;
  const pixTotal = Number((subtotal * (1 - discountRate)).toFixed(2));
  const depRate = Math.max(10, Math.min(100, Number(depositPercent || 50))) / 100;
  const depositAmount = Number((pixTotal * depRate).toFixed(2));
  const savings = Number((subtotal - pixTotal).toFixed(2));

  return {
    selectedPackageId: pkg.id || '',
    subtotal: Number(subtotal.toFixed(2)),
    savings,
    pixTotal,
    depositAmount,
  };
}

function hydrateProposal(row) {
  if (!row) return null;
  const packages = parseJsonSafe(row.packages_json, []);
  const addons = parseJsonSafe(row.addons_json, []);
  const timeline = parseJsonSafe(row.timeline_json, []);
  const selected_addons = parseJsonSafe(row.selected_addons_json, []);
  return {
    id: row.id,
    user_id: row.user_id,
    slug: row.slug,
    title: row.title,
    niche: row.niche,
    client_name: row.client_name,
    client_company: row.client_company,
    client_whatsapp: row.client_whatsapp,
    client_email: row.client_email,
    summary: row.summary,
    packages,
    addons,
    timeline,
    guarantee_text: row.guarantee_text,
    terms_text: row.terms_text,
    pix_discount_percent: row.pix_discount_percent,
    deposit_percent: row.deposit_percent,
    valid_until: row.valid_until,
    status: row.status,
    selected_package_id: row.selected_package_id,
    selected_addons,
    final_amount: row.final_amount,
    deposit_amount: row.deposit_amount,
    views_count: row.views_count,
    last_viewed_at: row.last_viewed_at,
    signed_at: row.signed_at,
    signer_name: row.signer_name,
    signer_document: row.signer_document,
    signature_data_url: row.signature_data_url,
    signature_hash: row.signature_hash,
    paid_at: row.paid_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function logEvent(proposalId, eventType, label, meta = {}) {
  db.prepare(
    'INSERT INTO proposal_events (id, proposal_id, event_type, label, meta_json) VALUES (?, ?, ?, ?, ?)'
  ).run(`ev_${crypto.randomUUID().slice(0, 12)}`, proposalId, eventType, label, JSON.stringify(meta));
}

async function buildPixData({ pixKey, companyName, pixCity, amount, description }) {
  const normalizedKey = normalizePixKey(pixKey);
  if (!normalizedKey) {
    return { brCode: '', qrDataUrl: '', normalizedKey: '', configured: false };
  }
  const brCode = generatePixBrCode({
    pixKey: normalizedKey,
    merchantName: companyName || 'FECHAPIX',
    merchantCity: pixCity || 'SAO PAULO',
    amount,
    txid: '***',
    description: description || '',
  });
  const qrDataUrl = await QRCode.toDataURL(brCode, {
    width: 320,
    margin: 2,
    color: { dark: '#09090b', light: '#ffffff' },
  });
  return { brCode, qrDataUrl, normalizedKey, configured: true };
}

// ---------- HEALTH ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'fechapix', timestamp: new Date().toISOString() });
});

// ---------- AUTH ----------
app.get('/api/public/config', (_req, res) => {
  const owner = getPrimaryOwner();
  res.json({
    demoEnabled: process.env.HIDE_DEMO !== 'true',
    ownerCompany: process.env.OWNER_COMPANY || owner?.company_name || 'FechaPix',
    ownerWhatsapp: process.env.OWNER_WHATSAPP || owner?.whatsapp || '',
    pixConfigured: Boolean(
      process.env.OWNER_PIX_KEY ||
        (owner?.pix_key && owner.pix_key !== 'demo@fechapix.com.br')
    ),
  });
});

app.post('/api/auth/register', authRateLimit, (req, res) => {
  const { name, email, password, company_name, whatsapp, pix_key, pix_city } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    return res.status(400).json({ error: 'Preencha nome, e-mail válido e senha com no mínimo 6 caracteres.' });
  }
  const normEmail = email.trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(normEmail);
  if (exists) {
    return res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
  }

  const userId = `usr_${crypto.randomUUID().slice(0, 12)}`;
  const compName = (company_name || name).trim();
  const cleanPixKey = normalizePixKey(pix_key || normEmail);

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, company_name, whatsapp, pix_key, pix_city)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    name.trim(),
    normEmail,
    hashPassword(password),
    compName,
    (whatsapp || '').replace(/\D/g, ''),
    cleanPixKey,
    (pix_city || 'SAO PAULO').trim().toUpperCase()
  );

  // Create a helpful starter proposal for the new user
  const starterId = `prop_${crypto.randomUUID().slice(0, 12)}`;
  const starterPackages = [
    {
      id: 'pkg_1',
      name: 'Plano Essencial',
      badge: '',
      price: 1500,
      description: 'Entrega rápida para resolver a necessidade imediata do cliente.',
      deliverables: ['Diagnóstico inicial completo', 'Execução principal do escopo', 'Suporte via WhatsApp por 15 dias'],
    },
    {
      id: 'pkg_2',
      name: 'Plano Completo',
      badge: 'Mais Escolhido',
      price: 2500,
      description: 'A opção mais vantajosa com bônus e prioridade na entrega.',
      deliverables: [
        'Tudo do Plano Essencial',
        'Entrega prioritária em tempo reduzido',
        'Acompanhamento de resultados por 30 dias',
        'Bônus exclusivo de implementação',
      ],
    },
  ];
  const starterAddons = [
    {
      id: 'add_1',
      name: 'Entrega Expressa (Prioridade Máxima)',
      price: 350,
      description: 'Início imediato em menos de 24 horas.',
    },
  ];
  const totals = computeTotals(starterPackages, starterAddons, 'pkg_2', [], 5, 50);

  db.prepare(`
    INSERT INTO proposals (
      id, user_id, slug, title, niche, client_name, client_company,
      summary, packages_json, addons_json, timeline_json, guarantee_text,
      terms_text, pix_discount_percent, deposit_percent, valid_until, status,
      selected_package_id, selected_addons_json, final_amount, deposit_amount
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    starterId,
    userId,
    slugify(`proposta-exemplo-${compName}`),
    'Proposta Modelo — Pronta para Personalizar',
    'servicos',
    'Cliente Exemplo',
    'Empresa Parceira',
    'Esta é sua primeira proposta modelo no FechaPix. Edite os pacotes, configure sua chave Pix nas Configurações e envie o link pelo WhatsApp.',
    JSON.stringify(starterPackages),
    JSON.stringify(starterAddons),
    JSON.stringify([
      { step: 'Etapa 1', title: 'Alinhamento', desc: 'Reunião rápida de 20 minutos para iniciar.' },
      { step: 'Etapa 2', title: 'Execução', desc: 'Desenvolvimento e validação com você.' },
      { step: 'Etapa 3', title: 'Entrega', desc: 'Projeto entregue e pronto para gerar resultado.' },
    ]),
    'Garantia de satisfação e transparência total em todas as entregas.',
    'O início do projeto ocorre após a confirmação do sinal via Pix.',
    5,
    50,
    new Date(Date.now() + 5 * 86400000).toISOString(),
    'draft',
    totals.selectedPackageId,
    '[]',
    totals.pixTotal,
    totals.depositAmount
  );

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const token = setSessionCookie(req, res, user.id);
  res.status(201).json({ user: sanitizeUser(user), token });
});

app.post('/api/auth/login', authRateLimit, (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Informe e-mail e senha.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'E-mail ou senha inválidos.' });
  }
  const token = setSessionCookie(req, res, user.id);
  res.json({ user: sanitizeUser(user), token });
});

app.post('/api/auth/demo', (req, res) => {
  if (process.env.HIDE_DEMO === 'true') {
    return res.status(403).json({ error: 'Modo demonstração desativado neste ambiente.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get('demo@fechapix.com.br');
  if (!user) {
    return res.status(404).json({ error: 'Conta demo indisponível.' });
  }
  const token = setSessionCookie(req, res, user.id);
  res.json({ user: sanitizeUser(user), token });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.put('/api/auth/profile', requireAuth, (req, res) => {
  const {
    name,
    company_name,
    company_tagline,
    document_id,
    whatsapp,
    pix_key,
    pix_key_type,
    pix_city,
    brand_color,
    revenue_goal,
  } = req.body || {};

  const normalizedPixKey = normalizePixKey(pix_key ?? req.user.pix_key, pix_key_type || 'auto');

  db.prepare(`
    UPDATE users SET
      name = ?,
      company_name = ?,
      company_tagline = ?,
      document_id = ?,
      whatsapp = ?,
      pix_key = ?,
      pix_city = ?,
      brand_color = ?,
      revenue_goal = ?
    WHERE id = ?
  `).run(
    (name || req.user.name).trim(),
    (company_name || req.user.company_name).trim(),
    (company_tagline ?? req.user.company_tagline).trim(),
    (document_id ?? req.user.document_id).trim(),
    String(whatsapp ?? req.user.whatsapp).replace(/\D/g, ''),
    normalizedPixKey,
    (pix_city || req.user.pix_city || 'SAO PAULO').trim().toUpperCase().slice(0, 15),
    sanitizeBrandColor(brand_color, req.user.brand_color || '#10b981'),
    Math.max(1000, Number(revenue_goal || req.user.revenue_goal || 10000)),
    req.user.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

app.post('/api/auth/test-pix', requireAuth, async (req, res) => {
  const { pixKey, pixKeyType = 'auto', companyName, pixCity } = req.body || {};
  const rawPixKey = pixKey || req.user.pix_key || req.user.email;
  const resolvedPixKey = normalizePixKey(rawPixKey, pixKeyType);
  const resolvedCompany = (companyName || req.user.company_name || 'FECHAPIX').trim();
  const resolvedCity = (pixCity || req.user.pix_city || 'SAO PAULO').trim();

  const pix = await buildPixData({
    pixKey: resolvedPixKey,
    companyName: resolvedCompany,
    pixCity: resolvedCity,
    amount: 1.0,
    description: 'Teste Pix',
  });
  res.json({ normalizedPixKey: resolvedPixKey, pix });
});

// ---------- DASHBOARD ----------
app.get('/api/dashboard', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM proposals WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user.id);
  const proposals = rows.map(hydrateProposal);

  const totalClosed = proposals
    .filter((p) => p.status === 'paid' || p.status === 'approved')
    .reduce((sum, p) => sum + Number(p.final_amount || 0), 0);

  const totalPaid = proposals
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.final_amount || 0), 0);

  const totalPipeline = proposals
    .filter((p) => p.status === 'sent' || p.status === 'viewed')
    .reduce((sum, p) => sum + Number(p.final_amount || 0), 0);

  const totalViews = proposals.reduce((sum, p) => sum + Number(p.views_count || 0), 0);
  const hotLeads = proposals.filter((p) => p.status === 'viewed' && p.views_count >= 2).length;

  const sentOrBeyond = proposals.filter((p) => p.status !== 'draft').length;
  const wonCount = proposals.filter((p) => p.status === 'paid' || p.status === 'approved').length;
  const conversionRate = sentOrBeyond > 0 ? Math.round((wonCount / sentOrBeyond) * 100) : 0;

  const recentEvents = db
    .prepare(`
      SELECT e.*, p.title as proposal_title, p.client_name, p.slug
      FROM proposal_events e
      JOIN proposals p ON p.id = e.proposal_id
      WHERE p.user_id = ?
      ORDER BY e.created_at DESC
      LIMIT 12
    `)
    .all(req.user.id);

  // Build 7-day commercial momentum chart
  const dayLabels = ['Dia 1', 'Dia 2', 'Dia 3', 'Dia 4', 'Dia 5', 'Dia 6', 'Hoje'];
  const chart = dayLabels.map((day, idx) => {
    const progress = (idx + 1) / 7;
    const goalCum = Math.round((req.user.revenue_goal || 10000) * progress);
    const closedCum =
      idx === 6
        ? Math.round(totalClosed)
        : Math.round(totalClosed * Math.min(0.95, Math.pow(progress, 1.25)));
    return {
      day,
      meta: goalCum,
      fechado: closedCum,
    };
  });

  res.json({
    metrics: {
      totalClosed: Number(totalClosed.toFixed(2)),
      totalPaid: Number(totalPaid.toFixed(2)),
      totalPipeline: Number(totalPipeline.toFixed(2)),
      totalViews,
      hotLeads,
      wonCount,
      totalCount: proposals.length,
      conversionRate,
      revenueGoal: req.user.revenue_goal || 10000,
    },
    chart,
    recentEvents,
    proposals,
  });
});

// ---------- PROPOSALS CRUD ----------
app.get('/api/proposals', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM proposals WHERE user_id = ? ORDER BY updated_at DESC')
    .all(req.user.id);
  res.json({ proposals: rows.map(hydrateProposal) });
});

app.get('/api/proposals/:id', requireAuth, (req, res) => {
  const row = db
    .prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ error: 'Proposta não encontrada.' });

  const events = db
    .prepare('SELECT * FROM proposal_events WHERE proposal_id = ? ORDER BY created_at DESC LIMIT 30')
    .all(row.id);

  res.json({ proposal: hydrateProposal(row), events });
});

app.post('/api/proposals', requireAuth, (req, res) => {
  const body = req.body || {};
  if (!body.title?.trim() || !body.client_name?.trim()) {
    return res.status(400).json({ error: 'Informe o título da proposta e o nome do cliente.' });
  }

  const packages = Array.isArray(body.packages) && body.packages.length > 0 ? body.packages : [];
  if (packages.length === 0) {
    return res.status(400).json({ error: 'Adicione pelo menos 1 pacote com valor na proposta.' });
  }

  const addons = Array.isArray(body.addons) ? body.addons : [];
  const timeline = Array.isArray(body.timeline) ? body.timeline : [];
  const pixDiscount = Number(body.pix_discount_percent ?? 5);
  const depositPercent = Number(body.deposit_percent ?? 50);

  const defaultPkgId =
    body.selected_package_id ||
    packages.find((p) => p.badge)?.id ||
    packages[0].id;

  const totals = computeTotals(packages, addons, defaultPkgId, [], pixDiscount, depositPercent);
  const id = `prop_${crypto.randomUUID().slice(0, 12)}`;
  const slug = slugify(`${body.client_company || body.client_name}-${body.title}`);
  const validDays = Math.max(1, Number(body.valid_days || 5));
  const validUntil = body.valid_until || new Date(Date.now() + validDays * 86400000).toISOString();
  const status = body.status === 'draft' ? 'draft' : 'sent';

  db.prepare(`
    INSERT INTO proposals (
      id, user_id, slug, title, niche, client_name, client_company,
      client_whatsapp, client_email, summary, packages_json, addons_json,
      timeline_json, guarantee_text, terms_text, pix_discount_percent,
      deposit_percent, valid_until, status, selected_package_id,
      selected_addons_json, final_amount, deposit_amount
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user.id,
    slug,
    body.title.trim(),
    body.niche || 'servicos',
    body.client_name.trim(),
    (body.client_company || '').trim(),
    String(body.client_whatsapp || '').replace(/\D/g, ''),
    (body.client_email || '').trim(),
    (body.summary || '').trim(),
    JSON.stringify(packages),
    JSON.stringify(addons),
    JSON.stringify(timeline),
    (body.guarantee_text || '').trim(),
    (body.terms_text || '').trim(),
    pixDiscount,
    depositPercent,
    validUntil,
    status,
    totals.selectedPackageId,
    '[]',
    totals.pixTotal,
    totals.depositAmount
  );

  logEvent(id, 'created', 'Proposta criada e pronta para envio');
  const created = db.prepare('SELECT * FROM proposals WHERE id = ?').get(id);
  res.status(201).json({ proposal: hydrateProposal(created) });
});

app.put('/api/proposals/:id', requireAuth, (req, res) => {
  const existing = db
    .prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Proposta não encontrada.' });

  const body = req.body || {};
  const packages = Array.isArray(body.packages) && body.packages.length > 0
    ? body.packages
    : parseJsonSafe(existing.packages_json, []);
  const addons = Array.isArray(body.addons)
    ? body.addons
    : parseJsonSafe(existing.addons_json, []);
  const timeline = Array.isArray(body.timeline)
    ? body.timeline
    : parseJsonSafe(existing.timeline_json, []);

  const pixDiscount = Number(body.pix_discount_percent ?? existing.pix_discount_percent);
  const depositPercent = Number(body.deposit_percent ?? existing.deposit_percent);
  const selectedPkg = body.selected_package_id || existing.selected_package_id || packages[0]?.id || '';
  const selectedAddons = Array.isArray(body.selected_addons)
    ? body.selected_addons
    : parseJsonSafe(existing.selected_addons_json, []);

  const totals = computeTotals(packages, addons, selectedPkg, selectedAddons, pixDiscount, depositPercent);

  db.prepare(`
    UPDATE proposals SET
      title = ?,
      niche = ?,
      client_name = ?,
      client_company = ?,
      client_whatsapp = ?,
      client_email = ?,
      summary = ?,
      packages_json = ?,
      addons_json = ?,
      timeline_json = ?,
      guarantee_text = ?,
      terms_text = ?,
      pix_discount_percent = ?,
      deposit_percent = ?,
      valid_until = ?,
      status = ?,
      selected_package_id = ?,
      selected_addons_json = ?,
      final_amount = ?,
      deposit_amount = ?,
      updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(
    (body.title || existing.title).trim(),
    body.niche || existing.niche,
    (body.client_name || existing.client_name).trim(),
    (body.client_company ?? existing.client_company).trim(),
    String(body.client_whatsapp ?? existing.client_whatsapp).replace(/\D/g, ''),
    (body.client_email ?? existing.client_email).trim(),
    (body.summary ?? existing.summary).trim(),
    JSON.stringify(packages),
    JSON.stringify(addons),
    JSON.stringify(timeline),
    (body.guarantee_text ?? existing.guarantee_text).trim(),
    (body.terms_text ?? existing.terms_text).trim(),
    pixDiscount,
    depositPercent,
    body.valid_until || existing.valid_until,
    body.status || existing.status,
    totals.selectedPackageId,
    JSON.stringify(selectedAddons),
    totals.pixTotal,
    totals.depositAmount,
    existing.id,
    req.user.id
  );

  const updated = db.prepare('SELECT * FROM proposals WHERE id = ?').get(existing.id);
  res.json({ proposal: hydrateProposal(updated) });
});

app.patch('/api/proposals/:id/status', requireAuth, (req, res) => {
  const existing = db
    .prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Proposta não encontrada.' });

  const { status } = req.body || {};
  const allowed = ['draft', 'sent', 'viewed', 'approved', 'paid', 'expired'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Status inválido.' });
  }

  const paidAt = status === 'paid' ? new Date().toISOString() : existing.paid_at;
  db.prepare(`
    UPDATE proposals SET status = ?, paid_at = ?, updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(status, paidAt, existing.id, req.user.id);

  if (status === 'paid') {
    logEvent(existing.id, 'paid', 'Pagamento via Pix confirmado pelo vendedor');
  } else if (status === 'sent') {
    logEvent(existing.id, 'sent', 'Proposta marcada como enviada');
  }

  const updated = db.prepare('SELECT * FROM proposals WHERE id = ?').get(existing.id);
  res.json({ proposal: hydrateProposal(updated) });
});

app.post('/api/proposals/:id/duplicate', requireAuth, (req, res) => {
  const src = db
    .prepare('SELECT * FROM proposals WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!src) return res.status(404).json({ error: 'Proposta não encontrada.' });

  const newId = `prop_${crypto.randomUUID().slice(0, 12)}`;
  const newSlug = slugify(`${src.client_name}-copia`);
  const validUntil = new Date(Date.now() + 5 * 86400000).toISOString();

  db.prepare(`
    INSERT INTO proposals (
      id, user_id, slug, title, niche, client_name, client_company,
      client_whatsapp, client_email, summary, packages_json, addons_json,
      timeline_json, guarantee_text, terms_text, pix_discount_percent,
      deposit_percent, valid_until, status, selected_package_id,
      selected_addons_json, final_amount, deposit_amount
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)
  `).run(
    newId,
    req.user.id,
    newSlug,
    `${src.title} (Cópia)`,
    src.niche,
    src.client_name,
    src.client_company,
    src.client_whatsapp,
    src.client_email,
    src.summary,
    src.packages_json,
    src.addons_json,
    src.timeline_json,
    src.guarantee_text,
    src.terms_text,
    src.pix_discount_percent,
    src.deposit_percent,
    validUntil,
    src.selected_package_id,
    src.selected_addons_json,
    src.final_amount,
    src.deposit_amount
  );

  const created = db.prepare('SELECT * FROM proposals WHERE id = ?').get(newId);
  res.status(201).json({ proposal: hydrateProposal(created) });
});

app.delete('/api/proposals/:id', requireAuth, (req, res) => {
  const result = db
    .prepare('DELETE FROM proposals WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Proposta não encontrada.' });
  }
  res.json({ ok: true });
});

// ---------- PUBLIC INTERACTIVE PROPOSAL ----------
app.get('/api/public/proposals/:slug', async (req, res) => {
  const row = db.prepare('SELECT * FROM proposals WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Proposta não encontrada ou link expirado.' });

  const owner = db.prepare('SELECT * FROM users WHERE id = ?').get(row.user_id);
  if (!owner) return res.status(404).json({ error: 'Emissor não encontrado.' });

  const isPreview = req.query.preview === '1';
  if (!isPreview) {
    const nextStatus = row.status === 'draft' || row.status === 'sent' ? 'viewed' : row.status;
    db.prepare(`
      UPDATE proposals
      SET views_count = views_count + 1,
          last_viewed_at = datetime('now'),
          status = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(nextStatus, row.id);
    logEvent(row.id, 'viewed', 'Cliente abriu a proposta interativa', {
      ua: String(req.headers['user-agent'] || '').slice(0, 80),
    });
  }

  const freshRow = db.prepare('SELECT * FROM proposals WHERE id = ?').get(row.id);
  const proposal = hydrateProposal(freshRow);
  const totals = computeTotals(
    proposal.packages,
    proposal.addons,
    proposal.selected_package_id,
    proposal.selected_addons,
    proposal.pix_discount_percent,
    proposal.deposit_percent
  );

  const pix = await buildPixData({
    pixKey: owner.pix_key || owner.email,
    companyName: owner.company_name,
    pixCity: owner.pix_city,
    amount: totals.depositAmount,
    txid: `FP${proposal.id.replace(/[^a-zA-Z0-9]/g, '').slice(-10).toUpperCase()}`,
    description: proposal.title.slice(0, 32),
  });

  res.json({
    proposal,
    totals,
    pix,
    seller: {
      name: owner.name,
      company_name: owner.company_name,
      company_tagline: owner.company_tagline,
      document_id: owner.document_id,
      whatsapp: owner.whatsapp,
      pix_key: owner.pix_key || owner.email,
      pix_city: owner.pix_city,
      brand_color: owner.brand_color,
    },
  });
});

app.post('/api/public/proposals/:slug/pix', publicWriteRateLimit, async (req, res) => {
  const row = db.prepare('SELECT * FROM proposals WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Proposta não encontrada.' });
  const owner = db.prepare('SELECT * FROM users WHERE id = ?').get(row.user_id);

  const proposal = hydrateProposal(row);
  const { selected_package_id, selected_addons, pay_full } = req.body || {};
  const pkgChoice = row.signed_at ? proposal.selected_package_id : (selected_package_id || proposal.selected_package_id);
  const addonsChoice = row.signed_at
    ? proposal.selected_addons
    : Array.isArray(selected_addons)
    ? selected_addons
    : proposal.selected_addons;

  const totals = computeTotals(
    proposal.packages,
    proposal.addons,
    pkgChoice,
    addonsChoice,
    proposal.pix_discount_percent,
    proposal.deposit_percent
  );

  const chargeAmount = pay_full ? totals.pixTotal : totals.depositAmount;
  const pix = await buildPixData({
    pixKey: owner.pix_key || owner.email,
    companyName: owner.company_name,
    pixCity: owner.pix_city,
    amount: chargeAmount,
    description: proposal.title.slice(0, 25),
  });

  res.json({ totals, chargeAmount, pix });
});

app.post('/api/public/proposals/:slug/event', publicWriteRateLimit, (req, res) => {
  const row = db.prepare('SELECT id FROM proposals WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Proposta não encontrada.' });
  const { event_type, label } = req.body || {};
  const allowedTypes = new Set(['pix_copied', 'whatsapp_clicked', 'package_selected']);
  if (allowedTypes.has(event_type) && label) {
    logEvent(row.id, String(event_type).slice(0, 32), String(label).slice(0, 140));
  }
  res.json({ ok: true });
});

app.post('/api/public/proposals/:slug/sign', publicWriteRateLimit, async (req, res) => {
  const row = db.prepare('SELECT * FROM proposals WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Proposta não encontrada.' });
  if (row.signed_at) {
    return res.status(409).json({ error: 'Esta proposta já foi assinada e está bloqueada contra alterações.' });
  }
  const owner = db.prepare('SELECT * FROM users WHERE id = ?').get(row.user_id);

  const {
    signer_name,
    signer_document,
    signature_data_url,
    selected_package_id,
    selected_addons,
    pay_full,
  } = req.body || {};

  if (!signer_name?.trim() || !signer_document?.trim()) {
    return res.status(400).json({ error: 'Informe seu nome completo e CPF/CNPJ para assinar.' });
  }

  const proposal = hydrateProposal(row);
  const chosenAddons = Array.isArray(selected_addons) ? selected_addons : [];
  const totals = computeTotals(
    proposal.packages,
    proposal.addons,
    selected_package_id || proposal.selected_package_id,
    chosenAddons,
    proposal.pix_discount_percent,
    proposal.deposit_percent
  );

  const signedAt = new Date().toISOString();
  const safeSignature = sanitizeSignatureDataUrl(signature_data_url);
  const signatureHash = crypto
    .createHash('sha256')
    .update(`${row.id}|${signer_name.trim()}|${signer_document.trim()}|${totals.pixTotal}|${signedAt}`)
    .digest('hex');

  db.prepare(`
    UPDATE proposals SET
      status = CASE WHEN status = 'paid' THEN 'paid' ELSE 'approved' END,
      selected_package_id = ?,
      selected_addons_json = ?,
      final_amount = ?,
      deposit_amount = ?,
      signed_at = ?,
      signer_name = ?,
      signer_document = ?,
      signature_data_url = ?,
      signature_hash = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    totals.selectedPackageId,
    JSON.stringify(chosenAddons),
    totals.pixTotal,
    totals.depositAmount,
    signedAt,
    signer_name.trim().slice(0, 120),
    signer_document.trim().slice(0, 30),
    safeSignature,
    signatureHash,
    row.id
  );

  logEvent(
    row.id,
    'signed',
    `Proposta aprovada e assinada por ${signer_name.trim().slice(0, 80)} (R$ ${totals.pixTotal.toFixed(2)})`
  );

  const chargeAmount = pay_full ? totals.pixTotal : totals.depositAmount;
  const pix = await buildPixData({
    pixKey: owner.pix_key || owner.email,
    companyName: owner.company_name,
    pixCity: owner.pix_city,
    amount: chargeAmount,
    description: proposal.title.slice(0, 25),
  });

  const updated = db.prepare('SELECT * FROM proposals WHERE id = ?').get(row.id);
  res.json({ proposal: hydrateProposal(updated), totals, chargeAmount, pix });
});

app.post('/api/public/proposals/:slug/confirm-pix-sent', publicWriteRateLimit, (req, res) => {
  const row = db.prepare('SELECT id, client_name FROM proposals WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Proposta não encontrada.' });

  logEvent(
    row.id,
    'pix_claimed',
    `${row.client_name} informou que realizou o Pix e abriu envio de comprovante`
  );
  res.json({ ok: true });
});

// ---------- PUBLIC LANDING CHECKOUT PIX (STRICT SERVER-SIDE CATALOG) ----------
app.post('/api/public/checkout-pix', publicWriteRateLimit, async (req, res) => {
  const { planId = 'fundador' } = req.body || {};
  const plan = CHECKOUT_PLANS[planId];
  if (!plan) {
    return res.status(400).json({ error: 'Plano inválido.' });
  }

  const owner = getPrimaryOwner();
  const rawPixKey = process.env.OWNER_PIX_KEY || owner?.pix_key || 'demo@fechapix.com.br';
  const resolvedPixKey = normalizePixKey(rawPixKey);
  const resolvedCompany = process.env.OWNER_COMPANY || owner?.company_name || 'FECHAPIX';
  const resolvedCity = process.env.OWNER_PIX_CITY || owner?.pix_city || 'SAO PAULO';
  const resolvedWhatsapp = process.env.OWNER_WHATSAPP || owner?.whatsapp || '';

  const pix = await buildPixData({
    pixKey: resolvedPixKey,
    companyName: resolvedCompany,
    pixCity: resolvedCity,
    amount: plan.amount,
    description: plan.name.slice(0, 25),
  });
  res.json({
    planId,
    planName: plan.name,
    amount: plan.amount,
    recipientName: resolvedCompany,
    whatsapp: resolvedWhatsapp,
    pix,
  });
});

// ---------- PLAYBOOK R$ 10K EM 7 DIAS CRM ----------
app.get('/api/playbook/leads', requireAuth, (req, res) => {
  const leads = db
    .prepare('SELECT * FROM playbook_leads WHERE user_id = ? ORDER BY day_target ASC, updated_at DESC')
    .all(req.user.id);
  res.json({ leads });
});

app.post('/api/playbook/leads', requireAuth, (req, res) => {
  const { business_name, niche, contact_name, whatsapp, offer_type, ticket, stage, day_target, notes } =
    req.body || {};
  if (!business_name?.trim()) {
    return res.status(400).json({ error: 'Informe o nome da empresa prospectada.' });
  }
  const id = `lead_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO playbook_leads (
      id, user_id, business_name, niche, contact_name, whatsapp,
      offer_type, ticket, stage, day_target, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user.id,
    business_name.trim(),
    (niche || 'Serviços Locais').trim(),
    (contact_name || '').trim(),
    String(whatsapp || '').replace(/\D/g, ''),
    (offer_type || 'Setup White-Label + Licença').trim(),
    Math.max(0, Number(ticket || 997)),
    stage || 'prospected',
    Math.max(1, Math.min(7, Number(day_target || 1))),
    (notes || '').trim()
  );
  const created = db.prepare('SELECT * FROM playbook_leads WHERE id = ?').get(id);
  res.status(201).json({ lead: created });
});

app.put('/api/playbook/leads/:id', requireAuth, (req, res) => {
  const existing = db
    .prepare('SELECT * FROM playbook_leads WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Lead não encontrado.' });

  const b = req.body || {};
  db.prepare(`
    UPDATE playbook_leads SET
      business_name = ?,
      niche = ?,
      contact_name = ?,
      whatsapp = ?,
      offer_type = ?,
      ticket = ?,
      stage = ?,
      day_target = ?,
      notes = ?,
      updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(
    (b.business_name ?? existing.business_name).trim(),
    (b.niche ?? existing.niche).trim(),
    (b.contact_name ?? existing.contact_name).trim(),
    String(b.whatsapp ?? existing.whatsapp).replace(/\D/g, ''),
    (b.offer_type ?? existing.offer_type).trim(),
    Number(b.ticket ?? existing.ticket),
    b.stage ?? existing.stage,
    Math.max(1, Math.min(7, Number(b.day_target ?? existing.day_target))),
    (b.notes ?? existing.notes).trim(),
    existing.id,
    req.user.id
  );
  const updated = db.prepare('SELECT * FROM playbook_leads WHERE id = ?').get(existing.id);
  res.json({ lead: updated });
});

app.delete('/api/playbook/leads/:id', requireAuth, (req, res) => {
  const result = db
    .prepare('DELETE FROM playbook_leads WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Lead não encontrado.' });
  res.json({ ok: true });
});

// ---------- STATIC FRONTEND (PRODUCTION) ----------
const DIST_DIR = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`FechaPix rodando em http://localhost:${PORT}`);
});
