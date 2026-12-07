import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  FileSignature,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { buildWhatsAppLink, formatBRL } from '../lib/format';
import type { PixData } from '../types';

export function LandingPage() {
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();

  // Interactive ROI calculator state
  const [monthlyQuotes, setMonthlyQuotes] = useState(18);
  const [avgTicket, setAvgTicket] = useState(2500);
  const [demoLoading, setDemoLoading] = useState(false);

  // Real Pix Checkout Modal for selling licenses
  const [checkoutPlan, setCheckoutPlan] = useState<{ name: string; amount: number } | null>(null);
  const [checkoutPix, setCheckoutPix] = useState<PixData | null>(null);
  const [checkoutRecipient, setCheckoutRecipient] = useState('');
  const [checkoutWhatsapp, setCheckoutWhatsapp] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);

  // Realistic conversion uplift calculation: +15 percentage points from interactive packages + Pix
  const extraDeals = Math.max(1, Math.round(monthlyQuotes * 0.16));
  const extraRevenue = extraDeals * avgTicket;
  const orderBumpGain = Math.round(extraDeals * avgTicket * 0.18);

  const handleEnterDemo = async () => {
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate('/app');
    } finally {
      setDemoLoading(false);
    }
  };

  const openPixCheckout = async (planId: 'autonomo' | 'fundador' | 'whitelabel', name: string, amount: number) => {
    setCheckoutPlan({ name, amount });
    setCheckoutLoading(true);
    setCopiedPix(false);
    try {
      const res = await api<{
        pix: PixData;
        recipientName?: string;
        whatsapp?: string;
      }>('/api/public/checkout-pix', {
        method: 'POST',
        body: JSON.stringify({ planId }),
      });
      setCheckoutPix(res.pix);
      setCheckoutRecipient(res.recipientName || 'FechaPix');
      setCheckoutWhatsapp(res.whatsapp || '');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const copyBrCode = async () => {
    if (!checkoutPix?.brCode) return;
    await navigator.clipboard.writeText(checkoutPix.brCode);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2500);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 overflow-x-hidden">
      {/* Subtle radial glow */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[540px] w-[860px] rounded-full bg-emerald-500/12 blur-[130px]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/70 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <BrandLogo />
          <nav className="hidden md:flex items-center gap-7 text-sm text-zinc-400">
            <a href="#como-funciona" className="hover:text-white transition">
              Como funciona
            </a>
            <a href="#calculadora" className="hover:text-white transition">
              Calculadora de Lucro
            </a>
            <a href="#planos" className="hover:text-white transition">
              Planos
            </a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm px-4 py-2 transition"
              >
                Ir para o Painel
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/entrar"
                  className="text-sm font-medium text-zinc-300 hover:text-white px-3 py-2 transition"
                >
                  Entrar
                </Link>
                <button
                  onClick={handleEnterDemo}
                  disabled={demoLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm px-4 py-2 transition shadow-lg shadow-emerald-500/20"
                >
                  {demoLoading ? 'Abrindo...' : 'Testar Ao Vivo'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-semibold mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              Feito para quem fecha vendas pelo WhatsApp no Brasil
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight text-white leading-[1.08]">
              Transforme orçamentos no WhatsApp em{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-300 bg-clip-text text-transparent">
                vendas assinadas com Pix na hora
              </span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed">
              Chega de mandar PDF feio e levar vácuo. Monte uma proposta interativa em 60 segundos com
              pacotes selecionáveis, adicionais, assinatura no dedo e QR Code Pix oficial do Banco
              Central.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                onClick={handleEnterDemo}
                disabled={demoLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold px-7 py-3.5 text-base transition shadow-xl shadow-emerald-500/20"
              >
                <Zap className="h-4 w-4 fill-zinc-950" />
                {demoLoading ? 'Entrando no painel...' : 'Explorar Painel Interativo'}
              </button>
              <Link
                to="/p/clinica-lumiere-crescimento"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-white font-semibold px-7 py-3.5 text-base transition"
              >
                <Eye className="h-4 w-4 text-emerald-400" />
                Ver Proposta de Exemplo (Cliente)
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                QR Code Pix EMV real (qualquer banco)
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Alerta quando o cliente abre o link
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Assinatura digital com hash SHA-256
              </span>
            </div>
          </div>

          {/* Interactive Visual Preview Mockup */}
          <div className="mt-14 max-w-5xl mx-auto rounded-3xl border border-zinc-800 bg-zinc-900/60 p-3 sm:p-5 shadow-2xl shadow-black/60">
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950 p-5 sm:p-8 grid lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Proposta Interativa • Mobile-First
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    🔥 Visualizada 5x pelo cliente
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white">
                  Clínica Lumière — Aceleração Comercial + Funil WhatsApp
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                    <p className="text-xs text-zinc-400">Essencial</p>
                    <p className="text-xl font-bold text-white mt-1 tabular-nums">R$ 2.400</p>
                    <p className="text-xs text-zinc-500 mt-1">Meta Ads + 4 criativos/mês</p>
                  </div>
                  <div className="rounded-xl border-2 border-emerald-500 bg-emerald-500/10 p-4 relative">
                    <span className="absolute -top-2.5 right-3 text-[10px] font-bold uppercase bg-emerald-500 text-zinc-950 px-2 py-0.5 rounded-full">
                      Mais Escolhido
                    </span>
                    <p className="text-xs text-emerald-300 font-semibold">Escala Premium</p>
                    <p className="text-xl font-bold text-white mt-1 tabular-nums">R$ 3.800</p>
                    <p className="text-xs text-zinc-300 mt-1">Meta + Google + LP + CRM</p>
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-500/25 bg-zinc-900/70 px-4 py-3 flex items-center justify-between text-xs">
                  <span className="text-zinc-300">
                    + Adicional: Identidade Visual Instagram (Order Bump)
                  </span>
                  <span className="font-bold text-emerald-400">+ R$ 490</span>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-400">Desconto Pix (7% OFF)</span>
                  <span className="text-emerald-400 font-semibold tabular-nums">- R$ 300,30</span>
                </div>
                <div className="flex items-center justify-between border-t border-zinc-800 pt-3">
                  <div>
                    <p className="text-xs text-zinc-400">Sinal para iniciar hoje (50%)</p>
                    <p className="text-2xl font-display font-extrabold text-white tabular-nums">
                      R$ 1.994,85
                    </p>
                  </div>
                  <div className="h-12 w-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <QrCode className="h-6 w-6" />
                  </div>
                </div>
                <Link
                  to="/p/clinica-lumiere-crescimento"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm py-3 transition"
                >
                  Abrir esta proposta ao vivo
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Como Funciona */}
      <section id="como-funciona" className="py-20 border-t border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-white">
              Por que clientes fecham 2x mais rápido no FechaPix
            </h2>
            <p className="mt-3 text-zinc-400">
              Cada tela foi desenhada para eliminar o atrito entre "gostei do orçamento" e o dinheiro
              cair na sua conta.
            </p>
          </div>

          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {[
              {
                icon: TrendingUp,
                title: 'Ancoragem + Order Bumps',
                desc: 'Apresente 2 ou 3 pacotes clicáveis e serviços opcionais. O cliente deixa de perguntar "sim ou não" e passa a escolher "qual opção".',
              },
              {
                icon: FileSignature,
                title: 'Assinatura no Celular + Hash',
                desc: 'O cliente assina com o dedo direto na tela, informa CPF/CNPJ e gera um termo auditável com carimbo de data e hash SHA-256.',
              },
              {
                icon: QrCode,
                title: 'Pix Oficial na Hora do "Sim"',
                desc: 'Assim que o cliente aprova, o QR Code Pix oficial do Banco Central já aparece com o valor exato do sinal preenchido. Zero desculpa.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 hover:border-emerald-500/30 transition"
                >
                  <div className="h-11 w-11 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-400 mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-display font-bold text-white">{f.title}</h3>
                  <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ROI Calculator */}
      <section id="calculadora" className="py-20 border-t border-zinc-900 bg-zinc-900/25">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Calculadora de Retorno
                </span>
                <h2 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold text-white">
                  Quanto dinheiro você deixa na mesa mandando PDF?
                </h2>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-zinc-300">Orçamentos enviados por mês</span>
                    <span className="font-bold text-white tabular-nums">{monthlyQuotes} propostas</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={80}
                    value={monthlyQuotes}
                    onChange={(e) => setMonthlyQuotes(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-zinc-300">Ticket médio do seu serviço</span>
                    <span className="font-bold text-white tabular-nums">{formatBRL(avgTicket)}</span>
                  </div>
                  <input
                    type="range"
                    min={500}
                    max={15000}
                    step={250}
                    value={avgTicket}
                    onChange={(e) => setAvgTicket(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Potencial estimado adicional/mês
              </p>
              <p className="text-3xl sm:text-4xl font-display font-extrabold text-white tabular-nums">
                + {formatBRL(extraRevenue + orderBumpGain)}
              </p>
              <div className="space-y-2 text-xs text-zinc-300 border-t border-emerald-500/20 pt-3">
                <div className="flex justify-between">
                  <span>+{extraDeals} fechamentos extras (follow-up + Pix)</span>
                  <span className="font-semibold text-white tabular-nums">{formatBRL(extraRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Aumento de ticket com Order Bumps</span>
                  <span className="font-semibold text-white tabular-nums">{formatBRL(orderBumpGain)}</span>
                </div>
              </div>
              <Link
                to="/entrar?modo=cadastro"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm py-3 transition"
              >
                Criar Minha Conta Agora
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="planos" className="py-20 border-t border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-white">
              Planos simples. Um único fechamento paga o ano inteiro.
            </h2>
            <p className="mt-3 text-zinc-400">
              Comece grátis agora ou ative a Licença Fundador / White-Label com Pix instantâneo.
            </p>
          </div>

          <div className="mt-12 grid lg:grid-cols-3 gap-6">
            {/* Starter */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-7 flex flex-col">
              <p className="text-sm font-semibold text-zinc-400">Autônomo Mensal</p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-4xl font-display font-extrabold text-white">R$ 97</span>
                <span className="text-sm text-zinc-500">/mês</span>
              </div>
              <p className="mt-2 text-xs text-zinc-400">Para freelancers e prestadores individuais.</p>
              <ul className="mt-6 space-y-2.5 text-sm text-zinc-300 flex-1">
                {[
                  'Propostas interativas ilimitadas',
                  'Templates prontos por nicho',
                  'Assinatura digital + comprovante PDF',
                  'QR Code Pix oficial na sua chave',
                  'Rastreamento de visualizações',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => openPixCheckout('autonomo', 'Plano Autônomo Mensal', 97)}
                className="mt-7 w-full rounded-xl border border-zinc-700 hover:border-emerald-500/50 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold py-3 text-sm transition"
              >
                Ativar via Pix (R$ 97)
              </button>
            </div>

            {/* Fundador Anual */}
            <div className="rounded-2xl border-2 border-emerald-500 bg-gradient-to-b from-emerald-500/12 to-zinc-900/60 p-7 flex flex-col relative shadow-xl shadow-emerald-500/10">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-emerald-500 text-zinc-950 text-xs font-extrabold uppercase tracking-wider">
                Oferta de Lançamento • 57% OFF
              </span>
              <p className="text-sm font-semibold text-emerald-300">Licença Fundador Anual</p>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-display font-extrabold text-white">R$ 497</span>
                <span className="text-sm text-zinc-400">/ano</span>
              </div>
              <p className="mt-2 text-xs text-zinc-300">
                Equivale a R$ 41/mês. Ideal para clínicas, agências e escritórios.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-zinc-200 flex-1">
                {[
                  'Tudo do Plano Mensal ilimitado',
                  'Sua marca e cores próprias (White-Label)',
                  'Order Bumps + Pacotes Good/Better/Best',
                  'Playbook Comercial + Scripts de WhatsApp',
                  'Suporte prioritário na implantação',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => openPixCheckout('fundador', 'Licença Fundador Anual FechaPix', 497)}
                className="mt-7 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-3 text-sm transition shadow-lg shadow-emerald-500/20"
              >
                Garantir Licença no Pix (R$ 497)
              </button>
            </div>

            {/* White-Label Setup */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-7 flex flex-col">
              <p className="text-sm font-semibold text-zinc-400">Setup White-Label + Equipe</p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-4xl font-display font-extrabold text-white">R$ 1.497</span>
                <span className="text-sm text-zinc-500">único</span>
              </div>
              <p className="mt-2 text-xs text-zinc-400">
                Implantação chave-na-mão com seus templates e treinamento comercial.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-zinc-300 flex-1">
                {[
                  'Implantação completa em 48h com sua marca',
                  '5 templates sob medida do seu negócio',
                  'Configuração de Pix + roteiros de WhatsApp',
                  'Treinamento ao vivo para seu time de vendas',
                  '12 meses de acesso Pro incluídos',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => openPixCheckout('whitelabel', 'Setup White-Label FechaPix', 1497)}
                className="mt-7 w-full rounded-xl border border-zinc-700 hover:border-emerald-500/50 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold py-3 text-sm transition"
              >
                Solicitar Setup via Pix (R$ 1.497)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <BrandLogo size="sm" />
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Padrão Pix EMV Banco Central • Assinatura com Hash SHA-256
          </p>
        </div>
      </footer>

      {/* Checkout Pix Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Checkout Pix Instantâneo
                </p>
                <h3 className="text-lg font-display font-bold text-white mt-0.5">
                  {checkoutPlan.name}
                </h3>
              </div>
              <button
                onClick={() => setCheckoutPlan(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-zinc-900/80 border border-zinc-800 p-4 flex items-center justify-between">
              <span className="text-sm text-zinc-400">Valor no Pix</span>
              <span className="text-2xl font-display font-extrabold text-emerald-400 tabular-nums">
                {formatBRL(checkoutPlan.amount)}
              </span>
            </div>

            {checkoutLoading ? (
              <div className="py-12 text-center text-sm text-zinc-400">Gerando QR Code Pix oficial...</div>
            ) : checkoutPix?.qrDataUrl ? (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-4 w-56 mx-auto">
                  <img
                    src={checkoutPix.qrDataUrl}
                    alt="QR Code Pix"
                    className="w-full h-auto rounded-lg"
                  />
                </div>
                <button
                  onClick={copyBrCode}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm py-3 transition"
                >
                  {copiedPix ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedPix ? 'Código Pix Copiado!' : 'Copiar Pix Copia e Cola'}
                </button>
                <a
                  href={buildWhatsAppLink(
                    checkoutWhatsapp,
                    `Olá! Acabei de realizar o Pix de ${formatBRL(checkoutPlan.amount)} referente ao ${checkoutPlan.name} no FechaPix. Segue o comprovante para liberação da conta!`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-semibold text-xs py-2.5 transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  Já fiz o Pix — Enviar Comprovante no WhatsApp
                </a>
                <p className="text-[11px] text-center text-zinc-500">
                  Recebedor: <span className="text-zinc-300 font-medium">{checkoutRecipient}</span> •
                  Padrão oficial Pix EMV do Banco Central.
                </p>
              </div>
            ) : null}

            <div className="pt-2 border-t border-zinc-800 flex justify-between items-center text-xs">
              <span className="text-zinc-400">Quer testar grátis primeiro?</span>
              <Link
                to="/entrar?modo=cadastro"
                onClick={() => setCheckoutPlan(null)}
                className="text-emerald-400 font-semibold hover:underline"
              >
                Criar conta grátis →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
