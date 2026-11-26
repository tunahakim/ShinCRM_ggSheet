/**
 * Dựng sheet xem tự do `Bảng phụ KH` trên Sheet DEV, gồm ba khối công thức mảng, mỗi khối một việc và chỉ chạy khi hộp kiểm B2 bật:
 * - A3: danh sách khách đang hoạt động (cột A là xương sống, hai khối sau tra theo cột này nên hàng không lệch được);
 * - B3: hai cột chuỗi chăm sóc của tôi, chuỗi gần nhất không giới hạn ngày và phần của chuỗi đó nằm trong N ngày;
 * - D3: giao dịch cuối của khách, chỉ lấy các cột có mã ghi ở hàng 1 từ D trở sang phải, theo đúng thứ tự đó.
 *
 * GAS không ghi sheet tự do khi vận hành, nên hàm này chỉ để dựng và nghiệm thu trên DEV; Sheet thật thì chủ dự án tự chép ba công thức sang. Công thức tìm cột bằng mã ở hàng 1 của Activity/Customer nên đổi chỗ cột không lệch; chỉ chữ cột cuối được nhúng lúc dựng, Activity hay Customer thêm cột ra ngoài chữ đó thì phải nới.
 *
 * Sau khi dựng, hàm tự tính lại bằng JS từ dữ liệu thô và so với kết quả công thức ở hai mức N, để công thức sai thì báo ra chứ không lặng lẽ cho số sai.
 */

var KANBAN_HELPER_SHEET = 'Bảng phụ KH';
var KANBAN_HELPER_N_DAYS = 30;
var KANBAN_HELPER_FIRST_PICK_COLUMN = 4;
var KANBAN_HELPER_DEFAULT_PICKS = ['@ACT_MA_GD', '@ACT_NGAY_LAM_VIEC', '@ACT_CONG_VIEC', '@ACT_NOI_DUNG_CV', '@ACT_SAN_PHAM', '@ACT_NGUOI_NHAP_LIEU'];

function devBuildKanbanHelper() {
  var book = shinOpenBook();
  var act = DATA_SCHEMA.activity;
  var cus = DATA_SCHEMA.customer;
  var actMap = readColumnMap(ENTITY_SHEETS.activity);
  var cusMap = readColumnMap(ENTITY_SHEETS.customer);
  var actLast = selectionColumnLetters(actMap.lastColumn);
  var cusLast = selectionColumnLetters(cusMap.lastColumn);
  var activities = kanbanHelperReadRows(book.getSheetByName(ENTITY_SHEETS.activity), actMap.lastColumn);
  var customers = kanbanHelperReadRows(book.getSheetByName(ENTITY_SHEETS.customer), cusMap.lastColumn);
  var idx = {
    kh: actMap.map[act.customerId.code] - 1, gd: actMap.map[act.id.code] - 1, wd: actMap.map[act.workDate.code] - 1,
    cr: actMap.map[act.createdAt.code] - 1, by: actMap.map[act.enteredBy.code] - 1, st: actMap.map[act.recordStatus.code] - 1,
    cusId: cusMap.map[cus.id.code] - 1, cusSt: cusMap.map[cus.recordStatus.code] - 1
  };

  var sheet = book.getSheetByName(KANBAN_HELPER_SHEET) || book.insertSheet(KANBAN_HELPER_SHEET);
  var kept = kanbanHelperKeptSettings(sheet);
  var picks = kept.picks.length ? kept.picks : KANBAN_HELPER_DEFAULT_PICKS;
  if (picks.indexOf(act.id.code) < 0) { picks = [act.id.code].concat(picks); }
  var me = kept.me || kanbanHelperMostCommonEnteredBy(activities, idx.by);
  var days = kept.days || KANBAN_HELPER_N_DAYS;

  sheet.clear();
  sheet.getRange(1, 1).setValue(cus.id.code);
  sheet.getRange(1, KANBAN_HELPER_FIRST_PICK_COLUMN, 1, picks.length).setValues([picks]);
  sheet.getRange(2, 1).setValue('Bật bảng phụ');
  sheet.getRange(2, 2).insertCheckboxes().setValue(true);
  var formulas = kanbanHelperFormulas(actLast, cusLast, me, days);
  sheet.getRange(3, 1).setFormula(kanbanHelperLocalize(sheet, formulas.customers));
  sheet.getRange(3, 2).setFormula(kanbanHelperLocalize(sheet, formulas.streaks));
  sheet.getRange(3, KANBAN_HELPER_FIRST_PICK_COLUMN).setFormula(kanbanHelperLocalize(sheet, formulas.lastActivity));
  kanbanHelperCopyFormats(book.getSheetByName(ENTITY_SHEETS.activity), sheet, actMap, picks);
  sheet.getRange(3, 1, 1, KANBAN_HELPER_FIRST_PICK_COLUMN - 1 + picks.length).setFontWeight('bold');
  sheet.setFrozenRows(3);

  var report = ['Đã dựng ' + KANBAN_HELPER_SHEET + ' (Activity A:' + actLast + ', Customer A:' + cusLast + '), Tên tôi = "' + me + '", cột lấy: ' + picks.join(', ') + '.'];
  [days, 60].forEach(function (n) {
    sheet.getRange(3, 2).setFormula(kanbanHelperLocalize(sheet, kanbanHelperFormulas(actLast, cusLast, me, n).streaks));
    SpreadsheetApp.flush();
    report = report.concat(kanbanHelperCheck(sheet, activities, customers, idx, me, n, picks.indexOf(act.id.code)));
  });
  sheet.getRange(3, 2).setFormula(kanbanHelperLocalize(sheet, formulas.streaks));
  report.push(kanbanHelperCheckSwitch(sheet));
  return report;
}

