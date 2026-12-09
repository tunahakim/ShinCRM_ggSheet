/**
 * Đọc ô thô và tờ nháp của một lần gọi GAS (tầng 1 đọc/ghi Sheet, tài liệu 06 Phần 2): hàng mã, số dòng, đối tượng sheet, múi giờ, các dòng đã đọc và cột đã đọc riêng.
 *
 * Tờ nháp sống cùng bản đọc kho DocumentProperties: chỉ có khi `documentStoreActive()`; vừa cầm khóa (`documentStoreRefresh`) thì bỏ phần của các sheet, hết lần gọi (`documentStoreClear`) thì bỏ hết. Ngoài lần gọi mọi hàm đọc thẳng Sheet. Sheet nào được nhớ do `sheetPolicy` quyết.
 * Công cụ ghi ô (`SheetCellWrite`) tự quên vùng vừa ghi và đánh dấu chờ `flush`; lần đọc Sheet kế tiếp `flush` trước, để Apps Script không trả về giá trị cũ của lệnh ghi còn gộp chờ.
 * Cạm bẫy: lệnh ghi gọi thẳng Google (không qua `SheetCellWrite`) chạm sheet được nhớ thì phần còn lại của lần gọi đọc giá trị cũ; test quét mã chặn mọi lệnh Google chạm ô ngoài tầng 1.
 * Hàm trả mảng thì trả bản sao, để bên gọi sửa mảng không làm bẩn tờ nháp.
 */
var SHEET_READ_COPY = { timezone: null, sheets: {}, pendingFlush: false };

function sheetReadCopyHolds(sheetName) { return sheetPolicy(sheetName).remembers; }

function sheetReadCopySlot(sheetName) {
  if (!documentStoreActive() || !sheetReadCopyHolds(sheetName)) { return null; }
  return SHEET_READ_COPY.sheets[sheetName] || (SHEET_READ_COPY.sheets[sheetName] = {});
}

/** Ngoài lần gọi không hỏi tên sheet, vì không có gì để nhớ. */
function sheetReadCopySlotOf(sheet) {
  return documentStoreActive() ? sheetReadCopySlot(sheet.getName()) : null;
}

/** Vừa cầm khóa: tiến trình khác có thể vừa ghi sheet kho trong lúc chờ. Múi giờ tệp không do writer nào đổi nên giữ. */
function sheetReadCopyRefresh() { SHEET_READ_COPY.sheets = {}; }

function sheetReadCopyClear() { SHEET_READ_COPY.timezone = null; SHEET_READ_COPY.sheets = {}; SHEET_READ_COPY.pendingFlush = false; }

/** Writer vừa chạm sheet kho (ngoài cửa ghi) gọi để lần đọc sau lấy lại từ Sheet. */
function sheetReadCopyDrop(sheetName) { delete SHEET_READ_COPY.sheets[sheetName]; }
/** Sheet kho theo tên, mở một lần cho mỗi lần gọi. */
function sheetReadSheet(sheetName) {
  var slot = sheetReadCopySlot(sheetName);
  if (slot && slot.sheet) { return slot.sheet; }
  var sheet = shinOpenBook().getSheetByName(sheetName);
  if (slot && sheet) { slot.sheet = sheet; }
  return sheet;
}

/** Mọi lệnh đọc Sheet của tầng 1 gọi ngay trước khi đọc: còn lệnh ghi chưa ép xuống thì ép một lần. */
function sheetReadCopyBeforeRead() {
  if (!SHEET_READ_COPY.pendingFlush) { return; }
  SHEET_READ_COPY.pendingFlush = false;
  SpreadsheetApp.flush();
}

