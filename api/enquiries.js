const ALLOWED_CLASS_TYPES = new Set(['One-on-One', 'Group']);

function clean(val, max = 300) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function paramText(val, fallback = 'None', max = 500) {
  const cleaned = clean(String(val ?? ''), max);
  return cleaned || fallback;
}

function formatMessage(data, ref) {
  return [
    'NEW STUDENT ENQUIRY \u2013 SR INSTITUTE',
    `Ref: ${ref}`,
    '',
    `Parent Name: ${data.parentName}`,
    `Student Name: ${data.studentName}`,
    `Country: ${data.country}`,
    `Grade: ${data.grade}`,
    `Curriculum: ${data.curriculum}`,
    `Interested Programme: ${data.subjectOrCourse}`,
    `Learning Mode: ${data.classType}`,
    `Preferred Time Zone: ${data.timezone}`,
    `WhatsApp: ${data.whatsappNumber}`,
    `Email: ${data.email}`,
    `Additional Requirements: ${data.additionalRequirements || 'None'}`,
    '',
    `Source: ${data.source || 'SR Institute Website'}`
  ].join('\n');
}

async function sendMetaWhatsApp({ endpoint, token, ownerPhone, templateName, templateLang, data, messageText }) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  };

  const buildTemplatePayload = (name, langCode, withComponents = true) => {
    const payload = {
      messaging_product: 'whatsapp',
      to: ownerPhone,
      type: 'template',
      template: { name, language: { code: langCode } }
    };
    if (withComponents) {
      payload.template.components = [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: paramText(data.parentName) },
            { type: 'text', text: paramText(data.studentName) },
            { type: 'text', text: paramText(data.country) },
            { type: 'text', text: paramText(data.grade) },
            { type: 'text', text: paramText(data.curriculum) },
            { type: 'text', text: paramText(data.subjectOrCourse) },
            { type: 'text', text: paramText(data.classType) },
            { type: 'text', text: paramText(data.timezone) },
            { type: 'text', text: paramText(data.whatsappNumber) },
            { type: 'text', text: paramText(data.email) },
            { type: 'text', text: paramText(data.additionalRequirements, 'None') }
          ]
        }
      ];
    }
    return payload;
  };

  const sendRequest = async (payload) => {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(6500),
      body: JSON.stringify(payload)
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(json?.messages?.[0]?.id), json, status: res.status };
  };

  let lastError = '';

  // Priority order: sr_new_enquiry (confirmed active), then env var name if different
  const namesToTry = Array.from(new Set(['sr_new_enquiry', templateName].filter(Boolean)));
  // 'en' confirmed from Meta template screenshot; try en_US as fallback only
  const langsToTry = Array.from(new Set([templateLang || 'en', 'en', 'en_US']));

  for (const tName of namesToTry) {
    for (const lCode of langsToTry) {
      // Try with components (parameters) first
      const attempt = await sendRequest(buildTemplatePayload(tName, lCode, true));
      if (attempt.ok) {
        return { delivered: true, id: attempt.json.messages[0].id, mode: `template:${tName}:${lCode}`, error: '' };
      }
      lastError = attempt.json?.error?.message || `HTTP ${attempt.status}`;
      const isMissingTranslation = /132001|translation/i.test(lastError);

      // If param count mismatch or structure error, try without components
      if (!isMissingTranslation && /component|param|132012|132000/i.test(lastError)) {
        const attempt2 = await sendRequest(buildTemplatePayload(tName, lCode, false));
        if (attempt2.ok) {
          return { delivered: true, id: attempt2.json.messages[0].id, mode: `template_noparams:${tName}:${lCode}`, error: '' };
        }
        lastError = attempt2.json?.error?.message || lastError;
      }

      // Only keep trying other language codes if this was a translation/language error
      if (!isMissingTranslation) break;
    }
  }

  // Fallback to direct text message (works within 24h session window)
  const textTry = await sendRequest({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: ownerPhone,
    type: 'text',
    text: { preview_url: false, body: messageText }
  });

  if (textTry.ok) {
    return {
      delivered: true,
      id: textTry.json.messages[0].id,
      mode: 'text_fallback',
      error: `Template(s) [${namesToTry.join(', ')}] failed (${lastError}); sent text fallback`
    };
  }

  return {
    delivered: false,
    id: '',
    mode: 'failed',
    error: textTry.json?.error?.message || lastError || `HTTP ${textTry.status}`
  };
}

