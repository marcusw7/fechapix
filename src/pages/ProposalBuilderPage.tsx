import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../lib/api';
import { NICHE_TEMPLATES, type NicheTemplate } from '../lib/templates';
import { formatBRL } from '../lib/format';
import type { Proposal, ProposalAddon, ProposalPackage, TimelineItem } from '../types';

export function ProposalBuilderPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const defaultTemplate = NICHE_TEMPLATES[0];
  const [niche, setNiche] = useState(defaultTemplate.id);
  const [title, setTitle] = useState(defaultTemplate.defaultTitle);
  const [clientName, setClientName] = useState(searchParams.get('client') || '');
  const [clientCompany, setClientCompany] = useState(searchParams.get('company') || '');
  const [clientWhatsapp, setClientWhatsapp] = useState(searchParams.get('whatsapp') || '');
  const [clientEmail, setClientEmail] = useState('');
  const [summary, setSummary] = useState(defaultTemplate.summary);
  const [packages, setPackages] = useState<ProposalPackage[]>(defaultTemplate.packages);
  const [addons, setAddons] = useState<ProposalAddon[]>(defaultTemplate.addons);
  const [timeline, setTimeline] = useState<TimelineItem[]>(defaultTemplate.timeline);
  const [guaranteeText, setGuaranteeText] = useState(defaultTemplate.guarantee_text);
  const [termsText, setTermsText] = useState(defaultTemplate.terms_text);
  const [pixDiscount, setPixDiscount] = useState(defaultTemplate.pixDiscount);
  const [depositPercent, setDepositPercent] = useState(defaultTemplate.depositPercent);
  const [validDays, setValidDays] = useState(5);

  useEffect(() => {
    if (isEditing) return;
    const leadOffer = searchParams.get('offer');
    const leadCompany = searchParams.get('company');
    const leadTicket = Number(searchParams.get('ticket') || 0);
    if (!leadOffer && !leadCompany) return;

    const techTpl = NICHE_TEMPLATES.find((t) => t.id === 'tech') || NICHE_TEMPLATES[0];
    setNiche('tech');
    setTitle(
      leadOffer
        ? `${leadOffer} — ${leadCompany || 'Proposta Exclusiva'}`
        : `Sistema de Propostas Interativas + Pix — ${leadCompany}`
    );
    setSummary(
      `Implantação personalizada do sistema de propostas interativas com assinatura digital no celular e QR Code Pix automático para ${leadCompany || 'sua empresa'}, eliminando orçamentos perdidos no WhatsApp.`
    );
    setPackages([
      {
        id: 'pkg_licenca',
        name: 'Licença Fundador Anual',
        badge: '',
        price: 497,
        description: 'Acesso completo por 12 meses com sua marca e chave Pix.',
        deliverables: [
          'Propostas interativas ilimitadas',
          'Assinatura digital no celular + comprovante PDF',
          'QR Code Pix oficial na chave da sua empresa',
          'Rastreamento de visualizações em tempo real',
        ],
      },
      {
        id: 'pkg_whitelabel',
        name: leadOffer || 'Setup White-Label Completo',
        badge: 'Recomendado',
        price: leadTicket > 0 ? leadTicket : 1497,
        description: 'Nós configuramos tudo em até 48h com sua marca, templates e treinamento.',
        deliverables: [
          '12 meses de licença Pro incluídos',
          'Personalização completa com logo, cores e chave Pix',
          '5 modelos de propostas prontos do seu negócio',
          'Scripts de WhatsApp + treinamento rápido para sua equipe',
        ],
      },
    ]);
    setAddons(structuredClone(techTpl.addons));
    setTimeline(structuredClone(techTpl.timeline));
    setGuaranteeText(techTpl.guarantee_text);
    setTermsText(techTpl.terms_text);
    setPixDiscount(5);
    setDepositPercent(50);
  }, [isEditing, searchParams]);

  useEffect(() => {
    if (!id) return;
    api<{ proposal: Proposal }>(`/api/proposals/${id}`)
      .then(({ proposal: p }) => {
        setNiche(p.niche);
        setTitle(p.title);
        setClientName(p.client_name);
        setClientCompany(p.client_company);
        setClientWhatsapp(p.client_whatsapp);
        setClientEmail(p.client_email);
        setSummary(p.summary);
        setPackages(p.packages);
        setAddons(p.addons);
        setTimeline(p.timeline);
        setGuaranteeText(p.guarantee_text);
        setTermsText(p.terms_text);
        setPixDiscount(p.pix_discount_percent);
        setDepositPercent(p.deposit_percent);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const applyTemplate = (tpl: NicheTemplate) => {
    setNiche(tpl.id);
    setTitle(tpl.defaultTitle);
    setSummary(tpl.summary);
    setPackages(structuredClone(tpl.packages));
    setAddons(structuredClone(tpl.addons));
    setTimeline(structuredClone(tpl.timeline));
    setGuaranteeText(tpl.guarantee_text);
    setTermsText(tpl.terms_text);
    setPixDiscount(tpl.pixDiscount);
    setDepositPercent(tpl.depositPercent);
  };

  const updatePackage = (idx: number, patch: Partial<ProposalPackage>) => {
    setPackages((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const addPackage = () => {
    setPackages((prev) => [
      ...prev,
      {
        id: `pkg_${Date.now()}`,
        name: `Opção ${prev.length + 1}`,
        badge: '',
        price: 2500,
        description: 'Descrição objetiva do valor entregue neste pacote.',
        deliverables: ['Entregável principal 1', 'Entregável principal 2'],
      },
    ]);
  };

  const removePackage = (idx: number) => {
    if (packages.length <= 1) return;
    setPackages((prev) => prev.filter((_, i) => i !== idx));
  };

  const addAddon = () => {
    setAddons((prev) => [
      ...prev,
      {
        id: `add_${Date.now()}`,
        name: 'Serviço Opcional (Order Bump)',
        price: 490,
        description: 'Aumenta o valor percebido e o ticket médio.',
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent, asDraft = false) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        niche,
        title,
        client_name: clientName,
        client_company: clientCompany,
        client_whatsapp: clientWhatsapp,
        client_email: clientEmail,
        summary,
        packages,
        addons,
        timeline,
        guarantee_text: guaranteeText,
        terms_text: termsText,
        pix_discount_percent: pixDiscount,
        deposit_percent: depositPercent,
        valid_days: validDays,
        status: asDraft ? 'draft' : 'sent',
      };

      const res = isEditing
        ? await api<{ proposal: Proposal }>(`/api/proposals/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await api<{ proposal: Proposal }>('/api/proposals', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      navigate(`/p/${res.proposal.slug}?preview=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar proposta.');
    } finally {
      setSaving(false);
    }
  };

  const mainPkg = packages.find((p) => p.badge) || packages[0];
  const basePrice = Number(mainPkg?.price || 0);
  const pixPrice = basePrice * (1 - pixDiscount / 100);
  const depositPrice = pixPrice * (depositPercent / 100);

  if (loading) {
    return <div className="py-16 text-center text-sm text-zinc-400">Carregando proposta...</div>;
  }

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/app')}
            className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-display font-extrabold text-white">
              {isEditing ? 'Editar Proposta Interativa' : 'Criar Proposta em 60 Segundos'}
            </h1>
            <p className="text-xs text-zinc-400">
              Escolha um nicho pronto, ajuste os pacotes e gere o link com Pix automático.
            </p>
          </div>
        </div>
      </div>

      {/* Niche Templates */}
      {!isEditing && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            1. Modelos prontos de alta conversão (1 clique)
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {NICHE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className={`p-3 rounded-xl border text-left transition ${
                  niche === tpl.id
                    ? 'border-emerald-500 bg-emerald-500/12 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                <div className="text-lg mb-1">{tpl.emoji}</div>
                <div className="text-xs font-semibold leading-snug">{tpl.label}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm px-4 py-3">
          {error}
        </div>
      )}

      <form onSubmit={(e) => handleSubmit(e, false)} className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Client & Title */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <h2 className="text-base font-display font-bold text-white">Dados do Cliente & Projeto</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Nome do cliente *
                </label>
                <input
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ex: Dra. Mariana Alves"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Empresa / Negócio
                </label>
                <input
                  value={clientCompany}
                  onChange={(e) => setClientCompany(e.target.value)}
                  placeholder="Ex: Clínica Alves Odontologia"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  WhatsApp do cliente (para envio rápido)
                </label>
                <input
                  value={clientWhatsapp}
                  onChange={(e) => setClientWhatsapp(e.target.value)}
                  placeholder="11999998888"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Validade da oferta (dias)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={validDays}
                  onChange={(e) => setValidDays(Number(e.target.value))}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Título da proposta *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Resumo executivo (o resultado que o cliente vai ter)
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Packages */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-display font-bold text-white">
                  Pacotes Selecionáveis (Ancoragem de Preço)
                </h2>
                <p className="text-xs text-zinc-500">
                  Oferecer 2 ou 3 opções eleva drasticamente a taxa de aprovação.
                </p>
              </div>
              <button
                type="button"
                onClick={addPackage}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white px-3 py-2 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Pacote
              </button>
            </div>

            <div className="space-y-4">
              {packages.map((pkg, idx) => (
                <div
                  key={pkg.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-400">Pacote #{idx + 1}</span>
                    {packages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePackage(idx)}
                        className="text-zinc-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Nome do pacote</label>
                      <input
                        required
                        value={pkg.name}
                        onChange={(e) => updatePackage(idx, { name: e.target.value })}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Valor (R$)</label>
                      <input
                        type="number"
                        required
                        min={1}
                        step="0.01"
                        value={pkg.price}
                        onChange={(e) => updatePackage(idx, { price: Number(e.target.value) })}
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Selo destaque (opcional)
                      </label>
                      <input
                        value={pkg.badge}
                        onChange={(e) => updatePackage(idx, { badge: e.target.value })}
                        placeholder="Ex: Mais Escolhido"
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Descrição curta</label>
                    <input
                      value={pkg.description}
                      onChange={(e) => updatePackage(idx, { description: e.target.value })}
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Entregáveis (1 por linha)
                    </label>
                    <textarea
                      rows={3}
                      value={pkg.deliverables.join('\n')}
                      onChange={(e) =>
                        updatePackage(idx, {
                          deliverables: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                        })
                      }
                      className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-zinc-200 font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Addons (Order Bumps) */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-display font-bold text-white">
                  Adicionais Clicáveis (Order Bumps)
                </h2>
                <p className="text-xs text-zinc-500">
                  O cliente marca com 1 clique e aumenta seu ticket médio automaticamente.
                </p>
              </div>
              <button
                type="button"
                onClick={addAddon}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white px-3 py-2 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo Adicional
              </button>
            </div>

            {addons.length === 0 ? (
              <p className="text-xs text-zinc-500">Nenhum adicional configurado.</p>
            ) : (
              <div className="space-y-3">
                {addons.map((ad, idx) => (
                  <div
                    key={ad.id}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 grid sm:grid-cols-12 gap-3 items-center"
                  >
                    <div className="sm:col-span-5">
                      <input
                        value={ad.name}
                        onChange={(e) =>
                          setAddons((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                          )
                        }
                        placeholder="Nome do adicional"
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        value={ad.description}
                        onChange={(e) =>
                          setAddons((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, description: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Benefício curto"
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 text-xs text-zinc-300"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        value={ad.price}
                        onChange={(e) =>
                          setAddons((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, price: Number(e.target.value) } : x
                            )
                          )
                        }
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-xs text-emerald-300 font-bold tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setAddons((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Guarantee & Terms */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <h2 className="text-base font-display font-bold text-white">Garantia & Termos</h2>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Quebra de objeção / Garantia
              </label>
              <textarea
                rows={2}
                value={guaranteeText}
                onChange={(e) => setGuaranteeText(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Termos do aceite digital
              </label>
              <textarea
                rows={3}
                value={termsText}
                onChange={(e) => setTermsText(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-300"
              />
            </div>
          </div>
        </div>

        {/* Sticky Financial & Publish Column */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
          <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/70 p-5 space-y-4">
            <div className="flex items-center gap-2 text-emerald-400">
              <Zap className="h-4 w-4" />
              <h3 className="text-sm font-display font-bold text-white">
                Condições de Pix Automático
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Desconto Pix (%)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={pixDiscount}
                  onChange={(e) => setPixDiscount(Number(e.target.value))}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Sinal Entrada (%)</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={depositPercent}
                  onChange={(e) => setDepositPercent(Number(e.target.value))}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm text-white font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-4 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Pacote destaque ({mainPkg?.name})</span>
                <span className="tabular-nums">{formatBRL(basePrice)}</span>
              </div>
              <div className="flex justify-between text-emerald-400">
                <span>Total c/ {pixDiscount}% OFF no Pix</span>
                <span className="font-bold tabular-nums">{formatBRL(pixPrice)}</span>
              </div>
              <div className="flex justify-between items-baseline border-t border-zinc-800 pt-2.5">
                <span className="text-zinc-200 font-semibold">QR Code do Sinal ({depositPercent}%)</span>
                <span className="text-xl font-display font-extrabold text-white tabular-nums">
                  {formatBRL(depositPrice)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm py-3.5 transition shadow-lg shadow-emerald-500/20"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? 'Salvando...' : isEditing ? 'Salvar e Abrir Proposta' : 'Publicar e Gerar Link Pix'}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSubmit(e, true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 font-semibold text-xs py-2.5 transition"
            >
              <Save className="h-3.5 w-3.5" />
              Salvar como Rascunho
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