/** Dựng lại thì giữ ba thứ chủ dự án có thể đã chỉnh trên DEV: các mã cột ở hàng 1 từ D, và hai biến `myName`, `nDays` đọc lại từ công thức chuỗi ở B3. */
function kanbanHelperKeptSettings(sheet) {
  if (sheet.getLastColumn() < 1) { return { picks: [], me: '', days: 0 }; }
  var width = Math.max(1, sheet.getLastColumn() - KANBAN_HELPER_FIRST_PICK_COLUMN + 1);
  var picks = sheet.getRange(1, KANBAN_HELPER_FIRST_PICK_COLUMN, 1, width).getValues()[0].map(String).filter(function (c) { return c.charAt(0) === '@'; });
  var streaks = sheet.getRange(3, 2).getFormula();
  var me = streaks.match(/myName[,;]\s*"((?:[^"]|"")*)"/);
  var days = streaks.match(/nDays[,;]\s*(\d+)/);
  return { picks: picks, me: me ? me[1].replace(/""/g, '"') : '', days: days ? Number(days[1]) : 0 };
}

/**
 * Ba công thức, viết xuống dòng và thụt lề để chủ dự án đọc và sửa thẳng trong ô (Sheets giữ nguyên xuống dòng trong công thức).
 * `key` là ngày làm việc cộng lúc nhập thu nhỏ (/1e5 luôn < 1 ngày), nên so `key` là so ngày làm việc trước rồi mới đến lúc nhập.
 * Tên tôi (`myName`) và N ngày (`nDays`) là biến đầu công thức chuỗi, sửa thẳng trong ô; ô Người tạo trống tính là của tôi.
 * Chuỗi: mỗi giao dịch của tôi so với mốc giao dịch mới nhất của người khác cùng khách (không có thì -1); giữ cái sau mốc là chuỗi gần nhất, giữ thêm điều kiện trong N ngày là phần trong N ngày.
 * Giao dịch cuối lấy bằng VLOOKUP trên bảng đã xếp `key` giảm dần (VLOOKUP trả dòng khớp đầu tiên). Mã ở hàng 1 không có trong Activity thì XMATCH ra #N/A và cả khối báo lỗi, không lặng lẽ bỏ cột.
 */