/**
 * Vercel Serverless Function for SR Institute enquiries.
 * Validates all 11 fields and dispatches to Google Sheets & WhatsApp in parallel.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const body = req.body || {};
  if (clean(body.website_url, 50) !== '') {
    return res.status(400).json({ ok: false, message: 'Invalid submission.' });
  }

  const data = {
    parentName: clean(body.parentName, 120),
    studentName: clean(body.studentName, 120),
    country: clean(body.country, 100),
    grade: clean(body.grade, 60),
    curriculum: clean(body.curriculum, 120),
    subjectOrCourse: clean(body.subjectOrCourse, 180),
    classType: clean(body.classType, 40),
    timezone: clean(body.timezone, 100),
    whatsappNumber: clean(body.whatsappNumber, 40),
    email: clean(body.email, 160),
    additionalRequirements: clean(body.additionalRequirements, 1200),
    source: clean(body.source, 120) || 'SR Institute Website'
  };

  if (
    data.parentName.length < 2 ||
    data.studentName.length < 2 ||
    !data.country ||
    !data.grade ||
    !data.curriculum ||
    !data.subjectOrCourse ||
    !ALLOWED_CLASS_TYPES.has(data.classType) ||
    !data.timezone ||
    !/^\+?[0-9\s\-()]{7,25}$/.test(data.whatsappNumber) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
  ) {
    return res.status(422).json({ ok: false, message: 'Please complete all required fields accurately.' });
  }

  const ref = `SR-${Date.now().toString(36).toUpperCase()}`;
  const messageText = formatMessage(data, ref);
  const rawOwners = process.env.WHATSAPP_OWNER_NUMBER || '918923644911';
  const ownerPhones = Array.from(
    new Set(
      rawOwners
        .split(',')
        .map((n) => n.replace(/[^\d]/g, ''))
        .filter((n) => n.length >= 7)
    )
  );
  if (!ownerPhones.length) ownerPhones.push('918923644911');
  const sheetsWebhook = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  const metaToken = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const apiVersion = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim();
  const callmebotKey = process.env.CALLMEBOT_API_KEY?.trim();

  let sheetsSaved = false;
  let whatsappDelivered = false;
  let whatsappMessageId = '';
  let whatsappMode = '';
  let whatsappError = '';

  const tasks = [];

  if (sheetsWebhook) {
    tasks.push(
      fetch(sheetsWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(7000),
        body: JSON.stringify({
          timestamp: new Date().toISOString(),
          referenceCode: ref,
          ...data
        })
      })
        .then((r) => {
          if (r.ok) sheetsSaved = true;
          else console.error('Google Sheets webhook error:', r.status);
        })
        .catch((err) => console.error('Google Sheets request failed:', err))
    );
  }

  if (metaToken && metaPhoneId) {
    const endpoint = `https://graph.facebook.com/${apiVersion}/${metaPhoneId}/messages`;
    for (const ownerPhone of ownerPhones) {
      tasks.push(
        sendMetaWhatsApp({
          endpoint,
          token: metaToken,
          ownerPhone,
          templateName,
          templateLang,
          data,
          messageText
        })
          .then((result) => {
            if (result.delivered) {
              whatsappDelivered = true;
              if (!whatsappMessageId) whatsappMessageId = result.id;
            } else {
              whatsappError = result.error || whatsappError;
              console.error(`Meta WhatsApp API error (${ownerPhone}):`, result.error);
            }
            whatsappMode = result.mode || whatsappMode;
          })
          .catch((err) => {
            whatsappError = err?.message || 'Meta request failed';
            console.error(`Meta WhatsApp API request failed (${ownerPhone}):`, err);
          })
      );
    }
  } else if (callmebotKey) {
    const primaryOwner = ownerPhones[0];
    const url =
      `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(primaryOwner)}` +
      `&text=${encodeURIComponent(messageText)}` +
      `&apikey=${encodeURIComponent(callmebotKey)}`;

    tasks.push(
      fetch(url, { method: 'GET', signal: AbortSignal.timeout(6500) })
        .then(async (response) => {
          const bodyText = await response.text().catch(() => '');
          if (response.ok && !/error|invalid|wrong/i.test(bodyText)) {
            whatsappDelivered = true;
            whatsappMessageId = `callmebot-${ref}`;
          } else {
            whatsappError = bodyText.slice(0, 120) || `HTTP ${response.status}`;
            console.error('CallMeBot API error:', response.status, whatsappError);
          }
        })
        .catch((err) => {
          whatsappError = err?.message || 'CallMeBot request failed';
          console.error('CallMeBot request failed:', err);
        })
    );
  } else {
    whatsappError = 'WhatsApp credentials not configured in environment variables.';
  }

  await Promise.allSettled(tasks);

  return res.status(200).json({
    ok: true,
    referenceCode: ref,
    sheetsSaved,
    whatsappDelivered,
    whatsappMessageId,
    message: 'Enquiry submitted successfully! We will contact you soon.'
  });
}
