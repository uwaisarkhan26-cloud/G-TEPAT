import { ClassItem } from '../types';
import { isSukanRabuTarget, SUKAN_RABU_QR_CONFIG } from '../data/initialData';

export interface QrMatchResult {
  matched: boolean;
  isSukanRabu: boolean;
  className: string | null;
  cleanedPayload: string;
}

/**
 * Extracts the scan parameter from a URL payload (including query or hash params)
 * or returns the trimmed uppercase plain text payload.
 */
export const extractQrPayloadToken = (rawText: string): string => {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return '';

  try {
    if (trimmed.includes('?') || /^https?:\/\//i.test(trimmed)) {
      const parsedUrl = new URL(trimmed, typeof window !== 'undefined' ? window.location.href : 'https://g-tepat.netlify.app');
      const fromSearch =
        parsedUrl.searchParams.get('scan') ||
        parsedUrl.searchParams.get('kelas') ||
        parsedUrl.searchParams.get('class') ||
        parsedUrl.searchParams.get('code') ||
        parsedUrl.searchParams.get('qr');
      if (fromSearch) {
        return decodeURIComponent(fromSearch).trim().toUpperCase();
      }
      if (parsedUrl.hash && parsedUrl.hash.includes('?')) {
        const hashQuery = parsedUrl.hash.slice(parsedUrl.hash.indexOf('?') + 1);
        const hashParams = new URLSearchParams(hashQuery);
        const fromHash =
          hashParams.get('scan') ||
          hashParams.get('kelas') ||
          hashParams.get('class') ||
          hashParams.get('code') ||
          hashParams.get('qr');
        if (fromHash) {
          return decodeURIComponent(fromHash).trim().toUpperCase();
        }
      }
    }
  } catch {
    // Fallback to raw payload
  }

  try {
    return decodeURIComponent(trimmed).trim().toUpperCase();
  } catch {
    return trimmed.toUpperCase();
  }
};

/**
 * Strictly resolves a scanned QR payload or class label to an official SK Kepawa class.
 * Never silently falls back to 1 JINGGA when unmatched.
 */
export const resolveClassFromQrPayload = (
  rawText: string,
  classes: ClassItem[]
): QrMatchResult => {
  const cleanedPayload = extractQrPayloadToken(rawText);
  if (!cleanedPayload) {
    return { matched: false, isSukanRabu: false, className: null, cleanedPayload: '' };
  }

  if (isSukanRabuTarget(cleanedPayload)) {
    return {
      matched: true,
      isSukanRabu: true,
      className: SUKAN_RABU_QR_CONFIG.nama,
      cleanedPayload
    };
  }

  const cleanNoSpace = cleanedPayload.replace(/[\s\-_]/g, '');

  // Pass 1: exact matches (QR code, class name, compact form)
  const exactMatch = classes.find((c) => {
    const cUpper = c.nama.trim().toUpperCase();
    const cNoSpace = cUpper.replace(/[\s\-_]/g, '');
    const cCode = (c.qr_code || `SKK-2027-${cNoSpace}`).trim().toUpperCase();
    const cCodeNoSpace = cCode.replace(/[\s\-_]/g, '');

    return (
      cleanedPayload === cCode ||
      cleanedPayload === cUpper ||
      cleanNoSpace === cNoSpace ||
      cleanNoSpace === cCodeNoSpace
    );
  });
  if (exactMatch) {
    return { matched: true, isSukanRabu: false, className: exactMatch.nama, cleanedPayload };
  }

  // Pass 2: contains full QR code or class name token
  const containsMatch = classes.find((c) => {
    const cUpper = c.nama.trim().toUpperCase();
    const cNoSpace = cUpper.replace(/[\s\-_]/g, '');
    const cCode = (c.qr_code || `SKK-2027-${cNoSpace}`).trim().toUpperCase();
    return (
      cleanedPayload.includes(cCode) ||
      cleanedPayload.includes(cUpper) ||
      cleanNoSpace.includes(cNoSpace)
    );
  });
  if (containsMatch) {
    return { matched: true, isSukanRabu: false, className: containsMatch.nama, cleanedPayload };
  }

  // Pass 3: unambiguous "TAHUN X" or "DARJAH X" (or year + class color word)
  const yearMatch = /\b(?:TAHUN|DARJAH|THN|DRJ|T|D)\s*([1-6])\b/i.exec(cleanedPayload) ||
    /(?:TAHUN|DARJAH|THN|DRJ)([1-6])/i.exec(cleanNoSpace);
  if (yearMatch) {
    const yearNum = Number(yearMatch[1]);
    const sameYearClasses = classes.filter((c) => Number(c.darjah) === yearNum);
    if (sameYearClasses.length === 1) {
      return { matched: true, isSukanRabu: false, className: sameYearClasses[0].nama, cleanedPayload };
    }
    const colorMatched = sameYearClasses.find((c) => {
      const parts = c.nama.trim().toUpperCase().split(/\s+/);
      const colorWord = parts[1] || '';
      return colorWord.length >= 3 && cleanedPayload.includes(colorWord);
    });
    if (colorMatched) {
      return { matched: true, isSukanRabu: false, className: colorMatched.nama, cleanedPayload };
    }
  }

  // Pass 4: unique class color name alone (e.g. "UNGU", "JINGGA", "BIRU", "HIJAU", "KUNING", "MERAH")
  const colorMatches = classes.filter((c) => {
    const parts = c.nama.trim().toUpperCase().split(/\s+/);
    const colorWord = parts[1] || '';
    if (colorWord.length < 4) return false;
    return new RegExp(`\\b${colorWord}\\b`, 'i').test(cleanedPayload);
  });
  if (colorMatches.length === 1) {
    return { matched: true, isSukanRabu: false, className: colorMatches[0].nama, cleanedPayload };
  }

  return { matched: false, isSukanRabu: false, className: null, cleanedPayload };
};
