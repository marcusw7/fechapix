import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileSignature,
  MessageCircle,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { buildWhatsAppLink, formatBRL, formatShortDate } from '../lib/format';
import { SignaturePad } from '../components/SignaturePad';
import type { PixData, ProposalTotals, PublicProposalPayload } from '../types';

export function PublicProposalPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';

  const [data, setData] = useState<PublicProposalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [payFull, setPayFull] = useState(false);

  const [totals, setTotals] = useState<ProposalTotals | null>(null);
  const [pix, setPix] = useState<PixData | null>(null);
  const [chargeAmount, setChargeAmount] = useState(0);
  const [updatingPix, setUpdatingPix] = useState(false);

  // Signature form
  const [signerName, setSignerName] = useState('');
  const [signerDocument, setSignerDocument] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState('');
  const [copiedPix, setCopiedPix] = useState(false);
  const [pixClaimed, setPixClaimed] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api<PublicProposalPayload>(`/api/public/proposals/${slug}${isPreview ? '?preview=1' : ''}`)
      .then((res) => {
        setData(res);
        setSelectedPkgId(res.proposal.selected_package_id || res.proposal.packages[0]?.id || '');
        setSelectedAddons(res.proposal.selected_addons || []);
        setTotals(res.totals);
        setPix(res.pix);
        setChargeAmount(res.totals.depositAmount);
        setSignerName(res.proposal.signer_name || res.proposal.client_name || '');
        setSignerDocument(res.proposal.signer_document || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug, isPreview]);

  // Recalculate real EMV Pix QR code whenever package, addons, or deposit/full toggle changes
  const refreshPix = async (nextPkg: string, nextAddons: string[], nextPayFull: boolean) => {
    if (!slug) return;
    setUpdatingPix(true);
    try {
      const res = await api<{ totals: ProposalTotals; chargeAmount: number; pix: PixData }>(
        `/api/public/proposals/${slug}/pix`,
        {
          method: 'POST',
          body: JSON.stringify({
            selected_package_id: nextPkg,
            selected_addons: nextAddons,
            pay_full: nextPayFull,
          }),
        }
      );
      setTotals(res.totals);
      setChargeAmount(res.chargeAmount);
      setPix(res.pix);
    } finally {
      setUpdatingPix(false);
    }
  };

  const handleSelectPackage = (pkgId: string) => {
    if (data?.proposal.signed_at) return;
    setSelectedPkgId(pkgId);
    refreshPix(pkgId, selectedAddons, payFull);
  };

  const handleToggleAddon = (addonId: string) => {
    if (data?.proposal.signed_at) return;
    const next = selectedAddons.includes(addonId)
      ? selectedAddons.filter((x) => x !== addonId)
      : [...selectedAddons, addonId];
    setSelectedAddons(next);
    refreshPix(selectedPkgId, next, payFull);
  };

  const handleTogglePayFull = (full: boolean) => {
    setPayFull(full);
    refreshPix(selectedPkgId, selectedAddons, full);
  };

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setSignError('');
    setSigning(true);
    try {
      const res = await api<{
        proposal: PublicProposalPayload['proposal'];
        totals: ProposalTotals;
        chargeAmount: number;
        pix: PixData;
      }>(`/api/public/proposals/${slug}/sign`, {
        method: 'POST',
        body: JSON.stringify({
          signer_name: signerName,
          signer_document: signerDocument,
          signature_data_url: signatureDataUrl,
          selected_package_id: selectedPkgId,
          selected_addons: selectedAddons,
          pay_full: payFull,
        }),
      });
      setData((prev) => (prev ? { ...prev, proposal: res.proposal } : prev));
      setTotals(res.totals);
      setChargeAmount(res.chargeAmount);
      setPix(res.pix);
      document.getElementById('pagamento-pix')?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      setSignError(err instanceof Error ? err.message : 'Erro ao assinar proposta.');
    } finally {
      setSigning(false);
    }
  };

  const handleCopyPix = async () => {
    if (!pix?.brCode || !slug) return;
    await navigator.clipboard.writeText(pix.brCode);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2600);
    api(`/api/public/proposals/${slug}/event`, {
      method: 'POST',
      body: JSON.stringify({
        event_type: 'pix_copied',
        label: `Cliente copiou o código Pix (${formatBRL(chargeAmount)})`,
      }),
    }).catch(() => {});
  };

  const handleConfirmPixWhatsApp = async () => {
    if (!slug || !data) return;
    setPixClaimed(true);
    await api(`/api/public/proposals/${slug}/confirm-pix-sent`, { method: 'POST' }).catch(() => {});
    const pkgName =
      data.proposal.packages.find((p) => p.id === selectedPkgId)?.name || 'Pacote escolhido';
    const msg = `Olá ${data.seller.name}! Acabei de aprovar a proposta "${data.proposal.title}" (${pkgName}) e realizei o Pix de ${formatBRL(chargeAmount)}. Segue meu comprovante para iniciarmos!`;
    window.open(buildWhatsAppLink(data.seller.whatsapp, msg), '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
        Carregando proposta personalizada...
      </div>
    );
  }

  if (error || !data || !totals) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-200 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-lg font-bold">{error || 'Proposta não encontrada.'}</p>
        <Link to="/" className="text-sm text-emerald-400 hover:underline">
          Conhecer o FechaPix →
        </Link>
      </div>
    );
  }

  const { proposal, seller } = data;
  const accent = seller.brand_color || '#10b981';
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(proposal.valid_until).getTime() - Date.now()) / 86400000)
  );
  const isSigned = Boolean(proposal.signed_at);
  const isPaid = proposal.status === 'paid';

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-24">
      {/* Preview notice bar */}
      {isPreview && (
        <div className="no-print bg-emerald-500 text-zinc-950 text-xs font-bold py-2 px-4 flex items-center justify-between">
          <span>Modo Pré-visualização (esta visita não altera a contagem do cliente)</span>
          <Link to="/app" className="underline">
            Voltar ao painel
          </Link>
        </div>
      )}

      {/* Brand Hero */}
      <header className="border-b border-zinc-800/80 bg-zinc-900/40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span className="text-sm font-display font-extrabold uppercase tracking-wide text-white">
                  {seller.company_name}
                </span>
              </div>
              {seller.company_tagline && (
                <p className="text-xs text-zinc-400 mt-0.5">{seller.company_tagline}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isPaid ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Pix Confirmado
                </span>
              ) : isSigned ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-500/40 text-violet-300 text-xs font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Aprovada • Aguardando Pix
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/12 border border-amber-500/30 text-amber-300 text-xs font-semibold">
                  <Clock className="h-3.5 w-3.5" />
                  {daysLeft > 0
                    ? `Condição válida por ${daysLeft} dia${daysLeft > 1 ? 's' : ''}`
                    : 'Último dia desta condição'}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: accent }}>
              Proposta exclusiva preparada para {proposal.client_name}
              {proposal.client_company ? ` • ${proposal.client_company}` : ''}
            </p>
            <h1 className="text-2xl sm:text-4xl font-display font-extrabold text-white leading-tight">
              {proposal.title}
            </h1>
            {proposal.summary && (
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-3xl">
                {proposal.summary}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Step 1: Packages */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-display font-bold text-white">
              1. Escolha a melhor opção para o seu momento
            </h2>
            {!isSigned && (
              <span className="text-xs text-zinc-400">Clique no pacote para selecionar</span>
            )}
          </div>

          <div
            className={`grid gap-4 ${
              proposal.packages.length >= 3
                ? 'md:grid-cols-3'
                : proposal.packages.length === 2
                ? 'md:grid-cols-2'
                : 'grid-cols-1'
            }`}
          >
            {proposal.packages.map((pkg) => {
              const selected = pkg.id === selectedPkgId;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  disabled={isSigned}
                  onClick={() => handleSelectPackage(pkg.id)}
                  className={`print-surface text-left rounded-2xl p-5 border-2 transition flex flex-col relative ${
                    selected
                      ? 'bg-emerald-500/8 shadow-xl shadow-emerald-500/10'
                      : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                  }`}
                  style={selected ? { borderColor: accent } : undefined}
                >
                  {pkg.badge && (
                    <span
                      className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-zinc-950"
                      style={{ backgroundColor: accent }}
                    >
                      {pkg.badge}
                    </span>
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-display font-bold text-white">{pkg.name}</h3>
                    <span
                      className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${
                        selected ? 'border-transparent text-zinc-950' : 'border-zinc-700'
                      }`}
                      style={selected ? { backgroundColor: accent } : undefined}
                    >
                      {selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                  </div>

                  <p className="mt-3 text-2xl sm:text-3xl font-display font-extrabold text-white tabular-nums">
                    {formatBRL(pkg.price)}
                  </p>
                  {proposal.pix_discount_percent > 0 && (
                    <p className="text-[11px] text-emerald-400 font-medium mt-0.5 tabular-nums">
                      ou {formatBRL(pkg.price * (1 - proposal.pix_discount_percent / 100))} no Pix (
                      {proposal.pix_discount_percent}% OFF)
                    </p>
                  )}

                  {pkg.description && (
                    <p className="mt-3 text-xs text-zinc-400 leading-relaxed">{pkg.description}</p>
                  )}

                  <ul className="mt-4 pt-4 border-t border-zinc-800/80 space-y-2 text-xs text-zinc-200 flex-1">
                    {pkg.deliverables.map((d, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check
                          className="h-3.5 w-3.5 shrink-0 mt-0.5"
                          style={{ color: accent }}
                        />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Order Bumps / Addons */}
        {proposal.addons.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" />
              <h2 className="text-lg font-display font-bold text-white">
                2. Adicionais opcionais para acelerar resultados
              </h2>
            </div>
            <div className="space-y-2.5">
              {proposal.addons.map((ad) => {
                const active = selectedAddons.includes(ad.id);
                return (
                  <button
                    key={ad.id}
                    type="button"
                    disabled={isSigned}
                    onClick={() => handleToggleAddon(ad.id)}
                    className={`w-full text-left rounded-2xl border p-4 flex items-center justify-between gap-4 transition ${
                      active
                        ? 'border-emerald-500/60 bg-emerald-500/10'
                        : 'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-emerald-500 border-emerald-500 text-zinc-950'
                            : 'border-zinc-700'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">{ad.name}</p>
                        {ad.description && (
                          <p className="text-xs text-zinc-400 mt-0.5">{ad.description}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-display font-extrabold text-emerald-400 shrink-0 tabular-nums">
                      + {formatBRL(ad.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Timeline */}
        {proposal.timeline.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-display font-bold text-white">Cronograma de Execução</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {proposal.timeline.map((t, i) => (
                <div
                  key={i}
                  className="print-surface rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 space-y-1"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    {t.step}
                  </span>
                  <h3 className="text-sm font-bold text-white">{t.title}</h3>
                  <p className="text-xs text-zinc-400">{t.desc}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Guarantee */}
        {proposal.guarantee_text && (
          <div className="print-surface rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-5 flex items-start gap-3.5">
            <ShieldCheck className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-white">Garantia & Segurança</p>
              <p className="text-xs sm:text-sm text-zinc-300 mt-1">{proposal.guarantee_text}</p>
            </div>
          </div>
        )}

        {/* Summary + Signature + Instant Pix Grid */}
        <section className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Approval & Digital Signature */}
          <div className="lg:col-span-7 print-surface rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSignature className="h-5 w-5 text-emerald-400" />
                <h2 className="text-lg font-display font-bold text-white">
                  {isSigned ? 'Termo de Aceite Assinado' : 'Aprovação & Assinatura Digital'}
                </h2>
              </div>
              {isSigned && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Salvar PDF
                </button>
              )}
            </div>

            {proposal.terms_text && (
              <div className="rounded-xl bg-zinc-950 border border-zinc-800/80 p-3.5 text-xs text-zinc-400 whitespace-pre-line leading-relaxed">
                {proposal.terms_text}
              </div>
            )}

            {isSigned ? (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-3">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  Aprovada eletronicamente em {formatShortDate(proposal.signed_at)}
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-zinc-400">Assinante:</span>{' '}
                    <span className="text-white font-semibold">{proposal.signer_name}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400">CPF/CNPJ:</span>{' '}
                    <span className="text-white font-semibold">{proposal.signer_document}</span>
                  </div>
                </div>
                {proposal.signature_data_url && (
                  <div className="bg-white rounded-xl p-3 max-w-xs">
                    <img
                      src={proposal.signature_data_url}
                      alt="Assinatura digital"
                      className="h-20 w-auto mx-auto"
                    />
                  </div>
                )}
                {proposal.signature_hash && (
                  <p className="text-[10px] font-mono text-zinc-400 break-all">
                    Hash SHA-256 de autenticidade: {proposal.signature_hash}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSign} className="space-y-4 no-print">
                {signError && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs px-3.5 py-2.5">
                    {signError}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Seu nome completo *
                    </label>
                    <input
                      required
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder="Nome completo"
                      className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      CPF ou CNPJ *
                    </label>
                    <input
                      required
                      value={signerDocument}
                      onChange={(e) => setSignerDocument(e.target.value)}
                      placeholder="000.000.000-00"
                      className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <SignaturePad onChange={setSignatureDataUrl} />

                <button
                  type="submit"
                  disabled={signing}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl text-zinc-950 font-extrabold text-sm py-3.5 transition shadow-xl"
                  style={{ backgroundColor: accent }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {signing
                    ? 'Registrando assinatura...'
                    : `Aprovar Proposta (${formatBRL(totals.pixTotal)})`}
                </button>
              </form>
            )}
          </div>

          {/* Right: Real EMV Pix Payment Box */}
          <div
            id="pagamento-pix"
            className="lg:col-span-5 print-surface rounded-2xl border-2 border-emerald-500/40 bg-zinc-900/80 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-display font-bold text-white">Pagamento no Pix</h2>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                {proposal.pix_discount_percent}% OFF aplicado
              </span>
            </div>

            {/* Deposit vs Full toggle */}
            {proposal.deposit_percent < 100 && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-950 border border-zinc-800 no-print">
                <button
                  type="button"
                  onClick={() => handleTogglePayFull(false)}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                    !payFull ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Sinal ({proposal.deposit_percent}%)
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePayFull(true)}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition ${
                    payFull ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Valor Total (100%)
                </button>
              </div>
            )}

            <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal selecionado</span>
                <span className="line-through tabular-nums">{formatBRL(totals.subtotal)}</span>
              </div>
              {totals.savings > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Economia no Pix</span>
                  <span className="font-semibold tabular-nums">- {formatBRL(totals.savings)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-300">
                <span>Total final no Pix</span>
                <span className="font-bold tabular-nums">{formatBRL(totals.pixTotal)}</span>
              </div>
              <div className="flex justify-between items-baseline border-t border-zinc-800 pt-2.5 mt-2">
                <span className="font-semibold text-white">
                  {payFull ? 'Valor a pagar agora' : `Sinal para iniciar (${proposal.deposit_percent}%)`}
                </span>
                <span className="text-2xl font-display font-extrabold text-emerald-400 tabular-nums">
                  {formatBRL(chargeAmount)}
                </span>
              </div>
            </div>

            {/* Real QR Code */}
            {updatingPix ? (
              <div className="py-10 text-center text-xs text-zinc-400">Atualizando QR Code Pix...</div>
            ) : pix?.qrDataUrl ? (
              <div className="space-y-3">
                <div className="bg-white rounded-2xl p-3.5 w-52 mx-auto shadow-lg">
                  <img
                    src={pix.qrDataUrl}
                    alt="QR Code Pix Oficial"
                    className="w-full h-auto rounded-lg"
                  />
                </div>
                <p className="text-[11px] text-center text-zinc-400">
                  Escaneie com o app do seu banco — o valor de{' '}
                  <strong className="text-white">{formatBRL(chargeAmount)}</strong> já vem preenchido.
                </p>

                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="no-print w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm py-3 transition"
                >
                  {copiedPix ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedPix ? 'Código Pix Copiado!' : 'Copiar Pix Copia e Cola'}
                </button>

                <button
                  type="button"
                  onClick={handleConfirmPixWhatsApp}
                  className="no-print w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-semibold text-xs py-2.5 transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  {pixClaimed
                    ? 'Comprovante sinalizado! Reabrir WhatsApp'
                    : 'Já fiz o Pix — Enviar Comprovante no WhatsApp'}
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-4 text-xs text-zinc-400 text-center">
                Chave Pix do emissor não configurada.
              </div>
            )}

            <div className="text-[11px] text-zinc-500 text-center pt-1">
              Recebedor: <span className="text-zinc-300">{seller.company_name}</span>
              {seller.document_id ? ` • ${seller.document_id}` : ''}
            </div>
          </div>
        </section>

        {/* Powered by viral loop footer */}
        <div className="no-print pt-6 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-emerald-400" />
            Proposta gerada com <strong className="text-zinc-300">FechaPix</strong>
          </span>
          <Link to="/" className="text-emerald-400 hover:underline font-medium">
            Crie propostas com Pix automático para seu negócio →
          </Link>
        </div>
      </main>
    </div>
  );
}
