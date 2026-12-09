/**
 * Cột `@` của hai sheet kho: mã ở hàng 1, nhãn ở hàng 2. Đọc danh sách cột cho RAM Sidebar, nạp lại nhãn theo mã cột và nhận ra lần sửa hàng tiêu đề cần nạp gì (07A mục 5).
 *
 * Nhãn đi đúng khuôn của bản ghi: bản ghi nhận diện bằng mã bản ghi, nhãn nhận diện bằng mã cột; sổ nạp lại gộp hai loại bằng cùng hàm. Màn Cài đặt chỉ hiện mã và nhãn đọc ở đây, không có tên cột tự viết.
 */

/** Mã cột `@` thuộc sheet của thực thể (đúng tiền tố `codePrefix` và dạng `SETTINGS_COLUMN_CODE_PATTERN`). Chỉ xét dạng mã, không xét mã đã có trong code: cột tự thêm và cột module cũng là cột của sheet. */
function entityCodeMatches(entity, code) {
  var prefix = SHEET_LAYOUT[ENTITY_SHEETS[entity]].codePrefix;
  var value = String(code === null || code === undefined ? '' : code).trim();
  return value.length > prefix.length && value.indexOf(prefix) === 0 && SETTINGS_COLUMN_CODE_PATTERN.test(value);
}

/**
 * Cột `@` của sheet thực thể theo thứ tự cột: `[{ code, label }]`, `label` là chữ hàng 2. Màn Cài đặt hiện mã và nhãn đọc thẳng từ sheet, không chữ tự viết. Trong lần gọi đã đọc hàng 1 thì hàng 2 có sẵn, không tốn lệnh.
 */
/** Module khai cột nó dựng trên sheet kho: `ENTITY_MODULE_COLUMN_PROVIDERS[module] = function (entity) { return [mã cột] }`. Lõi không đọc schema của module, chỉ hỏi qua sổ này. */
var ENTITY_MODULE_COLUMN_PROVIDERS = typeof ENTITY_MODULE_COLUMN_PROVIDERS !== 'undefined' ? ENTITY_MODULE_COLUMN_PROVIDERS : {};

/** Chủ của một mã cột: `schema` (DATA_SCHEMA), `module` (module khai), `custom` (người dùng tự thêm, đúng tiền tố sheet), `''` khi không phải cột của sheet đó. Một nơi quyết định cho cả màn Cài đặt lẫn bộ kiểm. */
function entityColumnOwner(entity, code) {
  if (!entity || !entityCodeMatches(entity, code)) { return ''; }
  if (dataSchemaHasCode(code)) { return 'schema'; }
  var module = Object.keys(ENTITY_MODULE_COLUMN_PROVIDERS).some(function (name) { return ENTITY_MODULE_COLUMN_PROVIDERS[name](entity).indexOf(code) >= 0; });
  return module ? 'module' : 'custom';
}

/** Thực thể có tiền tố khớp mã cột, `''` khi không khớp sheet kho nào. */
function entityOfColumnCode(code) {
  return Object.keys(ENTITY_SHEETS).filter(function (entity) { return entityCodeMatches(entity, code); })[0] || '';
}

function entityReadColumns(entity) {
  var sheet = shinOpenSheet(ENTITY_SHEETS[entity]);
  var header = sheetReadHeader(sheet);
  var labels = sheetReadRows(sheet, [2])[0];
  var columns = [];
  header.forEach(function (code, index) { if (code.charAt(0) === '@') { columns.push({ code: code, label: sheetReadCellText(labels[index]), owner: entityColumnOwner(entity, code) }); } });
  return columns;
}

/** Cột `@` (mã, nhãn hàng 2) của các thực thể, theo thực thể: Sidebar thay đúng phần của thực thể vừa nạp. */
function loadColumns(entities) {
  var columns = {};
  entities.forEach(function (entity) { columns[entity] = entityReadColumns(entity); });
  return columns;
}

/** Nhãn hàng 2 của đúng các cột `codes` (mọi cột khi `true`): Sidebar chỉ thay nhãn các cột đó. */
function reloadLabels(entity, codes) {
  var columns = entityReadColumns(entity);
  return { ok: true, reloadMode: 'labels', entity: entity, columns: codes === true ? columns : columns.filter(function (column) { return codes.indexOf(column.code) >= 0; }) };
}

/** Phần nhãn của kế hoạch nạp: thực thể nạp trọn đã mang mọi nhãn của sheet đó nên bỏ phần nhãn của nó. */
function reloadLabelParts(plan) {
  return RELOAD_RECORD_PARTS.filter(function (entity) { return plan[entity + 'Labels'] && plan[entity] !== true; }).map(function (entity) { return reloadLabels(entity, plan[entity + 'Labels']); });
}

/**
 * Sửa hàng tiêu đề sheet kho, cùng đường sửa bản ghi (07A mục 5). Hàng 1 mang mã đúng dạng của sheet trước hoặc sau sửa: nạp trọn thực thể, vì cột nào ứng trường nào có thể đã đổi (mã trong DATA_SCHEMA đã đi đường schema ở `shinOnEdit`). Hàng 2 dưới mã đúng dạng: chỉ đọc lại nhãn của đúng các cột đó, như sửa bản ghi chỉ đọc lại đúng mã đó. Hàng 3 là ghi chú, không nạp.
 */
function shinHeaderEditDecision(sheet, entity, range, event) {
  var matches = function (code) { return entityCodeMatches(entity, code); };
  if (shinHeaderRangeHasValidCode(sheet, range, event, matches)) {
    return shinReloadDecision({ source: 'edit', surface: 'entity', entities: [entity] });
  }
  if (!shinRangeTouchesRow(range, 2)) { return undefined; }
  var codes = shinHeaderSlice(sheet, range.column, range.lastColumn).filter(matches);
  return codes.length ? shinReloadDecision({ source: 'edit', surface: 'labels', entity: entity, codes: codes }) : undefined;
}
