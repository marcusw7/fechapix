/**
 * Official Brazilian Pix BR Code (EMV QRCPS-MPM) payload generator.
 * Compliant with Banco Central do Brasil specification (CRC16-CCITT 0x1021).
 */

function stripAccentsAndClean(str, maxLen) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 \-\.]/g, '')
    .trim()
    .slice(0, maxLen);
}

function formatTLV(id, value) {
  const str = String(value);
  const len = String(str.length).padStart(2, '0');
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

export function normalizePixKey(key) {
  if (!key) return '';
  const trimmed = String(key).trim();
  // Email or random UUID key: keep as is
  if (trimmed.includes('@') || /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-/.test(trimmed)) {
    return trimmed;
  }
  // Phone starting with +55
  if (trimmed.startsWith('+')) {
    return '+' + trimmed.replace(/\D/g, '');
  }
  // CPF (11 digits) or CNPJ (14 digits) formatted with punctuation
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 || digits.length === 14) {
    return digits;
  }
  return trimmed;
}

export function generatePixBrCode({
  pixKey,
  merchantName = 'FECHAPIX',
  merchantCity = 'SAO PAULO',
  amount = 0,
  txid = 'FECHAPIX01',
  description = '',
}) {
  const cleanKey = normalizePixKey(pixKey);
  if (!cleanKey) {
    return '';
  }

  const cleanName = stripAccentsAndClean(merchantName, 25).toUpperCase() || 'RECEBEDOR';
  const cleanCity = stripAccentsAndClean(merchantCity, 15).toUpperCase() || 'SAO PAULO';
  const cleanTxid =
    String(txid || '***')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 25) || '***';
  const cleanDesc = stripAccentsAndClean(description, 40);

  let merchantAccountInfo = formatTLV('00', 'br.gov.bcb.pix') + formatTLV('01', cleanKey);
  if (cleanDesc) {
    merchantAccountInfo += formatTLV('02', cleanDesc);
  }

  let payload = '';
  payload += formatTLV('00', '01'); // Payload Format Indicator
  payload += formatTLV('26', merchantAccountInfo); // Merchant Account Information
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
