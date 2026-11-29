/**
 * TEMPORARY DIAGNOSTIC ENDPOINT — /api/wa-test
 * Calls Meta WhatsApp API directly and returns the full raw response.
 * DELETE THIS FILE once WhatsApp is confirmed working.
 */
export default async function handler(req, res) {
  const metaToken   = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const ownerPhone  = (process.env.WHATSAPP_OWNER_NUMBER || '917079248804').replace(/[^\d]/g, '');
  const apiVersion  = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim() || 'sr_new_enquiry';

  if (!metaToken || !metaPhoneId) {
    return res.status(500).json({ error: 'Missing WHATSAPP_CLOUD_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID env vars' });
  }

  const endpoint = `https://graph.facebook.com/${apiVersion}/${metaPhoneId}/messages`;
  const headers  = { Authorization: `Bearer ${metaToken}`, 'Content-Type': 'application/json' };

  const results = [];

  // Test 1: Template with 11 params, lang=en
  const t1 = {
    messaging_product: 'whatsapp',
    to: ownerPhone,
    type: 'template',
    template: {
      name: 'sr_new_enquiry',
      language: { code: 'en' },
      components: [{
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
          { type: 'text', text: 'Test submission - please ignore' }
        ]
      }]
    }
  };
  const r1 = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(t1), signal: AbortSignal.timeout(8000) });
  const j1 = await r1.json().catch(() => ({}));
  results.push({ test: `template:sr_new_enquiry:en (11 params)`, status: r1.status, ok: r1.ok, body: j1 });

  // Only run test 2 if test 1 failed
  if (!r1.ok) {
    // Test 2: Template without components (no params)
    const t2 = {
      messaging_product: 'whatsapp',
      to: ownerPhone,
      type: 'template',
      template: { name: 'sr_new_enquiry', language: { code: 'en' } }
    };
    const r2 = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(t2), signal: AbortSignal.timeout(8000) });
    const j2 = await r2.json().catch(() => ({}));
    results.push({ test: 'template:sr_new_enquiry:en (no params)', status: r2.status, ok: r2.ok, body: j2 });

    // Test 3: Text message fallback
    const t3 = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: ownerPhone,
      type: 'text',
      text: { preview_url: false, body: 'SR Institute diagnostic test message. If you receive this, text fallback is working.' }
    };
    const r3 = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(t3), signal: AbortSignal.timeout(8000) });
    const j3 = await r3.json().catch(() => ({}));
    results.push({ test: 'text_fallback', status: r3.status, ok: r3.ok, body: j3 });

    // Test 4: en_US language code
    const t4 = { ...t1, template: { ...t1.template, language: { code: 'en_US' } } };
    const r4 = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(t4), signal: AbortSignal.timeout(8000) });
    const j4 = await r4.json().catch(() => ({}));
    results.push({ test: 'template:sr_new_enquiry:en_US (11 params)', status: r4.status, ok: r4.ok, body: j4 });
  }

  return res.status(200).json({
    envCheck: {
      hasToken: Boolean(metaToken),
      tokenPrefix: metaToken ? metaToken.slice(0, 12) + '...' : 'MISSING',
      phoneId: metaPhoneId || 'MISSING',
      ownerPhone,
      templateName,
      apiVersion,
      endpoint
    },
    results
  });
}