/** Hàng 1 đã cắt khoảng trắng, dài đúng `getLastColumn()`. */
function sheetReadHeader(sheet) {
  var slot = sheetReadCopySlotOf(sheet);
  if (slot && slot.header) { return slot.header.slice(); }
  sheetReadCopyBeforeRead();
  var lastColumn = sheet.getLastColumn();
  var rows = slot && lastColumn >= 1 && sheet.getMaxRows() >= 2 ? 2 : 1; // trong lần gọi nhớ luôn hàng 2 (nhãn cột): thêm một hàng rẻ hơn thêm một lệnh
  var values = lastColumn < 1 ? [[]] : sheet.getRange(1, 1, rows, lastColumn).getValues(), header = values[0].map(sheetReadCellText);
  if (slot) { slot.header = header; if (rows === 2) { (slot.rows || (slot.rows = {}))[2] = values[1]; } }
  return header.slice();
}

function sheetReadCellText(cell) { return cell === null || cell === undefined ? '' : String(cell).trim(); }

/**
 * Đọc một sheet theo một yêu cầu dạng dữ liệu bằng ít lệnh Google nhất. Trả `{ header, lastRow, rows }`, `rows[số dòng]` là giá trị thô.
 * - `{ data: 'all' }`: một lệnh `getDataRange` cho hàng 1, dòng cuối và mọi dòng, rồi nhớ cả vào tờ nháp; hàng 1 dài đúng `getLastColumn()` như `sheetReadHeader`. Tờ nháp đã đủ thì không tốn lệnh nào.
 * - `{ rows: [...], lastRow: true }`: một lệnh từ hàng 1 tới dòng xa nhất, rộng hết lưới, cộng `getLastRow` khi xin. Hàng 1 bỏ ô trống cuối nên không vào tờ nháp. Cho sheet chỉ cần vài hàng đầu (sheet quản trị).
 * Đo trên GAS DEV: `getLastRow`, `getLastColumn` mỗi lệnh 60–90 ms và Google không nhớ hộ; `getMaxColumns` gần 0 ms; đọc A1 kiểu `'1:13'` vượt lưới không ném mà trả dòng rỗng.
 */
function sheetReadBlock(sheet, need) {
  return need.data === 'all' ? sheetReadWhole(sheet) : sheetReadTop(sheet, need.rows || [], !!need.lastRow);
}

function sheetReadWhole(sheet) {
  var slot = sheetReadCopySlotOf(sheet);
  var held = slot ? sheetReadCopyWhole(slot) : null;
  if (held) { return held; }
  sheetReadCopyBeforeRead();
  var values = sheet.getDataRange().getValues();
  var empty = values.length === 1 && values[0].length === 1 && sheetReadCellText(values[0][0]) === '';
  var block = { header: empty ? [] : values[0].map(sheetReadCellText), lastRow: empty ? 0 : values.length, rows: {} };
  for (var row = 2; row <= block.lastRow; row++) { block.rows[row] = values[row - 1]; }
  if (slot) {
    slot.header = block.header;
    slot.lastRow = block.lastRow;
    slot.rows = slot.rows || {};
    Object.keys(block.rows).forEach(function (row) { slot.rows[row] = block.rows[row]; });
  }
  return sheetReadBlockCopy(block);
}

/** Tờ nháp đã có hàng 1, dòng cuối và mọi dòng từ hàng 2 thì dựng lại khối từ đó; thiếu một dòng là `null`. */
function sheetReadCopyWhole(slot) {
  if (!slot.header || slot.lastRow === undefined) { return null; }
  var rows = {};
  for (var row = 2; row <= slot.lastRow; row++) {
    if (!slot.rows || !slot.rows[row]) { return null; }
    rows[row] = slot.rows[row];
  }
  return sheetReadBlockCopy({ header: slot.header, lastRow: slot.lastRow, rows: rows });
}

function sheetReadBlockCopy(block) {
  var rows = {};
  Object.keys(block.rows).forEach(function (row) { rows[row] = block.rows[row].slice(); });
  return { header: block.header.slice(), lastRow: block.lastRow, rows: rows };
}

function sheetReadTop(sheet, rowNumbers, wantsLastRow) {
  var lastRead = Math.max.apply(null, [1].concat(rowNumbers));
  sheetReadCopyBeforeRead();
  var values = sheet.getRange('1:' + lastRead).getValues();
  var header = values[0].map(sheetReadCellText);
  while (header.length && !header[header.length - 1]) { header.pop(); }
  var rows = {};
  rowNumbers.forEach(function (row) { rows[row] = values[row - 1].slice(); });
  return { header: header, lastRow: wantsLastRow ? sheetReadLastRow(sheet) : undefined, rows: rows };
}

