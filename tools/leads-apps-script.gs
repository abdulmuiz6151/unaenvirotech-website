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
 * Data deletion (added 2 Jan 2027, needed for the promises in the privacy notice):
 * 5. Updating an old copy? Paste this whole file over it and Save. No new deployment is needed for the steps below.
 * 6. Reload the sheet. A new menu "Privacy" appears:
 *    - "Delete one person's data": type a phone number or email, check the list, confirm.
 *    - "Switch on automatic clean-up": press once. Each month it deletes enquiries older than 24 months,
 *      except rows with Yes in the column "Client (Yes = keep)".
 * After deleting a person here, also delete the notice email in Gmail, the booking in Calendar, and the record in UEMS.
 *
 * The website sends each enquiry form and self-check form here. Rows are added to the first sheet tab.
 */
var NOTIFY_EMAIL = '';   // leave empty to send the email notice to the Google account that owns this script
var TIMEZONE = 'Asia/Kuala_Lumpur';
var HEADERS = ['Received (MYT)', 'Type', 'Name', 'Company', 'Phone', 'Email', 'Interest', 'Message',
  'Self-check score', 'Self-check band', 'Self-check answers', 'Marketing consent', 'Page', 'Language', 'Sent via', 'Client (Yes = keep)'];
var KEEP_MONTHS = 24;    // must match section 7 of the privacy notice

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

// ---- Privacy menu ----
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Privacy')
    .addItem("Delete one person's data", 'deletePerson')
    .addItem('Switch on automatic clean-up', 'startCleanUp').addToUi();
}

function deletePerson() {
  var ui = SpreadsheetApp.getUi();
  var a = ui.prompt("Delete one person's data", 'Phone number or email address:', ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  var found = withRows_(function (r) { return samePerson_(r, a.getResponseText()); }, false);
  if (!found.length) { ui.alert('No rows found. Check the number or email.'); return; }
  var list = found.slice(0, 20).map(function (r) { return [r[2], r[3], r[4], r[5]].filter(String).join(', '); }).join('\n');
  if (ui.alert('Delete ' + found.length + ' row(s) for good?', list, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var n = withRows_(function (r) { return samePerson_(r, a.getResponseText()); }, true).length;
  ui.alert(n + ' row(s) deleted. Now delete the notice email in Gmail, any booking in Calendar, and the record in UEMS.');
}

function startCleanUp() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'cleanUp') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('cleanUp').timeBased().onMonthDay(1).atHour(3).create();
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  sh.getRange(1, HEADERS.length).setValue(HEADERS[HEADERS.length - 1]);
  SpreadsheetApp.getUi().alert('Done. Enquiries older than ' + KEEP_MONTHS + ' months are deleted on the 1st of each month. Type Yes in the last column for clients you must keep.');
}

function cleanUp() {
  var limit = new Date(); limit.setMonth(limit.getMonth() - KEEP_MONTHS);
  return withRows_(function (r) {
    var d = r[0] instanceof Date ? r[0] : new Date(String(r[0]).replace(' ', 'T') + ':00+08:00');
    return !isNaN(d) && d < limit && !/^y/i.test(String(r[HEADERS.length - 1] || '').trim());
  }, true).length;
}

// Same email, or same phone number however it was typed (012..., 6012..., +60 12-...).
function samePerson_(r, q) {
  q = String(q || '').trim().toLowerCase();
  if (q.indexOf('@') > 0) return String(r[5]).trim().toLowerCase() === q;
  var tel = function (v) { return String(v).replace(/\D/g, '').replace(/^60|^0/, ''); };
  return tel(q).length >= 7 && tel(r[4]) === tel(q);
}

// Returns the rows that match; with del = true also deletes them, from the bottom up.
function withRows_(test, del) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0], last = sh.getLastRow(), out = [];
    if (last < 2) return out;
    var rows = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
    for (var i = rows.length - 1; i >= 0; i--) if (test(rows[i])) { out.push(rows[i]); if (del) sh.deleteRow(i + 2); }
    return out;
  } finally { lock.releaseLock(); }
}

// Trim, cut to length, and stop spreadsheet formulas (text starting with = + - @ is stored as plain text).
function clean_(v, n) {
  var s = String(v == null ? '' : v).trim().slice(0, n || 500);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function out_(m) { return ContentService.createTextOutput(m); }