function kanbanHelperFormulas(actLast, cusLast, me, days) {
  var a = DATA_SCHEMA.activity;
  var c = DATA_SCHEMA.customer;
  var activityRows = [
    '    h,    Activity!A1:' + actLast + '1,',
    '    raw,  Activity!A4:' + actLast + ',',
    '    ok,   (CHOOSECOLS(raw, XMATCH("' + a.customerId.code + '", h)) <> "")',
    '          * (CHOOSECOLS(raw, XMATCH("' + a.recordStatus.code + '", h)) <> "deleted"),',
    '    k,    FILTER(CHOOSECOLS(raw, XMATCH("' + a.customerId.code + '", h)), ok),',
    '    w,    FILTER(IFERROR(INT(CHOOSECOLS(raw, XMATCH("' + a.workDate.code + '", h))), 0), ok),',
    '    key,  w + FILTER(IFERROR(CHOOSECOLS(raw, XMATCH("' + a.createdAt.code + '", h)) * 1, 0), ok) / 100000,',
    '    ids,  FILTER($A$4:$A, $A$4:$A <> ""),'
  ];
  var customers = [
    '=ARRAYFORMULA(IF($B$2 <> TRUE, "",',
    '  LET(',
    '    h,    Customer!A1:' + cusLast + '1,',
    '    raw,  Customer!A4:' + cusLast + ',',
    '    id,   CHOOSECOLS(raw, XMATCH("' + c.id.code + '", h)),',
    '    st,   CHOOSECOLS(raw, XMATCH("' + c.recordStatus.code + '", h)),',
    '    VSTACK("Mã KH", FILTER(id, id <> "", st <> "deleted"))',
    '  )',
    '))'
  ];
  var streaks = [
    '=ARRAYFORMULA(IF($B$2 <> TRUE, "",',
    '  LET(',
    '    myName, "' + String(me).replace(/"/g, '""') + '",',
    '    nDays,  ' + Number(days) + ',',
    '    asOf,   TODAY(),'
  ].concat(activityRows, [
    '    p,    TRIM(FILTER(CHOOSECOLS(raw, XMATCH("' + a.enteredBy.code + '", h)), ok)),',
    '    mine, (p = myName) + (p = ""),',
    '    oth,  IFERROR(SORT(FILTER(HSTACK(k, key), mine = 0), 2, FALSE), HSTACK("", -1)),',
    '    mark, IFNA(VLOOKUP(k, oth, 2, FALSE), -1),',
    '    run,  IFERROR(FILTER(k, mine > 0, key > mark), ""),',
    '    runN, IFERROR(FILTER(k, mine > 0, key > mark, w > asOf - nDays), ""),',
    '    VSTACK(',
    '      HSTACK("Chuỗi gần nhất của tôi", "Chuỗi của tôi trong " & nDays & " ngày"),',
    '      HSTACK(COUNTIF(run, ids), COUNTIF(runN, ids))',
    '    )',
    '  )',
    '))'
  ]);
  var lastActivity = [
    '=ARRAYFORMULA(IF($B$2 <> TRUE, "",',
    '  LET('
  ].concat(activityRows, [
    '    codes, FILTER($D$1:$1, $D$1:$1 <> ""),',
    '    pos,   XMATCH(codes, h),',
    '    data,  FILTER(CHOOSECOLS(raw, pos), ok),',
    '    tbl,   SORT(HSTACK(k, data, key), COLUMNS(data) + 2, FALSE),',
    '    VSTACK(',
    '      CHOOSECOLS(Activity!A2:' + actLast + '2, pos),',
    '      IFNA(VLOOKUP(ids, tbl, SEQUENCE(1, COLUMNS(data), 2), FALSE), "")',
    '    )',
    '  )',
    '))'
  ]);
  return { customers: customers.join('\n'), streaks: streaks.join('\n'), lastActivity: lastActivity.join('\n') };
}

/**
 * `setFormula` nhận công thức theo vùng của Sheet: vùng dùng dấu phẩy thập phân (như vi_VN) thì đối số phân cách bằng `;`, viết `,` là lỗi phân tích `#ERROR!`. Nhận vùng bằng cách ghi 1.5 rồi đọc chữ hiển thị. Đổi thẳng mọi `,` được vì công thức không có chuỗi hay số thập phân nào chứa dấu phẩy.
 */
function kanbanHelperLocalize(sheet, formula) {
  var cell = sheet.getRange(2, 9);
  cell.setValue(1.5);
  var commaDecimal = cell.getDisplayValue().indexOf(',') >= 0;
  cell.clearContent();
  return commaDecimal ? formula.replace(/,/g, ';') : formula;
}

function kanbanHelperReadRows(sheet, lastColumn) {
  var rows = sheet.getLastRow() - SHEET_FIRST_DATA_ROW + 1;
  return rows > 0 ? sheet.getRange(SHEET_FIRST_DATA_ROW, 1, rows, lastColumn).getValues() : [];
}

function kanbanHelperMostCommonEnteredBy(activities, by) {
  var counts = {};
  activities.forEach(function (row) {
    var name = String(row[by] || '').trim();
    if (name) { counts[name] = (counts[name] || 0) + 1; }
  });
  var best = '';
  Object.keys(counts).forEach(function (name) { if (!best || counts[name] > counts[best]) { best = name; } });
  return best;
}

/** Định dạng số (ngày, tiền) chép theo mã lúc dựng; đổi mã ở hàng 1 sau đó thì cột mới giữ định dạng cũ, chạy lại hàm dựng để chép lại. */
function kanbanHelperCopyFormats(source, target, actMap, picks) {
  var rows = target.getMaxRows() - 3;
  picks.forEach(function (code, i) {
    var format = source.getRange(SHEET_FIRST_DATA_ROW, actMap.map[code], 1, 1).getNumberFormat();
    target.getRange(4, KANBAN_HELPER_FIRST_PICK_COLUMN + i, rows, 1).setNumberFormat(format);
  });
}