/** Các dòng của khối từ `firstRow` tới dòng cuối, đúng thứ tự, thành mảng. */
function sheetReadBlockRows(block, firstRow) {
  var list = [];
  for (var row = firstRow; row <= block.lastRow; row++) { list.push(block.rows[row]); }
  return list;
}

/** `getLastRow()` của sheet; chỉ có giá trị trong khóa nơi nó được đọc. */
function sheetReadLastRow(sheet) {
  var slot = sheetReadCopySlotOf(sheet);
  if (slot && slot.lastRow !== undefined) { return slot.lastRow; }
  sheetReadCopyBeforeRead();
  var lastRow = sheet.getLastRow();
  if (slot) { slot.lastRow = lastRow; }
  return lastRow;
}

/**
 * Các dòng theo số dòng, giá trị thô, đủ chiều ngang hàng mã, đúng thứ tự xin. Đã có trong bản đọc thì không tốn lệnh; chưa có thì các dòng cách nhau không quá `SETTINGS.SHEET_READ_MERGE_GAP_ROWS` đọc chung một lệnh (dòng thừa rẻ hơn một lệnh). Ngoài lưới trả dòng rỗng.
 */
function sheetReadRows(sheet, rowNumbers) {
  var width = sheetReadHeader(sheet).length;
  var slot = sheetReadCopySlotOf(sheet);
  var cached = slot ? (slot.rows || (slot.rows = {})) : {};
  var found = {};
  var missing = [];
  rowNumbers.forEach(function (row) {
    if (found[row]) { return; }
    if (cached[row]) { found[row] = cached[row]; return; }
    found[row] = true;
    missing.push(row);
  });
  sheetRegionsReadGroups(missing, SETTINGS.SHEET_READ_MERGE_GAP_ROWS).forEach(function (group) {
    var block = width ? sheetGridReadBlock(sheet, group[0], group[1] - group[0] + 1, width) : [];
    for (var row = group[0]; row <= group[1]; row++) {
      var values = block[row - group[0]] || sheetReadBlankRow(width);
      cached[row] = values;
      if (found[row] === true) { found[row] = values; }
    }
  });
  return rowNumbers.map(function (row) { return found[row].slice(); });
}

function sheetReadBlankRow(width) {
  var row = [];
  for (var i = 0; i < width; i++) { row.push(''); }
  return row;
}

/** Mọi dòng dữ liệu từ `firstDataRow` tới dòng cuối, qua `sheetReadRows`: lần sau trong cùng lần gọi chỉ đọc lại những dòng cửa ghi vừa đổi. */
function sheetReadDataRows(sheet, firstDataRow) {
  var rows = [];
  for (var row = firstDataRow; row <= sheetReadLastRow(sheet); row++) { rows.push(row); }
  return sheetReadRows(sheet, rows);
}

/** Giá trị thô một cột (số cột 1-based) của mọi dòng dữ liệu. Bản đọc đã có đủ các dòng thì lấy từ đó; chưa thì đọc riêng cột này một lệnh và nhớ. */
function sheetReadColumnValues(sheet, column, firstDataRow) {
  var count = Math.max(0, sheetReadLastRow(sheet) - firstDataRow + 1);
  if (!count) { return []; }
  var slot = sheetReadCopySlotOf(sheet);
  if (slot && slot.rows) {
    var values = [];
    for (var row = firstDataRow; row < firstDataRow + count; row++) {
      if (!slot.rows[row]) { values = null; break; }
      values.push(slot.rows[row][column - 1]);
    }
    if (values) { return values; }
  }
  if (slot && slot.columns && slot.columns[column]) { return slot.columns[column].slice(); }
  sheetReadCopyBeforeRead();
  var read = sheet.getRange(firstDataRow, column, count, 1).getValues().map(function (cells) { return cells[0]; });
  if (slot) { (slot.columns || (slot.columns = {}))[column] = read; }
  return read.slice();
}

