/**
 * UNA Envirotech website leads -> Google Sheet (+ email notice)
 *
 * Setup (once):
 * 1. Create a new Google Sheet, e.g. "UNA Website Leads".
 * 2. In the sheet: Extensions > Apps Script. Delete the sample code and paste this whole file. Save.
 * 3. Deploy > New deployment > type "Web app".
 *    Execute as: Me.  Who has access: Anyone.  Deploy, then allow the permissions Google asks for.
 * 4. Copy the "Web app URL" (ends with /exec) and put it in build.py -> LEADS["endpoint"].
 *
 * The website sends each enquiry form and self-check form here. Rows are added to the first sheet tab.
 */
var NOTIFY_EMAIL = '';   // leave empty to send the email notice to the Google account that owns this script
var TIMEZONE = 'Asia/Kuala_Lumpur';
var HEADERS = ['Received (MYT)', 'Type', 'Name', 'Company', 'Phone', 'Email', 'Interest', 'Message',
  'Self-check score', 'Self-check band', 'Self-check answers', 'Marketing consent', 'Page', 'Language', 'Sent via'];

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return out_('ok');                 // honeypot filled = bot
    if (!d.t || Number(d.t) < 3000) return out_('ok'); // sent within 3 seconds of page load = bot
    var name = clean_(d.name, 120), phone = clean_(d.phone, 40), email = clean_(d.email, 160);
    if (!name || (!phone && !email)) return out_('missing');
    var row = [
      Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm'),
      clean_(d.type, 20), name, clean_(d.company, 160), phone, email,
      clean_(d.interest, 160), clean_(d.message, 2000),
      clean_(d.score, 10), clean_(d.band, 60), clean_(d.answers, 300),
      d.marketing ? 'Yes' : 'No', clean_(d.page, 200), clean_(d.lang, 5), clean_(d.via, 10)
    ];
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
      if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); }
      sh.appendRow(row);
    } finally { lock.releaseLock(); }
    var to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
    var subject = 'New website lead: ' + name + (row[3] ? ' (' + row[3] + ')' : '');
    var body = HEADERS.map(function (h, i) { return h + ': ' + row[i]; }).join('\n');
    MailApp.sendEmail(to, subject, body);
    return out_('ok');
  } catch (err) {
    return out_('error');
  }
}

function doGet() { return out_('UNA leads endpoint is running.'); }

// Trim, cut to length, and stop spreadsheet formulas (text starting with = + - @ is stored as plain text).
function clean_(v, n) {
  var s = String(v == null ? '' : v).trim().slice(0, n || 500);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function out_(m) { return ContentService.createTextOutput(m); }
