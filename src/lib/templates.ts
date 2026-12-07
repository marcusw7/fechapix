import type { ProposalAddon, ProposalPackage, TimelineItem } from '../types';

export interface NicheTemplate {
  id: string;
  label: string;
  emoji: string;
  defaultTitle: string;
  summary: string;
  pixDiscount: number;
  depositPercent: number;
  packages: ProposalPackage[];
  addons: ProposalAddon[];
  timeline: TimelineItem[];
  guarantee_text: string;
  terms_text: string;
}

export const NICHE_TEMPLATES: NicheTemplate[] = [
  {
    id: 'agencia',
    label: 'Agência / Tráfego & Social Media',
    emoji: '🚀',
    defaultTitle: 'Aceleração Digital — Tráfego Pago + Conversão no WhatsApp',
    summary:
      'Estruturação completa de campanhas de alta intenção no Meta e Google Ads combinadas com página de conversão e roteiro de vendas no WhatsApp para escalar faturamento com previsibilidade.',
    pixDiscount: 7,
    depositPercent: 50,
    packages: [
      {
        id: 'pkg_start',
        name: 'Essencial Growth',
        badge: '',
        price: 1990,
        description: 'Campanhas ativas com foco em geração diária de leads no WhatsApp.',
        deliverables: [
          'Gestão profissional de Meta Ads',
          '4 criativos estáticos e em vídeo/mês',
          'Script comercial para atendimento rápido',
          'Relatório quinzenal de resultados',
        ],
      },
      {
        id: 'pkg_scale',
        name: 'Escala Comercial',
        badge: 'Mais Escolhido',
        price: 3490,
        description: 'Combo completo de aquisição + landing page + recuperação de leads.',
        deliverables: [
          'Gestão completa Meta Ads + Google Search',
          '10 criativos + roteiros de Reels graváveis em 15 min',
          'Landing Page de alta conversão no ar em 5 dias',
          'Funil de follow-up automático no WhatsApp',
          'Reunião semanal de otimização de ROI',
        ],
      },
      {
        id: 'pkg_dom',
        name: 'Domínio Local VIP',
        badge: 'VIP',
        price: 5500,
        description: 'Operação comercial completa com CRM e treinamento da equipe.',
        deliverables: [
          'Tudo do pacote Escala Comercial',
          'Implantação de CRM + automação 24h',
          'Treinamento de fechamento para vendedores',
          'Prioridade máxima no WhatsApp',
        ],
      },
    ],
    addons: [
      {
        id: 'add_bio',
        name: 'Reforma Completa de Perfil Instagram (Bio + Destaques)',
        price: 490,
        description: 'Posicionamento visual premium entregue em 48h.',
      },
      {
        id: 'add_crm',
        name: 'Setup de Sistema Próprio de Propostas com Pix',
        price: 997,
        description: 'Envie orçamentos interativos com assinatura digital.',
      },
    ],
    timeline: [
      { step: 'Dia 1–2', title: 'Diagnóstico & Oferta', desc: 'Alinhamento de público, promessa e acessos.' },
      { step: 'Dia 3–5', title: 'Produção & Página', desc: 'Criativos, rastreamento e estrutura no ar.' },
      { step: 'Dia 6+', title: 'Escala & Otimização', desc: 'Leads qualificados chegando todos os dias.' },
    ],
    guarantee_text:
      'Garantia de Entrega: toda a estrutura no ar em até 7 dias úteis ou devolvemos 100% do valor do sinal.',
    terms_text:
      '1. O investimento em anúncios é pago diretamente nas plataformas (Meta/Google).\n2. Início imediato após a aprovação e confirmação do sinal via Pix.\n3. Sem multa rescisória abusiva — aviso prévio simples de 15 dias.',
  },
  {
    id: 'clinica',
    label: 'Clínica Estética / Odontologia',
    emoji: '✨',
    defaultTitle: 'Plano de Tratamento Personalizado & Harmonização',
    summary:
      'Protocolo individualizado planejado após avaliação clínica, utilizando insumos premium certificados pela ANVISA com acompanhamento pós-procedimento dedicado.',
    pixDiscount: 8,
    depositPercent: 30,
    packages: [
      {
        id: 'pkg_revitalize',
        name: 'Protocolo Essencial',
        badge: '',
        price: 2200,
        description: 'Foco em naturalidade, rejuvenescimento e resultado imediato.',
        deliverables: [
          'Avaliação 3D e planejamento facial individualizado',
          'Aplicação com insumos importados certificados',
          'Kit home care pós-procedimento',
          'Retorno de acompanhamento em 15 dias',
        ],
      },
      {
        id: 'pkg_signature',
        name: 'Protocolo Signature 360°',
        badge: 'Mais Escolhido',
        price: 4400,
        description: 'Tratamento completo em camadas para efeito duradouro e sofisticado.',
        deliverables: [
          'Tudo do Protocolo Essencial',
          'Bioestimulador de colágeno de alta performance',
          'Sessão de laser / tecnologia complementar',
          'Acompanhamento direto via WhatsApp VIP por 60 dias',
        ],
      },
    ],
    addons: [
      {
        id: 'add_skin',
        name: 'Sessão Extra de Skinbooster / Hidratação Profunda',
        price: 680,
        description: 'Luminosidade intensa combinada no mesmo dia.',
      },
    ],
    timeline: [
      { step: 'Hoje', title: 'Reserva da Agenda', desc: 'Sinal de 30% no Pix garante horários e insumos.' },
      { step: 'Dia do Procedimento', title: 'Execução Confortável', desc: 'Atendimento exclusivo com anestesia tópica.' },
      { step: '15 Dias', title: 'Revisão & Fotos', desc: 'Avaliação de resultados e refinamento.' },
    ],
    guarantee_text:
      'Produtos 100% originais com selo de rastreabilidade aberto na frente do paciente.',
    terms_text:
      'O sinal via Pix garante a reserva do horário e dos insumos exclusivos. Reagendamentos com 24h de antecedência sem custo.',
  },
  {
    id: 'tech',
    label: 'Software / Site / Automação & IA',
    emoji: '⚡',
    defaultTitle: 'Implantação de Sistema Web + Automação Comercial Pix',
    summary:
      'Desenvolvimento e entrega chave-na-mão de plataforma web responsiva de alta velocidade, personalizada com a identidade da sua empresa e foco total em conversão de vendas.',
    pixDiscount: 5,
    depositPercent: 50,
    packages: [
      {
        id: 'pkg_lp',
        name: 'Landing Page + Funil',
        badge: '',
        price: 1800,
        description: 'Página ultra-rápida otimizada para celular e Google/Meta Ads.',
        deliverables: [
          'Design exclusivo sob medida para sua marca',
          'Integração direta com WhatsApp e Pixel/Analytics',
          'Hospedagem configurada com SSL + domínio',
          'Entrega expressa em até 5 dias úteis',
        ],
      },
      {
        id: 'pkg_sys',
        name: 'Sistema Completo White-Label',
        badge: 'Mais Escolhido',
        price: 3900,
        description: 'Plataforma completa com painel administrativo, propostas e Pix automático.',
        deliverables: [
          'Sistema web completo com sua marca e domínio',
          'Painel de gestão de clientes e métricas',
          'Assinatura digital + geração automática de QR Code Pix',
          'Treinamento gravado + 30 dias de suporte prioritário',
        ],
      },
    ],
    addons: [
      {
        id: 'add_bot',
        name: 'Automação de Atendimento Inicial no WhatsApp',
        price: 890,
        description: 'Qualificação automática 24h com envio do link da proposta.',
      },
    ],
    timeline: [
      { step: 'Dia 1', title: 'Briefing & Acessos', desc: 'Logo, paleta, textos e chave Pix.' },
      { step: 'Dia 2–5', title: 'Desenvolvimento', desc: 'Construção, testes mobile e validação.' },
      { step: 'Dia 6', title: 'Go-Live & Treinamento', desc: 'Publicação oficial e entrega das credenciais.' },
    ],
    guarantee_text: '30 dias de garantia técnica para ajustes e suporte rápido no WhatsApp.',
    terms_text: '50% de sinal no Pix para início imediato e 50% na entrega homologada.',
  },
  {
    id: 'arquitetura',
    label: 'Arquitetura / Marcenaria / Reformas',
    emoji: '🏛️',
    defaultTitle: 'Projeto Arquitetônico & Interiores Sob Medida',
    summary:
      'Transformação completa dos ambientes unindo estética atemporal, funcionalidade diária e detalhamento técnico preciso para evitar desperdícios na obra.',
    pixDiscount: 6,
    depositPercent: 40,
    packages: [
      {
        id: 'pkg_consult',
        name: 'Consultoria + Layout 3D',
        badge: '',
        price: 2900,
        description: 'Estudo de layout inteligente com imagens realistas e lista de compras.',
        deliverables: [
          'Planta de layout otimizada',
          'Imagens 3D foto-realistas dos ambientes',
          'Lista de mobiliário, cores e iluminação',
        ],
      },
      {
        id: 'pkg_exec',
        name: 'Projeto Executivo Completo',
        badge: 'Mais Escolhido',
        price: 6800,
        description: 'Do conceito 3D ao caderno técnico completo pronto para marcenaria e obra.',
        deliverables: [
          'Tudo da Consultoria + 3D',
          'Detalhamento completo de marcenaria sob medida',
          'Projeto luminotécnico, elétrica e hidráulica',
          '2 visitas técnicas de acompanhamento em obra',
        ],
      },
    ],
    addons: [
      {
        id: 'add_tour',
        name: 'Vídeo Tour 3D Cinematográfico do Ambiente',
        price: 950,
        description: 'Passeio virtual em vídeo para visualizar cada detalhe antes da obra.',
      },
    ],
    timeline: [
      { step: 'Semana 1', title: 'Levantamento & Briefing', desc: 'Medição técnica e referências de estilo.' },
      { step: 'Semana 2–3', title: 'Estudo 3D', desc: 'Apresentação visual e ajustes finos.' },
      { step: 'Semana 4', title: 'Caderno Executivo', desc: 'Entrega de todas as pranchas para execução.' },
    ],
    guarantee_text: 'Revisões incluídas na etapa de 3D até aprovação integral do conceito.',
    terms_text: 'Sinal de 40% via Pix na assinatura para reserva na agenda do escritório.',
  },
  {
    id: 'eventos',
    label: 'Fotografia / Vídeo / Eventos',
    emoji: '🎬',
    defaultTitle: 'Cobertura Audiovisual Editorial & Filme 4K',
    summary:
      'Captação autoral com olhar cinematográfico, entrega ágil de prévia para redes sociais e backup triplo de segurança.',
    pixDiscount: 5,
    depositPercent: 30,
    packages: [
      {
        id: 'pkg_foto',
        name: 'Fotografia Editorial',
        badge: '',
        price: 3200,
        description: 'Cobertura fotográfica completa com tratamento de cor autoral.',
        deliverables: [
          'Cobertura completa por até 8 horas',
          'Mínimo de 500 fotos tratadas em alta resolução',
          'Prévia expressa com 25 fotos em 24 horas',
        ],
      },
      {
        id: 'pkg_cine',
        name: 'Foto + Filme 4K + Drone',
        badge: 'Mais Escolhido',
        price: 5900,
        description: 'Experiência audiovisual completa com equipe dedicada e imagens aéreas.',
        deliverables: [
          'Tudo do pacote Fotografia Editorial',
          'Filme Highlight (5 min) + Reels vertical editado',
          'Captação aérea com Drone 4K',
          'Galeria online vitalícia para convidados',
        ],
      },
    ],
    addons: [
      {
        id: 'add_same_day',
        name: 'Edição Same-Day (Reels pronto ainda no evento)',
        price: 850,
        description: 'Vídeo vertical pronto para postar no mesmo dia.',
      },
    ],
    timeline: [
      { step: 'Hoje', title: 'Bloqueio Exclusivo da Data', desc: 'Data reservada automaticamente no pagamento do sinal.' },
      { step: '24h Pós', title: 'Prévia Expressa', desc: 'Primeiras imagens prontas para compartilhar.' },
      { step: '20 Dias', title: 'Entrega Final', desc: 'Galeria completa + filmes em 4K.' },
    ],
    guarantee_text: 'Equipamentos redundantes + backup triplo imediato no local do evento.',
    terms_text: 'A data somente é bloqueada após assinatura eletrônica e confirmação do sinal de 30% no Pix.',
  },
  {
    id: 'solar',
    label: 'Energia Solar / Serviços Técnicos',
    emoji: '☀️',
    defaultTitle: 'Projeto & Instalação Turn-Key de Energia Solar Fotovoltaica',
    summary:
      'Reduza em até 92% a sua conta de energia com módulos Tier-1, homologação completa na concessionária e monitoramento pelo celular.',
    pixDiscount: 5,
    depositPercent: 30,
    packages: [
      {
        id: 'pkg_res',
        name: 'Kit Residencial 600 kWh/mês',
        badge: 'Mais Escolhido',
        price: 16900,
        description: 'Economia estimada de R$ 580/mês — retorno em cerca de 2,5 anos.',
        deliverables: [
          'Módulos monocristalinos Tier-1 (25 anos garantia eficiência)',
          'Inversor com monitoramento Wi-Fi em tempo real',
          'Projeto de engenharia + ART + homologação concessionária',
          'Instalação completa com equipe própria certificada NR-10/NR-35',
        ],
      },
      {
        id: 'pkg_com',
        name: 'Kit Comercial 1.200 kWh/mês',
        badge: 'Alto Retorno',
        price: 29800,
        description: 'Ideal para comércios, clínicas e residências de alto consumo.',
        deliverables: [
          'Dobro de geração com microinversores de alta eficiência',
          'Seguro contra danos elétricos no primeiro ano',
          'Homologação prioritária + suporte técnico dedicado',
        ],
      },
    ],
    addons: [
      {
        id: 'add_manut',
        name: 'Plano de Limpeza & Inspeção Preventiva (2 anos)',
        price: 980,
        description: 'Mantém a geração sempre no pico máximo.',
      },
    ],
    timeline: [
      { step: 'Dia 1–3', title: 'Vistoria & Projeto', desc: 'Engenharia e protocolo na concessionária.' },
      { step: 'Dia 7–10', title: 'Instalação Limpa', desc: 'Montagem rápida em 1 a 2 dias úteis.' },
      { step: 'Dia 15–20', title: 'Troca do Medidor', desc: 'Sistema gerando economia todos os dias.' },
    ],
    guarantee_text: 'Garantia de 25 anos de eficiência nos painéis e 5 anos de garantia na instalação.',
    terms_text: 'Sinal de 30% no Pix para faturamento imediato do kit e agendamento da equipe técnica.',
  },
];
