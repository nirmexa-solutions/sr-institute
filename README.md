# SR Institute Website (Vercel Ready + Official Meta WhatsApp Cloud API)

A clean, responsive, SEO-optimised website for **SR Institute – Global Online Learning & Skill Development Academy** (*Learn Beyond Boundaries*). Built with semantic HTML5, modern CSS3, Vanilla ES6+ JavaScript, and a Vercel Serverless Function ([api/enquiries.js](api/enquiries.js)) using the **Official Meta WhatsApp Business Cloud API**.

## Setup Official Meta WhatsApp Cloud API (Option B)

When a parent submits the enquiry form, the website shows **"Form Submitted! We will contact you soon."** without redirecting away, and `api/enquiries.js` sends the enquiry directly to `+91 70792 48804` via Meta's Graph API.

1. In [Meta for Developers](https://developers.facebook.com/), create a Business App and add **WhatsApp**.
2. Copy your **Phone Number ID** and generate a **Permanent System User Access Token** (with `whatsapp_business_messaging` permission).
3. *(Recommended for business-initiated alerts)* Create an approved utility message template in WhatsApp Manager with 11 body variables (`{{1}}`–`{{11}}` matching Parent Name, Student Name, Country, Grade, Curriculum, Programme, Mode, Time Zone, WhatsApp, Email, Requirements).
4. In **Vercel -> Project Settings -> Environment Variables**, add:
   - `WHATSAPP_OWNER_NUMBER` = `917079248804`
   - `WHATSAPP_CLOUD_API_TOKEN` = `<your-meta-permanent-token>`
   - `WHATSAPP_PHONE_NUMBER_ID` = `<your-phone-number-id>`
   - `WHATSAPP_TEMPLATE_NAME` = `<your-approved-template-name>` *(optional; omit during 24h test window)*
   - `WHATSAPP_API_VERSION` = `v21.0`

## Free Deployment on Vercel

```powershell
npx vercel --prod
```
