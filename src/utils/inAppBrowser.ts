export interface InAppBrowserInfo {
  isInApp: boolean;
  appName: string | null;
}

const IN_APP_PATTERNS: Array<{ pattern: RegExp; name: string }> = [
  { pattern: /WhatsApp/i, name: 'WhatsApp' },
  { pattern: /Telegram/i, name: 'Telegram' },
  { pattern: /FBAN|FBAV|FB_IAB/i, name: 'Facebook' },
  { pattern: /Instagram/i, name: 'Instagram' },
  { pattern: /Line\//i, name: 'LINE' },
  { pattern: /MicroMessenger/i, name: 'WeChat' },
  { pattern: /\bwv\b/i, name: 'WebView' }
];

export function detectInAppBrowser(): InAppBrowserInfo {
  if (typeof navigator === 'undefined' || !navigator.userAgent) {
    return { isInApp: false, appName: null };
  }
  const ua = navigator.userAgent;
  for (const entry of IN_APP_PATTERNS) {
    if (entry.pattern.test(ua)) {
      return { isInApp: true, appName: entry.name };
    }
  }
  return { isInApp: false, appName: null };
}
