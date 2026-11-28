# SR Institute Website (Vercel Ready + Instant Enquiry Alerts)

A clean, responsive, SEO-optimised website for **SR Institute – Global Online Learning & Skill Development Academy** (*Learn Beyond Boundaries*). Built with semantic HTML5, modern CSS3, Vanilla ES6+ JavaScript, and a Vercel Serverless Function ([api/enquiries.js](api/enquiries.js)) supporting **Telegram Bot**, **Web3Forms Email**, **CallMeBot WhatsApp**, and **Meta WhatsApp Cloud API**.

## Option 1: Instant Phone Alerts via Telegram Bot (Fastest & 100% Free)

1. Open Telegram, search **`@BotFather`**, send `/newbot`, and copy the **Bot Token**.
2. Search **`@userinfobot`**, send `/start`, and copy your **Id** (`TELEGRAM_CHAT_ID`).
3. Open your new bot in Telegram and tap **Start**.
4. In **Vercel -> Project Settings -> Environment Variables**, add:
   - `TELEGRAM_BOT_TOKEN` = `<your-bot-token>`
   - `TELEGRAM_CHAT_ID` = `<your-chat-id>`

## Option 2: Free Email Alerts via Web3Forms (15 Seconds)

1. Go to [web3forms.com](https://web3forms.com/), enter your email, and copy the **Access Key**.
2. In **Vercel -> Project Settings -> Environment Variables**, add:
   - `WEB3FORMS_ACCESS_KEY` = `<your-web3forms-access-key>`

## Option 3: CallMeBot WhatsApp (When Bot Is Online)

1. Save **`+34 610 08 06 60`** on `+91 70792 48804` and send `I allow callmebot to send me messages`.
2. Add `WHATSAPP_OWNER_NUMBER=917079248804` and `CALLMEBOT_API_KEY=<apikey>` in Vercel.

## Free Deployment on Vercel

```powershell
npx vercel --prod
```
