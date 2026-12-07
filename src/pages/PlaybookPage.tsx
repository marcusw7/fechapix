import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  FilePlus2,
  MessageCircle,
  Plus,
  Rocket,
  Target,
  Trash2,
  Trophy,
  Calculator,
  BookOpen,
} from 'lucide-react';
import { api } from '../lib/api';
import { buildWhatsAppLink, formatBRL } from '../lib/format';
import type { PlaybookLead, PlaybookStage } from '../types';

const STAGES: Array<{ id: PlaybookStage; label: string; color: string }> = [
  { id: 'prospected', label: 'Prospectado', color: 'bg-zinc-800 text-zinc-300' },
  { id: 'contacted', label: 'Contatado', color: 'bg-sky-500/15 text-sky-300' },
  { id: 'demo_booked', label: 'Demo Agendada', color: 'bg-amber-500/15 text-amber-300' },
  { id: 'proposal_sent', label: 'Proposta Enviada', color: 'bg-violet-500/15 text-violet-300' },
  { id: 'closed', label: 'Fechado no Pix ✅', color: 'bg-emerald-500/20 text-emerald-300' },
];

const SCRIPTS = [
  {
    id: 'maps',
    title: 'Abordagem WhatsApp (Clínicas, Solar, Marcenaria, Agências)',
    tag: 'Taxa de resposta ~28%',
    body: `Oi [Nome], tudo bem? Vi a [Empresa] aqui no Google/Instagram e gostei muito do trabalho de vocês.\n\nPergunta rápida: hoje quando um cliente pede orçamento no WhatsApp, vocês mandam PDF/texto e às vezes o cliente some sem responder?\n\nMontei um modelo interativo com a cara da [Empresa] onde o cliente escolhe o pacote, assina pelo celular e já paga o sinal no Pix na hora. Posso te mandar o link de exemplo (leva 20 seg pra ver)?`,
  },
  {
    id: 'demo_link',
    title: 'Envio da Demo Personalizada (Quando responder "Sim")',
    tag: 'Conversão matadora',
    body: `Show! Olha esse exemplo ao vivo de como o seu cliente receberia o orçamento pelo WhatsApp:\n[LINK DA PROPOSTA]\n\nRepara em 3 coisas:\n1) Ele escolhe entre 2 ou 3 opções + adicionais (aumenta o ticket médio);\n2) Você recebe aviso na hora que ele abrir;\n3) Ele assina com o dedo e o QR Code Pix do sinal já sai com o valor exato.\n\nEstou entregando o sistema completo com a sua marca + 5 templates do seu negócio por R$ 1.497 (ou licença anual por R$ 497). Quer fazer uma call de 7 min hoje para eu configurar o seu?`,
  },
  {
    id: 'followup',
    title: 'Follow-up para Quem Visualizou e Não Fechou',
    tag: 'Recupera +35% vendas',
    body: `Oi [Nome]! Vi aqui que você abriu o link de demonstração agora há pouco 😊\n\nSe fizer sentido pra [Empresa], consigo liberar sua implantação ainda esta semana com bônus de 5 templates prontos + script de WhatsApp. Qual horário fica melhor amanhã (10h ou 15h) pra gente colocar no ar?`,
  },
];

const SEVEN_DAY_PLAN = [
  { day: 'Dia 1', focus: 'Setup + Oferta Irresistível', goal: 'Configure sua marca/Pix, crie 3 propostas-modelo (Clínica, Solar, Agência) e liste 40 empresas no Google Maps.' },
  { day: 'Dia 2', focus: 'Disparo Direto (40 contatos)', goal: 'Envie 40 abordagens personalizadas no WhatsApp/Instagram. Meta: 10 respostas positivas + 4 demos agendadas.' },
  { day: 'Dia 3', focus: 'Primeiros Fechamentos', goal: 'Faça demos ao vivo de 7 min mostrando o QR Code Pix gerar na hora. Meta: 2 fechamentos (R$ 2.994).' },
  { day: 'Dia 4', focus: 'Volume + Indicação', goal: 'Mais 40 abordagens em nichos de ticket alto (Odonto, Estética, Marcenaria). Meta acumulada: R$ 5.488.' },
  { day: 'Dia 5', focus: 'Follow-up Cirúrgico', goal: 'Recupere todos que abriram a proposta e ainda não pagaram o sinal. Meta acumulada: R$ 7.982.' },
  { day: 'Dia 6', focus: 'Oferta de Encerramento (Escassez)', goal: 'Últimas 2 vagas da semana com implantação em 48h. Meta acumulada: R$ 9.479.' },
  { day: 'Dia 7', focus: 'Fechamento & Entrega', goal: 'Confirme pendências no Pix e entregue os setups. Meta: R$ 10.000+ batidos e clientes satisfeitos.' },
];

