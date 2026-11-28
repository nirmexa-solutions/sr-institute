# SR Institute Website (Vercel Ready + Direct WhatsApp Alerts)

A clean, responsive, SEO-optimised website for **SR Institute – Global Online Learning & Skill Development Academy** (*Learn Beyond Boundaries*). Built with semantic HTML5, modern CSS3, Vanilla ES6+ JavaScript, and a Vercel Serverless Function ([api/enquiries.js](api/enquiries.js)) supporting **CallMeBot** (recommended, 2-minute free setup) or **Meta WhatsApp Cloud API**.

## Setup Direct WhatsApp Alerts via CallMeBot (Recommended)

When a parent submits the enquiry form, the website shows **"Form Submitted! We will contact you soon."** without redirecting away, and `api/enquiries.js` sends the formatted enquiry directly to `+91 70792 48804`:

1. On your phone (`+91 70792 48804`), add **`+34 610 08 06 60`** (CallMeBot) to your contacts.
2. Send this exact WhatsApp message to that contact:
   `I allow callmebot to send me messages`
3. CallMeBot replies within ~30 seconds with your **6-digit `apikey`**.
4. In **Vercel -> Project Settings -> Environment Variables**, add:
   - `WHATSAPP_OWNER_NUMBER` = `917079248804`
   - `CALLMEBOT_API_KEY` = `<your-callmebot-apikey>`
5. **Redeploy** in Vercel.

## Google Sheets Backup (Zero Data Loss)

1. Open [Google Sheets](https://sheets.google.com), create a new sheet, and go to **Extensions → Apps Script**.
2. Paste this script and click **Save**:
   ```javascript
   function doPost(e) {
     var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
     var d = JSON.parse(e.postData.contents);
     if (sheet.getLastRow() === 0) {
       sheet.appendRow(['Timestamp', 'Ref', 'Parent Name', 'Student Name', 'Country', 'Grade', 'Curriculum', 'Programme', 'Mode', 'Time Zone', 'WhatsApp', 'Email', 'Requirements', 'Source']);
     }
     sheet.appendRow([d.timestamp, d.referenceCode, d.parentName, d.studentName, d.country, d.grade, d.curriculum, d.subjectOrCourse, d.classType, d.timezone, d.whatsappNumber, d.email, d.additionalRequirements, d.source]);
     return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
   }
   ```
3. Click **Deploy → New deployment → Web app**, set **Who has access** to **Anyone**, click **Deploy**, and copy the **Web app URL**.
4. In **Vercel → Project Settings → Environment Variables**, add:
   - `GOOGLE_SHEETS_WEBHOOK_URL` = `<your-web-app-url>`

## Free Deployment on Vercel

```powershell
npx vercel --prod
```
