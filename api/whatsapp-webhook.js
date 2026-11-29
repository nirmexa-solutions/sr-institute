/**
 * Meta WhatsApp Cloud API Webhook Endpoint — /api/whatsapp-webhook
 * Handles:
 *  1. GET: Meta webhook verification challenge (hub.verify_token -> hub.challenge)
 *  2. POST: Delivery status updates (sent, delivered, read, failed) & incoming messages
 */
export default async function handler(req, res) {
  const expectedToken = (process.env.WHATSAPP_VERIFY_TOKEN || 'sr_institute_wa_verify_2026').trim();

  if (req.method === 'GET') {
    const mode = req.query?.['hub.mode'];
    const token = req.query?.['hub.verify_token'];
    const challenge = req.query?.['hub.challenge'];

    if (mode === 'subscribe' && token === expectedToken && challenge) {
      res.setHeader('Content-Type', 'text/plain');
      return res.status(200).send(String(challenge));
    }

    return res.status(403).json({ ok: false, message: 'Webhook verification failed' });
  }

  if (req.method === 'POST') {
    const body = req.body || {};
    const entries = Array.isArray(body.entry) ? body.entry : [];

    for (const entry of entries) {
      const changes = Array.isArray(entry.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change?.value || {};

        if (Array.isArray(value.statuses)) {
          for (const st of value.statuses) {
            if (st.status === 'failed' || Array.isArray(st.errors)) {
              console.error('WhatsApp delivery FAILED:', JSON.stringify({
                id: st.id,
                recipient: st.recipient_id,
                status: st.status,
                errors: st.errors
              }));
            } else {
              console.log('WhatsApp delivery status:', JSON.stringify({
                id: st.id,
                recipient: st.recipient_id,
                status: st.status,
                timestamp: st.timestamp
              }));
            }
          }
        }

        if (Array.isArray(value.messages)) {
          for (const msg of value.messages) {
            console.log('WhatsApp incoming message:', JSON.stringify({
              from: msg.from,
              id: msg.id,
              type: msg.type,
              text: msg.text?.body
            }));
          }
        }
      }
    }

    return res.status(200).send('EVENT_RECEIVED');
  }

  return res.status(405).json({ ok: false, message: 'Method not allowed' });
}