export function PlaybookPage() {
  const [leads, setLeads] = useState<PlaybookLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedScript, setCopiedScript] = useState<string | null>(null);

  // Simulator state
  const [setupCount, setSetupCount] = useState(5); // R$ 1.497 each
  const [founderCount, setFounderCount] = useState(6); // R$ 497 each
  const simulatedTotal = setupCount * 1497 + founderCount * 497;

  // Add lead form
  const [showAdd, setShowAdd] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [niche, setNiche] = useState('Clínica / Estética');
  const [contactName, setContactName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [offerType, setOfferType] = useState('Setup White-Label + Licença');
  const [ticket, setTicket] = useState(1497);
  const [dayTarget, setDayTarget] = useState(1);
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api<{ leads: PlaybookLead[] }>('/api/playbook/leads');
      setLeads(res.leads);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/api/playbook/leads', {
      method: 'POST',
      body: JSON.stringify({
        business_name: businessName,
        niche,
        contact_name: contactName,
        whatsapp,
        offer_type: offerType,
        ticket,
        day_target: dayTarget,
        notes,
      }),
    });
    setBusinessName('');
    setContactName('');
    setWhatsapp('');
    setNotes('');
    setShowAdd(false);
    await load();
  };

  const handleStageChange = async (lead: PlaybookLead, stage: PlaybookStage) => {
    await api(`/api/playbook/leads/${lead.id}`, {
      method: 'PUT',
      body: JSON.stringify({ stage }),
    });
    await load();
  };

  const handleDelete = async (id: string) => {
    await api(`/api/playbook/leads/${id}`, { method: 'DELETE' });
    await load();
  };

  const copyScript = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedScript(id);
    setTimeout(() => setCopiedScript(null), 2000);
  };

  const closedSum = leads
    .filter((l) => l.stage === 'closed')
    .reduce((sum, l) => sum + Number(l.ticket || 0), 0);
  const pipelineSum = leads
    .filter((l) => l.stage !== 'closed')
    .reduce((sum, l) => sum + Number(l.ticket || 0), 0);
  const progressPct = Math.min(100, Math.round((closedSum / 10000) * 100));

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <Rocket className="h-3.5 w-3.5" />
            Máquina de Execução Comercial
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white mt-0.5">
            Playbook R$ 10.000 em 7 Dias
          </h1>
          <p className="text-sm text-zinc-400">
            Matemática de vendas, roteiro diário, scripts prontos e CRM para monetizar o FechaPix agora.
          </p>
        </div>

        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm px-4 py-2.5 transition shadow-lg shadow-emerald-500/15"
        >
          <Plus className="h-4 w-4" />
          Novo Prospect B2B
        </button>
      </div>

      {/* Goal Progress + Math Simulator */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/12 to-zinc-900/70 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-display font-bold text-white">
                Placar Real da Semana (CRM)
              </h2>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
              {progressPct}% da meta
            </span>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-zinc-400">Fechado no Pix</p>
              <p className="text-2xl font-display font-extrabold text-white tabular-nums mt-0.5">
                {formatBRL(closedSum)}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Em Negociação</p>
              <p className="text-2xl font-display font-extrabold text-amber-300 tabular-nums mt-0.5">
                {formatBRL(pipelineSum)}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Falta para R$ 10k</p>
              <p className="text-2xl font-display font-extrabold text-emerald-400 tabular-nums mt-0.5">
                {formatBRL(Math.max(0, 10000 - closedSum))}
              </p>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-display font-bold text-white">
              Engenharia Reversa da Meta
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-zinc-300">Setups White-Label (R$ 1.497)</span>
                <span className="font-bold text-white tabular-nums">{setupCount} vendas</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                value={setupCount}
                onChange={(e) => setSetupCount(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-zinc-300">Licenças Fundador Anual (R$ 497)</span>
                <span className="font-bold text-white tabular-nums">{founderCount} vendas</span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                value={founderCount}
                onChange={(e) => setFounderCount(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>

          <div className="rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-zinc-400">Total projetado na semana</span>
            <span
              className={`text-xl font-display font-extrabold tabular-nums ${
                simulatedTotal >= 10000 ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {formatBRL(simulatedTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Add Prospect Form */}
      {showAdd && (
        <form
          onSubmit={handleAddLead}
          className="rounded-2xl border border-emerald-500/35 bg-zinc-900/70 p-5 space-y-4"
        >
          <h3 className="text-sm font-display font-bold text-white">
            Adicionar Empresa na Lista de Prospecção
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Nome da empresa *"
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white"
            />
            <input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Nicho (ex: Clínica, Solar)"
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white"
            />
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Nome do decisor"
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white"
            />
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="WhatsApp (com DDD)"
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={offerType}
              onChange={(e) => {
                setOfferType(e.target.value);
                if (e.target.value.includes('White-Label')) setTicket(1497);
                else if (e.target.value.includes('Fundador')) setTicket(497);
                else setTicket(997);
              }}
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white"
            >
              <option value="Setup White-Label + Licença">Setup White-Label + Licença (R$ 1.497)</option>
              <option value="Setup Express">Setup Express (R$ 997)</option>
              <option value="Licença Fundador Anual">Licença Fundador Anual (R$ 497)</option>
            </select>
            <input
              type="number"
              value={ticket}
              onChange={(e) => setTicket(Number(e.target.value))}
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white tabular-nums"
              placeholder="Ticket (R$)"
            />
            <select
              value={dayTarget}
              onChange={(e) => setDayTarget(Number(e.target.value))}
              className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  Alvo: Dia {d}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observações (ex: manda orçamento em PDF, equipe de 3 vendedores...)"
              className="flex-1 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm px-5 py-2"
            >
              Salvar Prospect
            </button>
          </div>
        </form>
      )}

      {/* CRM Table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
        <div className="p-5 border-b border-zinc-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-display font-bold text-white">
              CRM de Prospecção Ativa ({leads.length} empresas)
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-zinc-400">Carregando CRM...</div>
        ) : (
          <div className="divide-y divide-zinc-800/70">
            {leads.map((lead) => {
              const outreachMsg = `Oi ${lead.contact_name || 'tudo bem'}? Vi a ${lead.business_name} e montei um modelo interativo de orçamento com assinatura digital + Pix na hora com a identidade de vocês. Posso te mandar o link de exemplo (leva 20 seg)?`;
              return (
                <div
                  key={lead.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-zinc-900/60 transition"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-300">
                        Dia {lead.day_target}
                      </span>
                      <span className="text-sm font-bold text-white">{lead.business_name}</span>
                      <span className="text-xs text-zinc-400">• {lead.niche}</span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      {lead.contact_name ? `${lead.contact_name} • ` : ''}
                      {lead.offer_type}
                      {lead.notes ? ` — ${lead.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-display font-extrabold text-emerald-400 tabular-nums mr-1">
                      {formatBRL(lead.ticket)}
                    </span>

                    <select
                      value={lead.stage}
                      onChange={(e) => handleStageChange(lead, e.target.value as PlaybookStage)}
                      className="rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-100"
                    >
                      {STAGES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>

                    <Link
                      to={`/app/nova?client=${encodeURIComponent(lead.contact_name || lead.business_name)}&company=${encodeURIComponent(lead.business_name)}&whatsapp=${encodeURIComponent(lead.whatsapp)}&niche=${encodeURIComponent(lead.niche)}&ticket=${lead.ticket}&offer=${encodeURIComponent(lead.offer_type)}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-semibold px-3 py-1.5"
                      title="Abrir construtor já preenchido para este lead"
                    >
                      <FilePlus2 className="h-3.5 w-3.5 text-emerald-400" />
                      Gerar Proposta
                    </Link>

                    <a
                      href={buildWhatsAppLink(lead.whatsapp, outreachMsg)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold px-3 py-1.5"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Abordar
                    </a>

                    <button
                      onClick={() => handleDelete(lead.id)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-950"
                      title="Remover"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Scripts & 7-Day Roadmap */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-display font-bold text-white">
              Scripts Prontos de Abordagem & Fechamento
            </h2>
          </div>
          {SCRIPTS.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">{s.title}</h3>
                  <span className="text-[11px] text-emerald-400 font-semibold">{s.tag}</span>
                </div>
                <button
                  onClick={() => copyScript(s.id, s.body)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 px-3 py-1.5"
                >
                  {copiedScript === s.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-zinc-300 bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 leading-relaxed">
                {s.body}
              </pre>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-base font-display font-bold text-white">
            Cronograma de Execução — Dia 1 ao Dia 7
          </h2>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 divide-y divide-zinc-800/70">
            {SEVEN_DAY_PLAN.map((step) => (
              <div key={step.day} className="p-4 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                    {step.day}
                  </span>
                  <h3 className="text-xs font-bold text-white">{step.focus}</h3>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{step.goal}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
