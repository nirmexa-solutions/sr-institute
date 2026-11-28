/**
 * SR Institute — Google Apps Script: Enquiry Form → Google Sheets
 * ================================================================
 * HOW TO USE:
 *  1. Open your Google Sheet → Extensions → Apps Script
 *  2. Delete any existing code, paste this entire file, then Save (Ctrl+S)
 *  3. Click "Deploy" → "New deployment"
 *     - Type: Web App
 *     - Execute as: Me
 *     - Who has access: Anyone
 *  4. Click "Deploy" → copy the Web App URL
 *  5. In Vercel Dashboard → Project → Settings → Environment Variables:
 *     Add: GOOGLE_SHEETS_WEBHOOK_URL = <paste URL here>
 *  6. Redeploy on Vercel (Deployments tab → "Redeploy")
 *  7. Submit a test form → check the Sheet for a new row!
 *
 * SHEET COLUMNS (auto-created on first submission):
 *  Timestamp | Ref Code | Parent Name | Student Name | Country |
 *  Grade | Curriculum | Programme | Mode | Time Zone |
 *  WhatsApp | Email | Additional Requirements | Source
 */

const SHEET_NAME = 'Enquiries'; // Change if you want a different tab name

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);

    // Auto-create sheet with headers on first run
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      const headers = [
        'Timestamp',
        'Reference Code',
        'Parent Name',
        'Student Name',
        'Country',
        'Grade',
        'Curriculum / Board',
        'Programme / Subject',
        'Learning Mode',
        'Preferred Time Zone',
        'WhatsApp Number',
        'Email Address',
        'Additional Requirements',
        'Source'
      ];
      sheet.appendRow(headers);

      // Style the header row
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground('#1a469b');
      headerRange.setFontColor('#ffffff');
      headerRange.setFontWeight('bold');
      headerRange.setFontSize(11);
      sheet.setFrozenRows(1);

      // Auto-resize columns
      sheet.autoResizeColumns(1, headers.length);
    }

    // Format timestamp to IST (India Standard Time, UTC+5:30)
    const now = new Date(data.timestamp || new Date().toISOString());
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istTime = new Date(now.getTime() + istOffset);
    const formattedTime = Utilities.formatDate(istTime, 'UTC', 'dd-MMM-yyyy HH:mm:ss') + ' IST';

    // Append enquiry row
    sheet.appendRow([
      formattedTime,
      data.referenceCode || '',
      data.parentName || '',
      data.studentName || '',
      data.country || '',
      data.grade || '',
      data.curriculum || '',
      data.subjectOrCourse || '',
      data.classType || '',
      data.timezone || '',
      data.whatsappNumber || '',
      data.email || '',
      data.additionalRequirements || '',
      data.source || 'SR Institute Website'
    ]);

    // Alternate row shading for readability
    const lastRow = sheet.getLastRow();
    if (lastRow % 2 === 0) {
      sheet.getRange(lastRow, 1, 1, 14).setBackground('#f0f4ff');
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, row: lastRow }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    console.error('SR Sheets webhook error:', err);
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Test function — run manually in Apps Script editor to verify the sheet works
function testWebhook() {
  const mockEvent = {
    postData: {
      contents: JSON.stringify({
        timestamp: new Date().toISOString(),
        referenceCode: 'SR-TEST001',
        parentName: 'Test Parent',
        studentName: 'Test Student',
        country: 'India',
        grade: 'Grade 8',
        curriculum: 'CBSE',
        subjectOrCourse: 'Mathematics Tutoring',
        classType: 'One-on-One',
        timezone: 'IST (India Standard Time, UTC+5:30)',
        whatsappNumber: '+91 70792 48804',
        email: 'test@srinstitute.com',
        additionalRequirements: 'Weekend sessions preferred',
        source: 'Test (Apps Script)'
      })
    }
  };
  const result = doPost(mockEvent);
  Logger.log(result.getContent());
}
