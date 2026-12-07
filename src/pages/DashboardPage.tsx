import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FilePlus2,
  Flame,
  MessageCircle,
  CopyPlus,
  QrCode,
  Trash2,
  TrendingUp,
  Wallet,
  Target,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  STATUS_META,
  buildWhatsAppLink,
  formatBRL,
  formatRelativeTime,
  getPublicProposalUrl,
} from '../lib/format';
import type { DashboardResponse, Proposal, ProposalStatus } from '../types';

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | ProposalStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api<DashboardResponse>('/api/dashboard');
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCopyLink = async (p: Proposal) => {
    await navigator.clipboard.writeText(getPublicProposalUrl(p.slug));
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleMarkPaid = async (p: Proposal) => {
    setBusyId(p.id);
    try {
      await api(`/api/proposals/${p.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'paid' }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (p: Proposal) => {
    setBusyId(p.id);
    try {
      await api(`/api/proposals/${p.id}/duplicate`, { method: 'POST' });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: Proposal) => {
    if (!confirm(`Excluir a proposta "${p.title}"?`)) return;
    setBusyId(p.id);
    try {
      await api(`/api/proposals/${p.id}`, { method: 'DELETE' });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const getWhatsAppHref = (p: Proposal) => {
    const url = getPublicProposalUrl(p.slug);
    const firstName = p.client_name.split(' ')[0];
    const msg =
      p.status === 'viewed'
        ? `Oi ${firstName}, tudo bem? Vi que você deu uma olhada na proposta "${p.title}". Ficou alguma dúvida sobre os pacotes ou sobre o desconto no Pix? Se quiser já reservar sua vaga, o link está aqui: ${url}`
        : `Oi ${firstName}! Preparei sua proposta interativa personalizada para "${p.title}". Você consegue escolher a melhor opção, assinar pelo celular e garantir o desconto no Pix por aqui: ${url}`;
    return buildWhatsAppLink(p.client_whatsapp, msg);
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-zinc-400">
        Carregando painel comercial...
      </div>
    );
  }

  const metrics = data?.metrics;
  const goalPct = metrics
    ? Math.min(100, Math.round((metrics.totalClosed / Math.max(1, metrics.revenueGoal)) * 100))
    : 0;

  const filteredProposals = (data?.proposals || []).filter((p) =>
    filter === 'all' ? true : p.status === filter
  );

  const needsPixSetup = !user?.pix_key || user.pix_key === 'demo@fechapix.com.br';

  return (
    <div className="space-y-6">
      {needsPixSetup && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <QrCode className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-white">
                Coloque sua Chave Pix real para começar a receber de verdade
              </p>
              <p className="text-xs text-amber-200/80 mt-0.5">
                Sua conta ainda está com a chave Pix de demonstração. Atualize sua marca, WhatsApp e
                chave Pix em 30 segundos.
              </p>
            </div>
          </div>
          <Link
            to="/app/configuracoes"
            className="shrink-0 inline-flex items-center justify-center rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs px-4 py-2.5 transition"
          >
            Configurar Minha Chave Pix →
          </Link>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
            Painel Comercial
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Acompanhe visualizações em tempo real, assinaturas e pagamentos Pix.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/app/playbook"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-300 font-semibold text-sm px-4 py-2.5 transition"
          >
            <Target className="h-4 w-4" />
            Playbook R$ 10k
          </Link>
          <Link
            to="/app/nova"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm px-4 py-2.5 transition shadow-lg shadow-emerald-500/15"
          >
            <FilePlus2 className="h-4 w-4" />
            Nova Proposta
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/12 to-zinc-900/70 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-300">Fechado (Assinado + Pix)</span>
            <Wallet className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-display font-extrabold text-white tabular-nums">
            {formatBRL(metrics?.totalClosed || 0)}
          </p>
          <div className="mt-3 space-y-1.5">
            <div className="flex justify-between text-[11px] text-zinc-400">
              <span>Meta: {formatBRL(metrics?.revenueGoal || 10000)}</span>
              <span className="text-emerald-300 font-bold">{goalPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Em Aberto no Funil</span>
            <TrendingUp className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-display font-extrabold text-white tabular-nums">
            {formatBRL(metrics?.totalPipeline || 0)}
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            Já confirmado no Pix:{' '}
            <span className="text-zinc-300 font-semibold">{formatBRL(metrics?.totalPaid || 0)}</span>
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Taxa de Conversão</span>
            <CheckCircle2 className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 text-2xl font-display font-extrabold text-white tabular-nums">
            {metrics?.conversionRate || 0}%
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            {metrics?.wonCount || 0} fechadas de {metrics?.totalCount || 0} propostas criadas
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400">Radar de Leads Quentes</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-display font-extrabold text-white tabular-nums">
            {metrics?.hotLeads || 0}{' '}
            <span className="text-sm font-normal text-amber-300">quente(s)</span>
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            {metrics?.totalViews || 0} visualizações totais registradas
          </p>
        </div>
      </div>

      {/* Chart + Live Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-display font-bold text-white">
                Ritmo de Fechamento vs. Meta de 7 Dias
              </h2>
              <p className="text-xs text-zinc-500">
                Evolução acumulada das propostas aprovadas e pagas no Pix
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
              Meta {formatBRL(metrics?.revenueGoal || 10000)}
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.chart || []}>
                <defs>
                  <linearGradient id="fechadoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="day" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#71717a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `R$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#09090b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => formatBRL(value)}
                />
                <Area
                  type="monotone"
                  dataKey="meta"
                  name="Meta Acumulada"
                  stroke="#52525b"
                  strokeDasharray="4 4"
                  fill="transparent"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="fechado"
                  name="Fechado"
                  stroke="#10b981"
                  fill="url(#fechadoGrad)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-display font-bold text-white">Atividade em Tempo Real</h2>
          </div>
          <div className="space-y-3 overflow-y-auto max-h-56 pr-1">
            {(data?.recentEvents || []).length === 0 ? (
              <p className="text-xs text-zinc-500">Nenhum evento registrado ainda.</p>
            ) : (
              data?.recentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-200 truncate">{ev.client_name}</span>
                    <span className="text-[10px] text-zinc-500 shrink-0">
                      {formatRelativeTime(ev.created_at)}
                    </span>
                  </div>
                  <p className="text-zinc-400">{ev.label}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Proposals List */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
        <div className="p-5 border-b border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-display font-bold text-white">Suas Propostas Comerciais</h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Todas' },
                { id: 'viewed', label: 'Visualizadas 🔥' },
                { id: 'approved', label: 'Assinadas' },
                { id: 'paid', label: 'Pagas no Pix' },
                { id: 'sent', label: 'Enviadas' },
                { id: 'draft', label: 'Rascunho' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filter === tab.id
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                    : 'bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredProposals.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-zinc-400">Nenhuma proposta encontrada neste filtro.</p>
            <Link
              to="/app/nova"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs px-4 py-2"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Criar Nova Proposta
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-zinc-800/70">
            {filteredProposals.map((p) => {
              const st = STATUS_META[p.status] || STATUS_META.sent;
              return (
                <div
                  key={p.id}
                  className="p-4 sm:p-5 hover:bg-zinc-900/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${st.className}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                      <span className="text-xs text-zinc-500 inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        {p.views_count} {p.views_count === 1 ? 'visita' : 'visitas'}
                        {p.last_viewed_at ? ` • ${formatRelativeTime(p.last_viewed_at)}` : ''}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white truncate">{p.title}</h3>
                    <p className="text-xs text-zinc-400">
                      {p.client_name}
                      {p.client_company ? ` • ${p.client_company}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap xl:flex-nowrap items-center gap-3 lg:justify-end shrink-0">
                    <div className="text-left lg:text-right mr-2 shrink-0">
                      <p className="text-lg font-display font-extrabold text-white tabular-nums">
                        {formatBRL(p.final_amount)}
                      </p>
                      <p className="text-[11px] text-emerald-400 tabular-nums">
                        Sinal Pix: {formatBRL(p.deposit_amount)}
                      </p>
                    </div>

                    <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 shrink-0">
                      <a
                        href={getWhatsAppHref(p)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold px-3 py-2 transition"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>

                      <button
                        onClick={() => handleCopyLink(p)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-medium px-3 py-2 transition"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copiedId === p.id ? 'Copiado!' : 'Link'}
                      </button>

                      <Link
                        to={`/p/${p.slug}?preview=1`}
                        target="_blank"
                        className="p-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition"
                        title="Abrir proposta pública"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>

                      {p.status !== 'paid' && (
                        <button
                          onClick={() => handleMarkPaid(p)}
                          disabled={busyId === p.id}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold px-3 py-2 transition"
                          title="Confirmar Pix recebido"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Pix Pago
                        </button>
                      )}

                      <Link
                        to={`/app/editar/${p.id}`}
                        className="p-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition"
                        title="Editar"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Link>

                      <button
                        onClick={() => handleDuplicate(p)}
                        disabled={busyId === p.id}
                        className="p-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition"
                        title="Duplicar"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                      </button>

                      <button
                        onClick={() => handleDelete(p)}
                        disabled={busyId === p.id}
                        className="p-2 rounded-xl bg-zinc-950 hover:bg-rose-500/20 border border-zinc-800 hover:border-rose-500/40 text-zinc-400 hover:text-rose-300 transition"
                        title="Excluir"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
