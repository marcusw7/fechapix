import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'fechapix.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    company_name TEXT NOT NULL DEFAULT 'Minha Empresa',
    company_tagline TEXT NOT NULL DEFAULT 'Propostas Comerciais de Alta Conversão',
    document_id TEXT NOT NULL DEFAULT '',
    whatsapp TEXT NOT NULL DEFAULT '',
    pix_key TEXT NOT NULL DEFAULT '',
    pix_city TEXT NOT NULL DEFAULT 'SAO PAULO',
    brand_color TEXT NOT NULL DEFAULT '#10b981',
    plan TEXT NOT NULL DEFAULT 'fundador',
    revenue_goal REAL NOT NULL DEFAULT 10000,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS proposals (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    niche TEXT NOT NULL DEFAULT 'servicos',
    client_name TEXT NOT NULL,
    client_company TEXT NOT NULL DEFAULT '',
    client_whatsapp TEXT NOT NULL DEFAULT '',
    client_email TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    packages_json TEXT NOT NULL DEFAULT '[]',
    addons_json TEXT NOT NULL DEFAULT '[]',
    timeline_json TEXT NOT NULL DEFAULT '[]',
    guarantee_text TEXT NOT NULL DEFAULT '',
    terms_text TEXT NOT NULL DEFAULT '',
    pix_discount_percent REAL NOT NULL DEFAULT 5,
    deposit_percent REAL NOT NULL DEFAULT 50,
    valid_until TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'sent',
    selected_package_id TEXT NOT NULL DEFAULT '',
    selected_addons_json TEXT NOT NULL DEFAULT '[]',
    final_amount REAL NOT NULL DEFAULT 0,
    deposit_amount REAL NOT NULL DEFAULT 0,
    views_count INTEGER NOT NULL DEFAULT 0,
    last_viewed_at TEXT,
    signed_at TEXT,
    signer_name TEXT,
    signer_document TEXT,
    signature_data_url TEXT,
    signature_hash TEXT,
    paid_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS proposal_events (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    label TEXT NOT NULL,
    meta_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS playbook_leads (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    business_name TEXT NOT NULL,
    niche TEXT NOT NULL,
    contact_name TEXT NOT NULL DEFAULT '',
    whatsapp TEXT NOT NULL DEFAULT '',
    offer_type TEXT NOT NULL DEFAULT 'Setup White-Label + Licença',
    ticket REAL NOT NULL DEFAULT 997,
    stage TEXT NOT NULL DEFAULT 'prospected',
    day_target INTEGER NOT NULL DEFAULT 1,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_proposals_user ON proposals(user_id);
  CREATE INDEX IF NOT EXISTS idx_proposals_slug ON proposals(slug);
  CREATE INDEX IF NOT EXISTS idx_events_proposal ON proposal_events(proposal_id);
  CREATE INDEX IF NOT EXISTS idx_playbook_user ON playbook_leads(user_id);
`);

function hashSeedPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function daysFromNow(days) {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString();
}

function hoursAgo(hours) {
  const d = new Date(Date.now() - hours * 3600000);
  return d.toISOString();
}

export function seedDemoData() {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@fechapix.com.br');
  if (existing) return;

  const userId = 'usr_demo_fechapix';
  db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, company_name, company_tagline,
      document_id, whatsapp, pix_key, pix_city, brand_color, plan, revenue_goal
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    'Lucas Andrade',
    'demo@fechapix.com.br',
    hashSeedPassword('demo123'),
    'Andrade Digital & Growth',
    'Sistemas Comerciais, Tráfego Pago e Experiência de Vendas',
    '48.219.830/0001-42',
    '5511998765432',
    'demo@fechapix.com.br',
    'SAO PAULO',
    '#10b981',
    'fundador',
    10000
  );

  const demoProposals = [
    {
      id: 'prop_demo_1',
      slug: 'clinica-lumiere-crescimento',
      title: 'Aceleração Comercial + Funil WhatsApp & Anúncios',
      niche: 'agencia',
      client_name: 'Dra. Camila Nogueira',
      client_company: 'Clínica Lumière Estética Avançada',
      client_whatsapp: '5511987654321',
      client_email: 'camila@clinicalumiere.com.br',
      summary:
        'Estruturação completa de captação qualificada para harmonização facial e bioestimuladores, com campanhas Meta/Google Ads, página de agendamento e roteiro de fechamento no WhatsApp.',
      packages: [
        {
          id: 'pkg_essencial',
          name: 'Essencial',
          badge: '',
          price: 2400,
          description: 'Ideal para destravar agendamentos recorrentes no primeiro mês.',
          deliverables: [
            'Gestão de Meta Ads (Instagram e Facebook)',
            '4 criativos de alta conversão por mês',
            'Script de atendimento no WhatsApp',
            'Relatório semanal de leads e agendamentos',
          ],
        },
        {
          id: 'pkg_pro',
          name: 'Escala Premium',
          badge: 'Mais Escolhido',
          price: 3800,
          description: 'Estrutura completa para lotar agenda com pacientes de alto ticket.',
          deliverables: [
            'Gestão completa Meta Ads + Google Search',
            '10 criativos + roteiros de Reels para a doutora',
            'Landing Page exclusiva com botão direto para WhatsApp',
            'CRM de follow-up + recuperação de orçamentos perdidos',
            'Reunião quinzenal de otimização de vendas',
          ],
        },
        {
          id: 'pkg_vip',
          name: 'Domínio Regional',
          badge: 'VIP',
          price: 5900,
          description: 'Acompanhamento próximo, produção audiovisual e automação total.',
          deliverables: [
            'Tudo do pacote Escala Premium',
            'Automação de qualificação 24h no WhatsApp',
            'Treinamento comercial para recepcionista/secretária',
            'Dashboard financeiro em tempo real',
          ],
        },
      ],
      addons: [
        {
          id: 'add_lp',
          name: 'Identidade Visual para Destaques e Bio do Instagram',
          price: 490,
          description: 'Reposicionamento visual premium entregue em 48h.',
        },
        {
          id: 'add_treino',
          name: 'Workshop Presencial/Online de Fechamento para Equipe',
          price: 750,
          description: 'Sessão prática de 2h com roteiros anti-objeção.',
        },
      ],
      timeline: [
        { step: 'Dia 1–2', title: 'Onboarding & Diagnóstico', desc: 'Acesso às contas, definição de procedimentos foco e oferta.' },
        { step: 'Dia 3–5', title: 'Produção & Infraestrutura', desc: 'Landing page, rastreamento de conversão e criativos validados.' },
        { step: 'Dia 6–7', title: 'Campanhas no Ar', desc: 'Primeiros leads chegando no WhatsApp com roteiro pronto.' },
      ],
      guarantee_text:
        'Garantia de Transparência: se nos primeiros 15 dias não entregarmos toda a estrutura no ar conforme cronograma, devolvemos 100% do sinal.',
      terms_text:
        '1. O início das atividades ocorre imediatamente após a confirmação do sinal via Pix.\n2. O saldo restante vence em 15 dias corridos.\n3. A verba de mídia (Meta/Google) é paga diretamente nas plataformas pelo contratante.',
      pix_discount_percent: 7,
      deposit_percent: 50,
      valid_until: daysFromNow(3),
      status: 'viewed',
      selected_package_id: 'pkg_pro',
      selected_addons: ['add_lp'],
      final_amount: 3989.7,
      deposit_amount: 1994.85,
      views_count: 5,
      last_viewed_at: hoursAgo(0.4),
      created_at: hoursAgo(28),
    },
    {
      id: 'prop_demo_2',
      slug: 'solar-horizon-site-orcamento',
      title: 'Sistema Web de Orçamento Solar + Automação Pix',
      niche: 'tech',
      client_name: 'Ricardo Mendes',
      client_company: 'Horizon Energia Solar',
      client_whatsapp: '5531999112233',
      client_email: 'ricardo@horizonsolar.com.br',
      summary:
        'Implantação de sistema próprio de propostas interativas com simulação de economia na conta de luz, assinatura digital no celular e cobrança de sinal via Pix.',
      packages: [
        {
          id: 'pkg_setup',
          name: 'Implantação Completa',
          badge: 'Recomendado',
          price: 4200,
          description: 'Sistema no ar com sua marca, domínio e treinamento dos vendedores.',
          deliverables: [
            'Plataforma White-Label com logo e cores da Horizon',
            'Templates de proposta residencial e comercial',
            'Assinatura digital + geração automática de Pix do sinal',
            'Treinamento para até 5 consultores comerciais',
          ],
        },
        {
          id: 'pkg_enterprise',
          name: 'Implantação + Tráfego',
          badge: 'Acelerado',
          price: 6500,
          description: 'Sistema pronto + 30 dias de anúncios focados em telhados acima de R$ 600/mês.',
          deliverables: [
            'Tudo do pacote Implantação Completa',
            'Campanha Google Ads + Meta Ads por 30 dias',
            'Integração de leads direto no WhatsApp comercial',
          ],
        },
      ],
      addons: [
        {
          id: 'add_copy',
          name: 'Cadência de Follow-up 7 Dias no WhatsApp',
          price: 390,
          description: '12 mensagens persuasivas prontas para recuperar indecisos.',
        },
      ],
      timeline: [
        { step: 'Dia 1', title: 'Briefing & Marca', desc: 'Recebimento do logo, chave Pix e tabela de preços.' },
        { step: 'Dia 2–4', title: 'Configuração & Testes', desc: 'Personalização completa e testes de assinatura e Pix.' },
        { step: 'Dia 5', title: 'Entrega & Go-Live', desc: 'Treinamento da equipe e primeiras propostas enviadas.' },
      ],
      guarantee_text: 'Suporte prioritário no WhatsApp por 30 dias após a entrega sem custo adicional.',
      terms_text: 'Pagamento de 50% na aprovação via Pix e 50% na entrega final homologada.',
      pix_discount_percent: 5,
      deposit_percent: 50,
      valid_until: daysFromNow(5),
      status: 'paid',
      selected_package_id: 'pkg_setup',
      selected_addons: ['add_copy'],
      final_amount: 4360.5,
      deposit_amount: 2180.25,
      views_count: 8,
      last_viewed_at: hoursAgo(6),
      signed_at: hoursAgo(8),
      signer_name: 'Ricardo Mendes',
      signer_document: '312.845.920-11',
      signature_hash: '8f4c2b91e7a03d6f5c1a9b4e2d8f0a7c1b3e5d7f9a0c2e4b6d8f1a3c5e7b9d01',
      paid_at: hoursAgo(7),
      created_at: hoursAgo(72),
    },
    {
      id: 'prop_demo_3',
      slug: 'marcenaria-atelier-brand',
      title: 'Reposicionamento Digital + Catálogo Interativo',
      niche: 'arquitetura',
      client_name: 'Fernanda & Thiago',
      client_company: 'Atelier Madeira Nobre',
      client_whatsapp: '5541998887766',
      client_email: 'contato@madeiranobre.com.br',
      summary:
        'Site de alto padrão com portfólio de cozinhas e closets sob medida, captador de briefings qualificados e sistema de propostas com sinal via Pix.',
      packages: [
        {
          id: 'pkg_padrao',
          name: 'Vitrine Sob Medida',
          badge: 'Mais Escolhido',
          price: 3200,
          description: 'Site editorial rápido + gerador de propostas para projetos sob medida.',
          deliverables: [
            'Site responsivo com galeria antes/depois',
            'Formulário inteligente de metragem e orçamento',
            'Configuração do sistema de propostas e contrato rápido',
          ],
        },
      ],
      addons: [],
      timeline: [
        { step: 'Semana 1', title: 'Design & Curadoria', desc: 'Seleção de fotos e estrutura editorial.' },
        { step: 'Semana 2', title: 'Publicação', desc: 'Site no ar + configuração de WhatsApp.' },
      ],
      guarantee_text: 'Revisões ilimitadas de layout até sua aprovação final.',
      terms_text: 'Sinal de 50% via Pix para reserva de agenda e 50% na publicação.',
      pix_discount_percent: 5,
      deposit_percent: 50,
      valid_until: daysFromNow(4),
      status: 'paid',
      selected_package_id: 'pkg_padrao',
      selected_addons: [],
      final_amount: 3040,
      deposit_amount: 1520,
      views_count: 6,
      last_viewed_at: hoursAgo(20),
      signed_at: hoursAgo(24),
      signer_name: 'Fernanda Costa',
      signer_document: '094.221.678-05',
      signature_hash: '3a1b9c7e5d2f4a8c0e6b1d3f5a7c9e2b4d6f8a0c2e4b6d8f0a2c4e6b8d0f2a4c',
      paid_at: hoursAgo(22),
      created_at: hoursAgo(96),
    },
    {
      id: 'prop_demo_4',
      slug: 'dr-rafael-odonto-implantes',
      title: 'Máquina de Pacientes — Implantes & Lentes',
      niche: 'clinica',
      client_name: 'Dr. Rafael Silveira',
      client_company: 'Instituto Silveira Odontologia',
      client_whatsapp: '5511977776655',
      client_email: 'rafael@institutosilveira.com.br',
      summary:
        'Campanha de captação focada em procedimentos de ticket médio acima de R$ 4.500 com apresentação interativa de plano de tratamento.',
      packages: [
        {
          id: 'pkg_odonto',
          name: 'Plano Crescimento',
          badge: 'Recomendado',
          price: 2990,
          description: 'Captação previsível de avaliações particulares todos os dias.',
          deliverables: [
            'Campanhas Google Ads para buscas de alta intenção',
            'Landing Page focada em Implantes e Lentes de Contato',
            'Modelo de orçamento interativo com Pix no consultório',
          ],
        },
      ],
      addons: [],
      timeline: [
        { step: 'Dia 1–3', title: 'Setup Completo', desc: 'Criação da página e campanhas Google.' },
        { step: 'Dia 4–30', title: 'Otimização Diária', desc: 'Acompanhamento de custo por avaliação agendada.' },
      ],
      guarantee_text: 'Sem fidelidade abusiva — cancelamento simples com aviso prévio de 15 dias.',
      terms_text: 'Aprovação eletrônica válida como aceite de prestação de serviços.',
      pix_discount_percent: 5,
      deposit_percent: 50,
      valid_until: daysFromNow(2),
      status: 'approved',
      selected_package_id: 'pkg_odonto',
      selected_addons: [],
      final_amount: 2840.5,
      deposit_amount: 1420.25,
      views_count: 4,
      last_viewed_at: hoursAgo(3),
      signed_at: hoursAgo(2.5),
      signer_name: 'Dr. Rafael Silveira',
      signer_document: '228.510.439-88',
      signature_hash: '7c9e2b4d6f8a0c2e4b6d8f0a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e',
      paid_at: null,
      created_at: hoursAgo(40),
    },
    {
      id: 'prop_demo_5',
      slug: 'studio-aura-casamentos',
      title: 'Cobertura Editorial de Casamento + Filme 4K',
      niche: 'eventos',
      client_name: 'Marina & Pedro',
      client_company: 'Casamento Fazenda Vila Rica',
      client_whatsapp: '5519991234567',
      client_email: 'marina.pedro@gmail.com',
      summary:
        'Registro fotográfico autoral + filme cinematográfico do casamento completo com prévia em 48 horas.',
      packages: [
        {
          id: 'pkg_foto',
          name: 'Foto Editorial',
          badge: '',
          price: 4800,
          description: '2 fotógrafos por até 10 horas + galeria online vitalícia.',
          deliverables: ['2 fotógrafos principais', 'Mínimo 700 fotos tratadas', 'Prévia de 30 fotos em 48h'],
        },
        {
          id: 'pkg_completo',
          name: 'Foto + Filme Cinema',
          badge: 'Mais Escolhido',
          price: 7900,
          description: 'Equipe completa de fotografia e cinema com drone 4K.',
          deliverables: [
            '2 fotógrafos + 2 filmmakers',
            'Filme Highlight (6 min) + Filme Completo',
            'Captação aérea com Drone 4K',
            'Álbum fine art 30x30 em linho',
          ],
        },
      ],
      addons: [
        {
          id: 'add_pre',
          name: 'Ensaio Pré-Wedding ao Pôr do Sol',
          price: 980,
          description: 'Sessão de 3h em locação externa com 80 fotos tratadas.',
        },
      ],
      timeline: [
        { step: 'Reserva', title: 'Bloqueio da Data', desc: 'Data reservada imediatamente após sinal no Pix.' },
        { step: '48h Pós-Evento', title: 'Prévia Expressa', desc: '30 fotos prontas para compartilhar com família.' },
        { step: '30 Dias', title: 'Entrega Final', desc: 'Galeria completa + filmes em 4K.' },
      ],
      guarantee_text: 'Backup triplo em nuvem e equipamentos reserva em todos os eventos.',
      terms_text: 'Reserva garantida mediante pagamento de 30% de sinal via Pix.',
      pix_discount_percent: 6,
      deposit_percent: 30,
      valid_until: daysFromNow(6),
      status: 'sent',
      selected_package_id: 'pkg_completo',
      selected_addons: [],
      final_amount: 7426,
      deposit_amount: 2227.8,
      views_count: 1,
      last_viewed_at: hoursAgo(12),
      created_at: hoursAgo(15),
    },
  ];

  const insertProposal = db.prepare(`
    INSERT INTO proposals (
      id, user_id, slug, title, niche, client_name, client_company,
      client_whatsapp, client_email, summary, packages_json, addons_json,
      timeline_json, guarantee_text, terms_text, pix_discount_percent,
      deposit_percent, valid_until, status, selected_package_id,
      selected_addons_json, final_amount, deposit_amount, views_count,
      last_viewed_at, signed_at, signer_name, signer_document, signature_hash,
      paid_at, created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?
    )
  `);

  const insertEvent = db.prepare(`
    INSERT INTO proposal_events (id, proposal_id, event_type, label, meta_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const p of demoProposals) {
    insertProposal.run(
      p.id,
      userId,
      p.slug,
      p.title,
      p.niche,
      p.client_name,
      p.client_company,
      p.client_whatsapp,
      p.client_email,
      p.summary,
      JSON.stringify(p.packages),
      JSON.stringify(p.addons),
      JSON.stringify(p.timeline),
      p.guarantee_text,
      p.terms_text,
      p.pix_discount_percent,
      p.deposit_percent,
      p.valid_until,
      p.status,
      p.selected_package_id,
      JSON.stringify(p.selected_addons),
      p.final_amount,
      p.deposit_amount,
      p.views_count,
      p.last_viewed_at || null,
      p.signed_at || null,
      p.signer_name || null,
      p.signer_document || null,
      p.signature_hash || null,
      p.paid_at || null,
      p.created_at,
      p.last_viewed_at || p.created_at
    );

    insertEvent.run(
      `ev_${p.id}_1`,
      p.id,
      'created',
      'Proposta criada e link gerado',
      '{}',
      p.created_at
    );
    if (p.views_count > 0) {
      insertEvent.run(
        `ev_${p.id}_2`,
        p.id,
        'viewed',
        `Cliente abriu a proposta (${p.views_count} visualizações)`,
        '{}',
        p.last_viewed_at || p.created_at
      );
    }
    if (p.signed_at) {
      insertEvent.run(
        `ev_${p.id}_3`,
        p.id,
        'signed',
        `Assinada digitalmente por ${p.signer_name}`,
        '{}',
        p.signed_at
      );
    }
    if (p.paid_at) {
      insertEvent.run(
        `ev_${p.id}_4`,
        p.id,
        'paid',
        'Sinal Pix confirmado no painel',
        '{}',
        p.paid_at
      );
    }
  }

  // Seed Playbook R$ 10k em 7 Dias CRM leads
  const demoLeads = [
    {
      id: 'lead_1',
      business_name: 'Clínica Bella Derma',
      niche: 'Estética & Harmonização',
      contact_name: 'Dra. Juliana',
      whatsapp: '5511991112222',
      offer_type: 'Setup White-Label + Licença Anual',
      ticket: 1497,
      stage: 'closed',
      day_target: 1,
      notes: 'Fechou na demo ao vivo vendo o QR Code Pix gerar com o valor do protocolo.',
    },
    {
      id: 'lead_2',
      business_name: 'SolarPrime Engenharia',
      niche: 'Energia Solar',
      contact_name: 'Eng. Marcelo',
      whatsapp: '5531992223333',
      offer_type: 'Setup White-Label + Licença Anual',
      ticket: 1497,
      stage: 'closed',
      day_target: 2,
      notes: 'Equipe de 4 vendedores. Pediu personalização com logo azul.',
    },
    {
      id: 'lead_3',
      business_name: 'Studio K Arquitetura',
      niche: 'Arquitetura & Interiores',
      contact_name: 'Karina Melo',
      whatsapp: '5541993334444',
      offer_type: 'Licença Fundador Anual',
      ticket: 497,
      stage: 'proposal_sent',
      day_target: 3,
      notes: 'Visualizou a proposta 3x hoje. Fazer follow-up às 16h.',
    },
    {
      id: 'lead_4',
      business_name: 'OdontoVitta Implantes',
      niche: 'Odontologia',
      contact_name: 'Dr. Henrique',
      whatsapp: '5511994445555',
      offer_type: 'Setup White-Label + Licença Anual',
      ticket: 1497,
      stage: 'demo_booked',
      day_target: 4,
      notes: 'Reunião rápida de 10 min no Google Meet amanhã às 11h.',
    },
    {
      id: 'lead_5',
      business_name: 'Marcenaria Dom Bosco',
      niche: 'Móveis Planejados',
      contact_name: 'Eduardo',
      whatsapp: '5519995556666',
      offer_type: 'Setup Completo',
      ticket: 997,
      stage: 'contacted',
      day_target: 4,
      notes: 'Respondeu no WhatsApp perguntando se funciona no celular dos vendedores.',
    },
    {
      id: 'lead_6',
      business_name: 'Agência Impulso Local',
      niche: 'Marketing / Social Media',
      contact_name: 'Beatriz',
      whatsapp: '5521996667777',
      offer_type: 'Licença Fundador Anual',
      ticket: 497,
      stage: 'prospected',
      day_target: 5,
      notes: 'Manda 25+ propostas por mês em PDF pelo Canva.',
    },
  ];

  const insertLead = db.prepare(`
    INSERT INTO playbook_leads (
      id, user_id, business_name, niche, contact_name, whatsapp,
      offer_type, ticket, stage, day_target, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const l of demoLeads) {
    insertLead.run(
      l.id,
      userId,
      l.business_name,
      l.niche,
      l.contact_name,
      l.whatsapp,
      l.offer_type,
      l.ticket,
      l.stage,
      l.day_target,
      l.notes
    );
  }
}

seedDemoData();
