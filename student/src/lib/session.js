// 2 kun (millisekundlarda: 2 * 24 * 60 * 60 * 1000 = 172,800,000 ms)
export const SESSION_TIMEOUT_MS = 2 * 24 * 60 * 60 * 1000;

export function isSessionExpired(storageKey) {
  const lastActiveStr = localStorage.getItem(storageKey);
  if (!lastActiveStr) return false;
  const lastActive = parseInt(lastActiveStr, 10);
  if (isNaN(lastActive)) return false;
  return Date.now() - lastActive > SESSION_TIMEOUT_MS;
}

export function touchSession(storageKey) {
  localStorage.setItem(storageKey, String(Date.now()));
}

export function clearSession(storageKey) {
  localStorage.removeItem(storageKey);
}

export function setupSessionHeartbeat(storageKey, onExpire) {
  touchSession(storageKey);

  const intervalId = setInterval(() => {
    touchSession(storageKey);
  }, 15000);

  let lastThrottled = Date.now();
  const handleActivity = () => {
    const now = Date.now();
    if (now - lastThrottled > 5000) {
      lastThrottled = now;
      touchSession(storageKey);
    }
  };

  const handleBeforeUnload = () => {
    touchSession(storageKey);
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      touchSession(storageKey);
    } else if (document.visibilityState === 'visible') {
      if (isSessionExpired(storageKey)) {
        if (typeof onExpire === 'function') {
          onExpire();
        }
      } else {
        touchSession(storageKey);
      }
    }
  };

  const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
  events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));
  window.addEventListener('beforeunload', handleBeforeUnload);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  return () => {
    clearInterval(intervalId);
    events.forEach((evt) => window.removeEventListener(evt, handleActivity));
    window.removeEventListener('beforeunload', handleBeforeUnload);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}

export async function saveCredentialToBrowser(identifier, password, name) {
  if (typeof window !== 'undefined' && window.PasswordCredential && navigator.credentials?.store) {
    try {
      const cred = new window.PasswordCredential({
        id: identifier,
        password: password,
        name: name || identifier,
      });
      await navigator.credentials.store(cred);
    } catch {
      // Brauzer qo'llab-quvvatlamasa yoki rad etsa jim o'tkazib yuborish
    }
  }
}
