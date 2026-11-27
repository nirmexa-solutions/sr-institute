let cachedConfig = null;

/**
 * Fetches site configuration from static JSON for zero-backend hosting (Firebase / Vercel).
 * @returns {Promise<object>}
 */
export async function getSiteConfig() {
  if (cachedConfig) return cachedConfig;
  try {
    const res = await fetch('/data/site-config.json', { headers: { Accept: 'application/json' } });
    if (res.ok) {
      cachedConfig = await res.json();
      return cachedConfig;
    }
  } catch {
    // Ignore
  }
  cachedConfig = {};
  return cachedConfig;
}

/**
 * Fetches editable JSON content ('courses', 'tutors', 'testimonials', 'announcements').
 * @param {string} type
 * @returns {Promise<any>}
 */
export async function getCmsContent(type) {
  const res = await fetch(`/data/${encodeURIComponent(type)}.json`, {
    headers: { Accept: 'application/json' }
  });
  return res.json();
}
