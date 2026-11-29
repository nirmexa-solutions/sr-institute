/**
 * TEMPORARY DIAGNOSTIC ENDPOINT — /api/wa-test
 * Finds exact template language code and tests all variants.
 * DELETE THIS FILE once WhatsApp is confirmed working.
 */
export default async function handler(req, res) {
  const metaToken   = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const ownerPhone  = (process.env.WHATSAPP_OWNER_NUMBER || '917079248804').replace(/[^\d]/g, '');
  const apiVersion  = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';

  if (!metaToken || !metaPhoneId) {
    return res.status(500).json({ error: 'Missing env vars' });
  }

  const endpoint = `https://graph.facebook.com/${apiVersion}/${metaPhoneId}/messages`;
  const headers  = { Authorization: `Bearer ${metaToken}`, 'Content-Type': 'application/json' };

  // ── STEP 1: Fetch phone number's WABA ID, then list all templates ──────────
  let templateListResult = null;
  let wabaId = null;
  try {
    // Get WABA ID from phone number ID
    const phoneRes = await fetch(
      `https://graph.facebook.com/${apiVersion}/${metaPhoneId}?fields=id,display_phone_number,name_status,quality_rating,account_mode,platform_type,verified_name`,
      { headers: { Authorization: `Bearer ${metaToken}` }, signal: AbortSignal.timeout(8000) }
    );
    const phoneJson = await phoneRes.json().catch(() => ({}));
    templateListResult = { phoneInfo: phoneJson };

    // Try to get templates via business account
    const bizRes = await fetch(
      `https://graph.facebook.com/${apiVersion}/${metaPhoneId}?fields=id,name,platform_type,throughput,webhook_configuration`,
      { headers: { Authorization: `Bearer ${metaToken}` }, signal: AbortSignal.timeout(8000) }
    );
    const bizJson = await bizRes.json().catch(() => ({}));
    templateListResult.bizInfo = bizJson;

    // List templates — try phone number ID as WABA ID (sometimes same)
    const tplRes = await fetch(
      `https://graph.facebook.com/${apiVersion}/${metaPhoneId}/message_templates?name=sr_new_enquiry&limit=5`,
      { headers: { Authorization: `Bearer ${metaToken}` }, signal: AbortSignal.timeout(8000) }
    );
    const tplJson = await tplRes.json().catch(() => ({}));
    templateListResult.templates_via_phoneId = tplJson;
  } catch (e) {
    templateListResult = { error: e.message };
  }

  // ── STEP 2: Try ALL possible language codes ────────────────────────────────
  const allLangCodes = ['en', 'en_US', 'en_GB', 'en_IN', 'en_AU', 'en_CA'];
  const dummyComponents = [{
    type: 'body',
    parameters: [
      { type: 'text', text: 'Test Parent' },
      { type: 'text', text: 'Test Student' },
      { type: 'text', text: 'India' },
      { type: 'text', text: 'Grade 5' },
      { type: 'text', text: 'CBSE' },
      { type: 'text', text: 'Math Champ' },
      { type: 'text', text: 'One-on-One' },
      { type: 'text', text: 'IST' },
      { type: 'text', text: '+91 90000 00000' },
      { type: 'text', text: 'test@example.com' },
      { type: 'text', text: 'Diagnostic test - ignore' }
    ]
  }];

  const langResults = [];
  for (const lCode of allLangCodes) {
    const payload = {
      messaging_product: 'whatsapp',
      to: ownerPhone,
      type: 'template',
      template: { name: 'sr_new_enquiry', language: { code: lCode }, components: dummyComponents }
    };
    const r = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(7000) });
    const j = await r.json().catch(() => ({}));
    const result = { lang: lCode, status: r.status, ok: r.ok, errorCode: j?.error?.code, errorMsg: j?.error?.message, msgId: j?.messages?.[0]?.id };
    langResults.push(result);
    if (r.ok) break; // Stop at first success
  }

  // ── STEP 3: Text fallback (always works within 24h window) ────────────────
  const textRes = await fetch(endpoint, {
    method: 'POST', headers, signal: AbortSignal.timeout(7000),
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: ownerPhone,
      type: 'text',
      text: { preview_url: false, body: '[SR Institute WA-TEST] Text fallback works. Template language results above.' }
    })
  });
  const textJson = await textRes.json().catch(() => ({}));

  return res.status(200).json({
    envCheck: {
      hasToken: Boolean(metaToken),
      tokenPrefix: metaToken?.slice(0, 12) + '...',
      phoneId: metaPhoneId,
      ownerPhone,
      apiVersion
    },
    templateListResult,
    langResults,
    textFallback: { status: textRes.status, ok: textRes.ok, msgId: textJson?.messages?.[0]?.id, error: textJson?.error }
  });
}
