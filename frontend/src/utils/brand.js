export const BRAND = {
  name: 'DSADeck',
  domain: 'dsadeck.dev',
  url: 'https://dsadeck.dev/',
  email: 'hello@dsadeck.dev',
  githubUrl: 'https://github.com/Aryan-Patel-CSE',
  linkedinUrl: 'https://www.linkedin.com/in/aryan-patel-470931430/',
};

export const IS_APPLE_PLATFORM =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');

export const SHORTCUT_KBD = IS_APPLE_PLATFORM ? '⌘K' : 'Ctrl K';
export const SHORTCUT_LABEL = IS_APPLE_PLATFORM ? '⌘+K' : 'Ctrl+K';

export function readStorageWithLegacy(key, legacyKey) {
  try {
    const val = localStorage.getItem(key);
    if (val !== null) return val;
    if (legacyKey) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy !== null) {
        localStorage.setItem(key, legacy);
        return legacy;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

export function removeStorageWithLegacy(key, legacyKey) {
  try {
    localStorage.removeItem(key);
    if (legacyKey) localStorage.removeItem(legacyKey);
  } catch {
    // Ignore storage errors
  }
}

export function getSafeExternalUrl(url) {
  if (typeof url !== 'string') return '#';
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return '#';
  } catch {
    return '#';
  }
}