/**
 * Chỉ `SheetCellWrite` gọi, ngay sau mỗi lệnh ghi: đánh dấu chờ `flush` và quên `rowCount` dòng từ `firstRow`, lần đọc sau lấy lại từ Sheet; dòng khác giữ nguyên. Đụng hàng 1 thì quên hàng mã. `rowCount` là `null` khi dòng đã dịch chỗ (xóa dòng): bỏ cả phần của sheet.
 * `grew`: lệnh ghi giá trị có thể nối dài sheet nên nâng dòng cuối đã nhớ; xóa nội dung có thể làm dòng cuối co lại nên quên dòng cuối đã nhớ.
 * Cột nhớ riêng dài đúng số dòng lúc đọc: ghi giá trị trong vùng dữ liệu cũ (có `firstColumn`, `columnCount`, dòng cuối không đổi) chỉ quên các cột vừa ghi, để cột mã còn dùng được cho lần tra mã kế tiếp mà không đọc lại; ca khác quên mọi cột.
 */
function sheetReadCopyForget(sheet, firstRow, rowCount, grew, firstColumn, columnCount) {
  SHEET_READ_COPY.pendingFlush = true;
  var slot = sheetReadCopySlotOf(sheet);
  if (!slot) { return; }
  if (rowCount === null) { sheetReadCopyDrop(sheet.getName()); return; }
  var lastRow = firstRow + rowCount - 1;
  if (slot.rows) { for (var row = firstRow; row <= lastRow; row++) { delete slot.rows[row]; } }
  var inside = grew && firstColumn && slot.lastRow !== undefined && lastRow <= slot.lastRow;
  if (inside && slot.columns) {
    for (var column = firstColumn; column < firstColumn + columnCount; column++) { delete slot.columns[column]; }
  } else {
    delete slot.columns;
  }
  if (firstRow <= 1) { delete slot.header; }
  if (!grew) { delete slot.lastRow; } else if (slot.lastRow !== undefined && lastRow > slot.lastRow) { slot.lastRow = lastRow; }
}

/**
 * Note của một vùng, đọc thẳng Sheet, không nhớ: note không phải giá trị nên không đi chung các dòng đã nhớ, và người dùng sửa note không phát trigger để ai quên hộ. Vùng rỗng trả mảng rỗng.
 */
function sheetReadNotes(sheet, firstRow, firstColumn, rowCount, columnCount) {
  if (rowCount <= 0 || columnCount <= 0) { return []; }
  sheetReadCopyBeforeRead();
  return sheet.getRange(firstRow, firstColumn, rowCount, columnCount).getNotes();
}

/** Công thức của một vùng (ô không có công thức là chuỗi rỗng), đọc thẳng Sheet, không nhớ: công thức tự tính lại nên giá trị đã nhớ không nói được ô nào đang là công thức. */
function sheetReadFormulas(sheet, firstRow, firstColumn, rowCount, columnCount) {
  if (rowCount <= 0 || columnCount <= 0) { return []; }
  sheetReadCopyBeforeRead();
  return sheet.getRange(firstRow, firstColumn, rowCount, columnCount).getFormulas();
}

/** Khuôn số của một vùng, đọc thẳng Sheet, không nhớ: khuôn không phải giá trị và người dùng đổi khuôn không phát trigger để ai quên hộ. */
function sheetReadNumberFormats(sheet, firstRow, firstColumn, rowCount, columnCount) {
  if (rowCount <= 0 || columnCount <= 0) { return []; }
  sheetReadCopyBeforeRead();
  return sheet.getRange(firstRow, firstColumn, rowCount, columnCount).getNumberFormats();
}

/** Múi giờ tệp Sheet, hỏi một lần cho mỗi lần gọi. */
function sheetReadTimezone() {
  if (documentStoreActive() && SHEET_READ_COPY.timezone) { return SHEET_READ_COPY.timezone; }
  var timezone = shinOpenBook().getSpreadsheetTimeZone();
  if (documentStoreActive()) { SHEET_READ_COPY.timezone = timezone; }
  return timezone;
}
