export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Nunca';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const diffMin = Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
  if (diffMin < 1) return 'agora há pouco';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `há ${diffH}h`;
  const diffD = Math.round(diffH / 24);
  return `há ${diffD} dia${diffD > 1 ? 's' : ''}`;
}

export function getPublicProposalUrl(slug: string): string {
  return `${window.location.origin}/p/${slug}`;
}

export function buildWhatsAppLink(phone: string, text: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  const full = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  const encoded = encodeURIComponent(text);
  return full ? `https://wa.me/${full}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export const STATUS_META: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  draft: {
    label: 'Rascunho',
    className: 'bg-zinc-800/80 text-zinc-300 border-zinc-700/80',
    dot: 'bg-zinc-400',
  },
  sent: {
    label: 'Enviada',
    className: 'bg-sky-500/10 text-sky-300 border-sky-500/30',
    dot: 'bg-sky-400',
  },
  viewed: {
    label: 'Visualizada 🔥',
    className: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  approved: {
    label: 'Assinada',
    className: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
    dot: 'bg-violet-400',
  },
  paid: {
    label: 'Paga no Pix',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
  expired: {
    label: 'Expirada',
    className: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-400',
  },
};
