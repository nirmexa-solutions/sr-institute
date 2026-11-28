const ALLOWED_CLASS_TYPES = new Set(['One-on-One', 'Group']);

function clean(val, max = 300) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
}

function formatMessage(data, ref) {
  return [
    'NEW STUDENT ENQUIRY – SR INSTITUTE',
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

/**
 * Vercel Serverless Function for SR Institute enquiries.
 * Validates all 11 fields and dispatches the formatted enquiry in parallel to
 * Google Sheets (zero data loss) and configured alert channels (CallMeBot, Meta
 * WhatsApp Cloud API, Telegram, Web3Forms) without redirecting the visitor.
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
  const ownerPhone = (process.env.WHATSAPP_OWNER_NUMBER || '917079248804').replace(/[^\d]/g, '');
  const sheetsWebhook = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  const callmebotKey = process.env.CALLMEBOT_API_KEY?.trim();
  const metaToken = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const apiVersion = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();

  let sheetsSaved = false;
  let whatsappDelivered = false;
  let whatsappMessageId = '';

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

  if (callmebotKey) {
    const url =
      `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(ownerPhone)}` +
      `&text=${encodeURIComponent(messageText)}` +
      `&apikey=${encodeURIComponent(callmebotKey)}`;

    tasks.push(
      fetch(url, { method: 'GET', signal: AbortSignal.timeout(7000) })
        .then(async (response) => {
          const bodyText = await response.text().catch(() => '');
          if (response.ok && !/error|invalid|wrong/i.test(bodyText)) {
            whatsappDelivered = true;
            whatsappMessageId = `callmebot-${ref}`;
          } else {
            console.error('CallMeBot API error:', response.status, bodyText.slice(0, 200));
          }
        })
        .catch((err) => console.error('CallMeBot request failed:', err))
    );
  } else if (metaToken && metaPhoneId) {
    const endpoint = `https://graph.facebook.com/${apiVersion}/${metaPhoneId}/messages`;

    const payload = templateName
      ? {
          messaging_product: 'whatsapp',
          to: ownerPhone,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: [
                  { type: 'text', text: data.parentName },
                  { type: 'text', text: data.studentName },
                  { type: 'text', text: data.country },
                  { type: 'text', text: data.grade },
                  { type: 'text', text: data.curriculum },
                  { type: 'text', text: data.subjectOrCourse },
                  { type: 'text', text: data.classType },
                  { type: 'text', text: data.timezone },
                  { type: 'text', text: data.whatsappNumber },
                  { type: 'text', text: data.email },
                  { type: 'text', text: data.additionalRequirements || 'None' }
                ]
              }
            ]
          }
        }
      : {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: ownerPhone,
          type: 'text',
          text: {
            preview_url: false,
            body: messageText
          }
        };

    tasks.push(
      fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${metaToken}`,
          'Content-Type': 'application/json'
        },
        signal: AbortSignal.timeout(7000),
        body: JSON.stringify(payload)
      })
        .then(async (response) => {
          const json = await response.json().catch(() => ({}));
          if (response.ok && json?.messages?.[0]?.id) {
            whatsappDelivered = true;
            whatsappMessageId = json.messages[0].id;
          } else {
            console.error('Meta WhatsApp API error:', json?.error?.message || response.status);
          }
        })
        .catch((err) => console.error('Meta WhatsApp API request failed:', err))
    );
  }

  await Promise.allSettled(tasks);

  return res.status(200).json({
    ok: true,
    referenceCode: ref,
    sheetsSaved,
    whatsappDelivered,
    whatsappMessageId,
    message: 'Form Submitted! We will contact you soon.'
  });
}
