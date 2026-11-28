# SR Institute Website (Vercel Ready + Direct WhatsApp Alerts)

A clean, responsive, SEO-optimised website for **SR Institute – Global Online Learning & Skill Development Academy** (*Learn Beyond Boundaries*). Built with semantic HTML5, modern CSS3, Vanilla ES6+ JavaScript, and a Vercel Serverless Function ([api/enquiries.js](api/enquiries.js)) supporting **CallMeBot** (recommended, 2-minute free setup) or **Meta WhatsApp Cloud API**.

## Setup Direct WhatsApp Alerts via CallMeBot (Recommended)

When a parent submits the enquiry form, the website shows **"Form Submitted! We will contact you soon."** without redirecting away, and `api/enquiries.js` sends the formatted enquiry directly to `+91 70792 48804`:

1. On your phone (`+91 70792 48804`), add **`+34 644 71 91 96`** (CallMeBot) to your contacts.
2. Send this exact WhatsApp message to that contact:
   `I allow callmebot to send me messages`
3. CallMeBot replies within ~30 seconds with your **6-digit `apikey`**.
4. In **Vercel -> Project Settings -> Environment Variables**, add:
   - `WHATSAPP_OWNER_NUMBER` = `917079248804`
   - `CALLMEBOT_API_KEY` = `<your-callmebot-apikey>`
5. **Redeploy** in Vercel.

## Free Deployment on Vercel

```powershell
npx vercel --prod
```
