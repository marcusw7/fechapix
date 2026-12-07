/**
 * Official Brazilian Pix BR Code (EMV QRCPS-MPM) payload generator.
 * Compliant with Banco Central do Brasil (Manual de Padrões para Iniciação do Pix).
 */

function stripAccentsAndClean(str, maxLen) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function formatTLV(id, value) {
  const str = String(value);
  const byteLen = Buffer.byteLength(str, 'utf8');
  const len = String(byteLen).padStart(2, '0');
  return `${id}${len}${str}`;
}

export function crc16CCITT(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function isValidCPF(digits) {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  let rem = (sum * 10) % 11;
  if (rem === 10) rem = 0;
  if (rem !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
  rem = (sum * 10) % 11;
  if (rem === 10) rem = 0;
  return rem === Number(digits[10]);
}

export function isValidCNPJ(digits) {
  if (!/^\d{14}$/.test(digits) || /^(\d)\1{13}$/.test(digits)) return false;
  const calc = (base, weights) => {
    const sum = base.split('').reduce((acc, ch, i) => acc + Number(ch) * weights[i], 0);
    const rem = sum % 11;
    return rem < 2 ? 0 : 11 - rem;
  };
  const d1 = calc(digits.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = calc(digits.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === Number(digits[12]) && d2 === Number(digits[13]);
}

export function normalizePixKey(key, explicitType = 'auto') {
  if (!key) return '';
  const trimmed = String(key).trim();

  if (explicitType === 'email') return trimmed.toLowerCase();
  if (explicitType === 'random') return trimmed.toLowerCase();
  if (explicitType === 'cpf' || explicitType === 'cnpj') return trimmed.replace(/\D/g, '');
  if (explicitType === 'phone') {
    const d = trimmed.replace(/\D/g, '');
    if (d.startsWith('55') && (d.length === 12 || d.length === 13)) return `+${d}`;
    return `+55${d}`;
  }

  // Auto-detection following BCB DICT rules
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  if (/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.replace(/\D/g, '');
  }

  const digits = trimmed.replace(/\D/g, '');
  const looksLikePhoneFormatting = trimmed.includes('(') || trimmed.includes(')');

  // 12 or 13 digits starting with 55 -> Brazilian phone with country code
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    return `+${digits}`;
  }

  // 14 digits -> CNPJ
  if (digits.length === 14 && isValidCNPJ(digits)) {
    return digits;
  }

  // 11 digits: distinguish CPF vs Brazilian mobile phone (DDD + 9xxxxxxxx)
  if (digits.length === 11) {
    if (!looksLikePhoneFormatting && isValidCPF(digits)) {
      return digits;
    }
    // Mobile phone in Brazil must be E.164 with +55
    return `+55${digits}`;
  }

  // 10 digits -> Brazilian landline phone
  if (digits.length === 10) {
    return `+55${digits}`;
  }

  return trimmed;
}

export function generatePixBrCode({
  pixKey,
  pixKeyType = 'auto',
  merchantName = 'FECHAPIX',
  merchantCity = 'SAO PAULO',
  amount = 0,
  txid = '***',
  description = '',
}) {
  const cleanKey = normalizePixKey(pixKey, pixKeyType);
  if (!cleanKey) {
    return '';
  }

  const cleanName = stripAccentsAndClean(merchantName, 25).toUpperCase() || 'RECEBEDOR';
  const cleanCity = stripAccentsAndClean(merchantCity, 15).toUpperCase() || 'SAO PAULO';

  // Use '***' for maximum compatibility across all Brazilian banks on static QR Codes
  const cleanTxid =
    txid === '***'
      ? '***'
      : String(txid || '***')
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 25) || '***';

  let merchantAccountInfo = formatTLV('00', 'br.gov.bcb.pix') + formatTLV('01', cleanKey);

  // Add optional description (Tag 02) only if it fits safely inside 99-char limit of Tag 26
  const cleanDesc = stripAccentsAndClean(description, 25);
  if (cleanDesc && merchantAccountInfo.length + cleanDesc.length + 4 <= 99) {
    merchantAccountInfo += formatTLV('02', cleanDesc);
  }

  let payload = '';
  payload += formatTLV('00', '01'); // Payload Format Indicator
  payload += formatTLV('26', merchantAccountInfo); // Merchant Account Information (Pix)
  payload += formatTLV('52', '0000'); // Merchant Category Code
  payload += formatTLV('53', '986'); // Currency BRL

  const numericAmount = Number(amount);
  if (Number.isFinite(numericAmount) && numericAmount > 0) {
    payload += formatTLV('54', numericAmount.toFixed(2));
  }

  payload += formatTLV('58', 'BR'); // Country Code
  payload += formatTLV('59', cleanName); // Merchant Name
  payload += formatTLV('60', cleanCity); // Merchant City
  payload += formatTLV('62', formatTLV('05', cleanTxid)); // Additional Data Field (TXID)
  payload += '6304'; // CRC16 header

  const crc = crc16CCITT(payload);
  return payload + crc;
}
