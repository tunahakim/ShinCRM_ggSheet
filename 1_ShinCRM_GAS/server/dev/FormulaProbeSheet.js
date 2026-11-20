/**
 * Sheet thử cho phép đo "live model của Sheets có phản ánh công thức tự tính lại không". Sheet không có tên bắt đầu bằng `!` nên `shinOnEdit` không coi là sheet xem, và nằm riêng khỏi dữ liệu khách.
 */

var FORMULA_PROBE_SHEET = 'Dò công thức';

/** Dựng sheet thử: hàng 1 mang mã cột lõi để bộ đọc nhận ra lưới, cột A là công thức đổi theo giây và ngẫu nhiên. Chạy lại được. */
function devFormulaProbeSetup() {
  var book = shinOpenBook();
  var sheet = book.getSheetByName(FORMULA_PROBE_SHEET) || book.insertSheet(FORMULA_PROBE_SHEET);
  sheet.clear();
  sheet.getRange('A1').setValue('@CUS_MA_KH');
  sheet.getRange('A2').setFormula('="CUS-"&SECOND(NOW())');
  sheet.getRange('A3').setFormula('="CUS-"&INT(RAND()*1000)');
  sheet.getRange('A4').setValue('CUS-CODINH');
  SpreadsheetApp.flush();
  var shown = sheet.getRange('A1:A4').getDisplayValues().join(' | ');
  var formulas = sheet.getRange('A2:A3').getFormulas().join(' | ');
  var report = 'Locale: ' + book.getSpreadsheetLocale() + ' Hiển thị: ' + shown + ' Công thức: ' + formulas + '. Sheet "' + FORMULA_PROBE_SHEET + '" gid=' + sheet.getSheetId() + ' (A2 đổi theo giây, A3 ngẫu nhiên, A4 cố định)';
  console.log(report);
  return report;
}

/** Xóa sheet thử sau khi đo. */
function devFormulaProbeRemove() {
  var book = shinOpenBook();
  var sheet = book.getSheetByName(FORMULA_PROBE_SHEET);
  if (!sheet) { return 'Không có sheet "' + FORMULA_PROBE_SHEET + '" để xóa'; }
  book.deleteSheet(sheet);
  return 'Đã xóa sheet "' + FORMULA_PROBE_SHEET + '"';
}
