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
 * Validates all 11 fields and dispatches the formatted enquiry to all configured
 * notification channels (Telegram Bot, Web3Forms Email, CallMeBot WhatsApp,
 * and/or Meta WhatsApp Cloud API) without redirecting the visitor.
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
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const telegramChatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const web3formsKey = process.env.WEB3FORMS_ACCESS_KEY?.trim();
  const callmebotKey = process.env.CALLMEBOT_API_KEY?.trim();
  const metaToken = process.env.WHATSAPP_CLOUD_API_TOKEN?.trim();
  const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const apiVersion = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();

  let whatsappDelivered = false;
  let telegramDelivered = false;
  let emailDelivered = false;
  let whatsappMessageId = '';

  const tasks = [];

  if (telegramToken && telegramChatId) {
    tasks.push(
      fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: messageText
        })
      })
        .then(async (r) => {
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.ok) telegramDelivered = true;
          else console.error('Telegram API error:', j?.description || r.status);
        })
        .catch((err) => console.error('Telegram request failed:', err))
    );
  }

  if (web3formsKey) {
    tasks.push(
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: web3formsKey,
          subject: `New Student Enquiry (${ref}) – ${data.studentName} | SR Institute`,
          from_name: 'SR Institute Website',
          replyto: data.email,
          ...data,
          referenceCode: ref
        })
      })
        .then(async (r) => {
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.success) emailDelivered = true;
          else console.error('Web3Forms error:', j?.message || r.status);
        })
        .catch((err) => console.error('Web3Forms request failed:', err))
    );
  }

  if (callmebotKey) {
    const url =
      `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(ownerPhone)}` +
      `&text=${encodeURIComponent(messageText)}` +
      `&apikey=${encodeURIComponent(callmebotKey)}`;

    tasks.push(
      fetch(url, { method: 'GET' })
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

  await Promise.all(tasks);

  return res.status(200).json({
    ok: true,
    referenceCode: ref,
    whatsappDelivered,
    telegramDelivered,
    emailDelivered,
    whatsappMessageId,
    message: 'Form Submitted! We will contact you soon.'
  });
}
