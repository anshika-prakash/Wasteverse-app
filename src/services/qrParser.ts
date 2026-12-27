export interface ParsedBinQR {
  validFormat: boolean;
  binId: string;
  expiryUnix: number;
  signature: string;
  expired: boolean;
}

export function parseBinQR(raw: string): ParsedBinQR {
  const trimmed = raw.trim();
  const parts = trimmed.split(':');
  if (parts.length !== 4 || parts[0] !== 'WV1') {
    return { validFormat: false, binId: '', expiryUnix: 0, signature: '', expired: false };
  }
  const [, binId, expiryStr, sig] = parts;
  const expiryUnix = Number(expiryStr);
  const nowUnix = Math.floor(Date.now() / 1000);
  const expired = Number.isFinite(expiryUnix) && expiryUnix > 0 && nowUnix > expiryUnix;
  return {
    validFormat: Boolean(binId && sig && Number.isFinite(expiryUnix)),
    binId,
    expiryUnix,
    signature: sig,
    expired,
  };
}