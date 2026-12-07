import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, Palette, QrCode, Save, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { PixData, User } from '../types';

const COLOR_PRESETS = [
  { name: 'Esmeralda', hex: '#10b981' },
  { name: 'Ciano', hex: '#06b6d4' },
  { name: 'Violeta', hex: '#8b5cf6' },
  { name: 'Âmbar Ouro', hex: '#f59e0b' },
  { name: 'Rosa Editorial', hex: '#ec4899' },
  { name: 'Azul Corporativo', hex: '#3b82f6' },
];

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [companyName, setCompanyName] = useState(user?.company_name || '');
  const [tagline, setTagline] = useState(user?.company_tagline || '');
  const [documentId, setDocumentId] = useState(user?.document_id || '');
  const [whatsapp, setWhatsapp] = useState(user?.whatsapp || '');
  const [pixKey, setPixKey] = useState(user?.pix_key || '');
  const [pixKeyType, setPixKeyType] = useState<'auto' | 'phone' | 'cpf' | 'cnpj' | 'email' | 'random'>('auto');
  const [pixCity, setPixCity] = useState(user?.pix_city || 'SAO PAULO');
  const [brandColor, setBrandColor] = useState(user?.brand_color || '#10b981');
  const [revenueGoal, setRevenueGoal] = useState(user?.revenue_goal || 10000);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testPix, setTestPix] = useState<(PixData & { normalizedKey?: string }) | null>(null);
  const [copiedTest, setCopiedTest] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await api<{ user: User }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          company_name: companyName,
          company_tagline: tagline,
          document_id: documentId,
          whatsapp,
          pix_key: pixKey,
          pix_key_type: pixKeyType,
          pix_city: pixCity,
          brand_color: brandColor,
          revenue_goal: revenueGoal,
        }),
      });
      setUser(res.user);
      setPixKey(res.user.pix_key);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const generateTestPix = async () => {
    setCopiedTest(false);
    const res = await api<{ pix: PixData; normalizedPixKey?: string }>('/api/public/checkout-pix', {
      method: 'POST',
      body: JSON.stringify({
        planName: 'Teste Pix',
        amount: 1.0,
        pixKey: pixKey || user?.email,
        pixKeyType,
        companyName,
        pixCity,
      }),
    });
    setTestPix({ ...res.pix, normalizedKey: res.normalizedPixKey });
  };

  const copyTestPix = async () => {
    if (!testPix?.brCode) return;
    await navigator.clipboard.writeText(testPix.brCode);
    setCopiedTest(true);
    setTimeout(() => setCopiedTest(false), 2000);
  };

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      <div>
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
          Marca White-Label & Chave Pix
        </h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          Todos os QR Codes Pix e cabeçalhos das suas propostas usam automaticamente estes dados.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
            <h2 className="text-base font-display font-bold text-white">Identidade da Empresa</h2>
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Seu nome</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Nome da marca / empresa</label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Subtítulo / Especialidade</label>
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">CPF ou CNPJ</label>
                <input
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  WhatsApp comercial (com DDD)
                </label>
                <input
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="5511999998888"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/50 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-emerald-400" />
              <h2 className="text-base font-display font-bold text-white">
                Recebimento Pix Oficial (Banco Central EMV)
              </h2>
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Tipo da Chave Pix</label>
                <select
                  value={pixKeyType}
                  onChange={(e) =>
                    setPixKeyType(e.target.value as 'auto' | 'phone' | 'cpf' | 'cnpj' | 'email' | 'random')
                  }
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-sm text-white"
                >
                  <option value="auto">Auto-detectar</option>
                  <option value="phone">Celular (+55)</option>
                  <option value="cpf">CPF</option>
                  <option value="cnpj">CNPJ</option>
                  <option value="email">E-mail</option>
                  <option value="random">Chave Aleatória</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-zinc-400 mb-1">
                  Sua Chave Pix real (para celular, ex: +5521984740684)
                </label>
                <input
                  required
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="+5521999998888 ou CPF/CNPJ/E-mail"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-emerald-300 font-medium"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Cidade (sem acento)</label>
                <input
                  value={pixCity}
                  onChange={(e) => setPixCity(e.target.value)}
                  placeholder="RIO DE JANEIRO"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white uppercase"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Meta de Faturamento (R$)</label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={revenueGoal}
                  onChange={(e) => setRevenueGoal(Number(e.target.value))}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-sm text-white font-bold tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-emerald-400" />
              <h2 className="text-base font-display font-bold text-white">
                Cor Principal das Propostas
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setBrandColor(c.hex)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
                    brandColor === c.hex
                      ? 'border-white bg-zinc-800 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: c.hex }} />
                  {c.name}
                </button>
              ))}
              <input
                type="color"
                value={brandColor}
                onChange={(e) => setBrandColor(e.target.value)}
                className="h-8 w-10 rounded-lg bg-zinc-950 border border-zinc-800 cursor-pointer"
                title="Escolher cor personalizada"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm px-6 py-3 transition shadow-lg shadow-emerald-500/20"
          >
            {saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saving ? 'Salvando...' : saved ? 'Configurações Salvas!' : 'Salvar Configurações'}
          </button>
        </div>

        {/* Live Pix Validator */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-display font-bold text-white">
              Testar seu QR Code Pix Real (R$ 1,00)
            </h3>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Valide se sua chave Pix está correta escaneando um QR Code de teste de R$ 1,00 direto
            no aplicativo do seu banco.
          </p>
          <button
            type="button"
            onClick={generateTestPix}
            className="w-full rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-semibold text-xs py-2.5 transition"
          >
            Gerar QR Code de Teste (R$ 1,00)
          </button>

          {testPix?.qrDataUrl && (
            <div className="space-y-3 pt-2">
              {testPix.normalizedKey && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-300 text-center">
                  Chave formatada (BCB): <strong className="font-mono">{testPix.normalizedKey}</strong>
                </div>
              )}
              <div className="bg-white rounded-2xl p-3 w-48 mx-auto">
                <img src={testPix.qrDataUrl} alt="QR Code de Teste" className="w-full h-auto" />
              </div>
              <button
                type="button"
                onClick={copyTestPix}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs py-2.5 transition"
              >
                {copiedTest ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedTest ? 'Copia e Cola copiado!' : 'Copiar Pix Copia e Cola (R$ 1,00)'}
              </button>
              <p className="text-[10px] font-mono text-zinc-400 bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 break-all">
                {testPix.brCode}
              </p>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Dica: alguns bancos bloqueiam transferir Pix para a própria conta — se aparecer erro
                no mesmo banco, teste lendo de outra conta bancária.
              </p>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
