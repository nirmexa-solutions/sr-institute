/**
 * TEMPORARY TOKEN EXPIRY CHECK — /api/token-check
 * Calls Meta /debug_token and returns ONLY expiry/validity metadata (never the token).
 */
export default async function handler(req, res) {
  const token = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const apiVersion = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';

  if (!token) {
    return res.status(500).json({ ok: false, error: 'WHATSAPP_CLOUD_API_TOKEN is missing in Vercel' });
  }

  try {
    const url = `https://graph.facebook.com/${apiVersion}/debug_token?input_token=${encodeURIComponent(token)}&access_token=${encodeURIComponent(token)}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const json = await r.json().catch(() => ({}));
    const d = json?.data;

    if (!r.ok || !d) {
      return res.status(200).json({ ok: false, status: r.status, error: json?.error || json });
    }

    return res.status(200).json({
      ok: true,
      isValid: Boolean(d.is_valid),
      type: d.type || 'unknown',
      appId: d.app_id,
      application: d.application,
      neverExpires: d.expires_at === 0,
      expiresAt: d.expires_at ? new Date(d.expires_at * 1000).toISOString() : 'Never',
      dataAccessExpiresAt: d.data_access_expires_at ? new Date(d.data_access_expires_at * 1000).toISOString() : 'Never',
      scopes: d.scopes || []
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Request failed' });
  }
}
