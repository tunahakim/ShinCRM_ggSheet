/**
 * Ngầm định của các kênh nhập (phần cài đặt kiểu `fieldDefaults`, trường `items`): luật trường nào được đặt, loại nào dùng được, danh sách trường được mời, bộ kiểm và bước chuyển từ dạng cũ. Tài liệu 01 Phần 2.8, tài liệu 03 Phần 6.
 *
 * Mỗi trường một khai `{ kind, value }`: `fixed` là một giá trị cố định, `recent` là giá trị của giao dịch gần nhất cùng khách (`value` là giá trị dự phòng khi chưa có giao dịch hoặc giao dịch đó để trống ô). Ngầm định chỉ điền ô trống; nhập tay và giá trị FBM luôn thắng (`fieldDefaultsApply`). Hàm thuần, không đọc Sheet hay kho.
 */

/** Hai loại ngầm định, không có loại thứ ba. */
var FIELD_DEFAULT_KINDS = ['fixed', 'recent'];

/** Thực thể có loại `recent`: chỉ giao dịch có "lần nhập trước" của cùng khách. */
var FIELD_DEFAULT_RECENT_ENTITIES = ['activity'];

/** Mốc ngày tính lúc tạo bản ghi, kèm độ chi tiết của mốc: `today` dùng cho mọi trường ngày, `now` chỉ cho trường có giờ phút. Trường ngày cũng nhận ngày cố định. Sidebar đổi mốc bằng `DEFAULTS[mốc]`, GAS bằng `writeGateNow`. */
var FIELD_DEFAULT_DATE_TOKENS = { today: 'day', now: 'minute' };
var SIDEBAR_SERVER_DATA_PROVIDERS = typeof SIDEBAR_SERVER_DATA_PROVIDERS !== 'undefined' ? SIDEBAR_SERVER_DATA_PROVIDERS : {};
SIDEBAR_SERVER_DATA_PROVIDERS.fieldDefaults = function () { return { dateTokens: FIELD_DEFAULT_DATE_TOKENS }; };

/**
 * Vì sao một trường không được đặt ngầm định (rỗng khi được): luật duy nhất cho cả bộ kiểm lẫn danh sách trường màn Cài đặt mời, nên màn không bao giờ mời trường mà bộ kiểm sẽ từ chối. Mọi kênh mời cùng danh sách.
 * Ba loại trường bị chặn: trường chỉ đọc (máy điền), trường còn ngầm định tính toán trong `DATA_SCHEMA` (chỉ trường máy) và trường duy nhất (`unique`: ngầm định cho mọi bản ghi mới là tạo trùng).
 */
function settingsDefaultsBlockReason(spec, name) {
  if (!spec) { return 'Không có trường "' + name + '".'; }
  if (spec.readonly) { return 'Trường "' + spec.label + '" do máy điền, không đặt ngầm định.'; }
  if (spec.default) { return 'Trường "' + spec.label + '" đã có ngầm định tính toán, mỗi trường chỉ một nguồn ngầm định.'; }
  if (spec.unique) { return 'Trường "' + spec.label + '" phải khác nhau ở mỗi bản ghi, không đặt ngầm định.'; }
  return '';
}

/** Trường được đặt ngầm định, theo thực thể rồi thứ tự khai ở `DATA_SCHEMA`: `{ customer: ['product', ...], activity: [...] }`. */
function settingsDefaultsAllowed() {
  var result = {};
  Object.keys(DATA_SCHEMA).forEach(function (entity) {
    var names = Object.keys(DATA_SCHEMA[entity]).filter(function (name) { return settingsDefaultsBlockReason(DATA_SCHEMA[entity][name], name) === ''; });
    if (names.length) { result[entity] = names; }
  });
  return result;
}

/** Loại dùng được của từng thực thể, cho màn dựng ô Loại: không mời loại bộ kiểm sẽ từ chối. */
function settingsDefaultsKinds() {
  var result = {};
  Object.keys(DATA_SCHEMA).forEach(function (entity) { result[entity] = FIELD_DEFAULT_KINDS.filter(function (kind) { return kind !== 'recent' || FIELD_DEFAULT_RECENT_ENTITIES.indexOf(entity) >= 0; }); });
  return result;
}

/**
 * Trường bắt buộc mà kênh không có người xem trước khi ghi (như kéo FBM) không tự mang, theo thực thể: `{ activity: ['tên', ...] }`. Kênh khai `required` là một hàm, để bảng khai phần cài đặt không đọc `DATA_SCHEMA` lúc liệt kê phần.
 */
function settingsDefaultsRequired(field) {
  return field && field.required ? field.required() : {};
}

/** Một khai đã về dạng `{ kind, value }`. */
function settingsDefaultsItem(raw) {
  return settingsKindIsObject(raw) ? { kind: settingsKindText(raw.kind), value: raw.value === undefined || raw.value === null ? '' : raw.value } : { kind: 'fixed', value: raw };
}

/**
 * Bước chuyển dữ liệu (khai `legacy` của trường `items`): dạng cũ lưu ở trường `values` là giá trị trơn theo tên trường, và ngầm định "hôm nay"/"lần trước" từng nằm ở `DATA_SCHEMA`. Giá trị cũ thành `fixed`, phủ lên giá trị khởi đầu của kênh để không mất ngầm định đã chuyển khỏi `DATA_SCHEMA`. Không có `values` cũ thì không có gì để chuyển.
 */
function settingsDefaultsLegacy(stored, field) {
  if (!settingsKindIsObject(stored.values)) { return null; }
  var result = JSON.parse(JSON.stringify(field.initial || {}));
  Object.keys(stored.values).forEach(function (entity) {
    if (!settingsKindIsObject(stored.values[entity])) { return; }
    Object.keys(stored.values[entity]).forEach(function (name) {
      var value = stored.values[entity][name];
      if (settingsKindText(value) !== '') { (result[entity] = result[entity] || {})[name] = { kind: 'fixed', value: value }; }
    });
  });
  return result;
}

/** Lý do một khai không hợp lệ (rỗng khi đạt) và giá trị đã chuẩn hóa. Giá trị kiểm bằng đúng bộ kiểm của cửa ghi, trừ mốc ngày. */
function settingsDefaultsItemCheck(entity, spec, item, category) {
  if (FIELD_DEFAULT_KINDS.indexOf(item.kind) < 0) { return { reason: 'Loại ngầm định phải là ' + FIELD_DEFAULT_KINDS.join(' hoặc ') + '.' }; }
  if (item.kind === 'recent' && FIELD_DEFAULT_RECENT_ENTITIES.indexOf(entity) < 0) { return { reason: 'Chỉ ' + FIELD_DEFAULT_RECENT_ENTITIES.map(function (e) { return ENTITY_SHEETS[e]; }).join(', ') + ' có loại recent.' }; }
  if (settingsKindText(item.value) === '') { return item.kind === 'fixed' ? { reason: 'Loại fixed cần một giá trị.' } : { value: '' }; }
  if (spec.type === 'DATE' && Object.prototype.hasOwnProperty.call(FIELD_DEFAULT_DATE_TOKENS, item.value)) {
    return FIELD_DEFAULT_DATE_TOKENS[item.value] === 'day' || spec.precision === 'minute' ? { value: item.value } : { reason: 'Trường "' + spec.label + '" chỉ có ngày, không nhận mốc ' + item.value + '.' };
  }
  var checked = writeGateCheckValue(item.value, spec, {}, spec.source ? writeGateSelectAllowed(category, [spec.source]) : null);
  if (checked.reason) { return { reason: checked.reason }; }
  // Ngày cố định lưu ở dạng chữ duy nhất của dự án (tài liệu 05 Phần 11), không lưu `Date` vì JSON đổi nó sang giờ UTC.
  return { value: spec.type === 'DATE' && dateTextIsDate(checked.value) ? dateTextLocal(checked.value, spec.precision) : checked.value };
}

/**
 * Kiểm bảng ngầm định của một kênh: `{ activity: { tênTrường: { kind, value } } }`. Trả `{ values, problems }`: `values` chỉ giữ khai đạt, `problems` mỗi khai hỏng một dòng `{ entity, field, reason }` (`missing: true` khi trường bắt buộc chưa khai).
 * Trường bắt buộc của kênh (`settingsDefaultsRequired`) phải có giá trị, cố định hoặc dự phòng, vì không ai gõ bù.
 */
function settingsDefaultsCheck(input, field, category) {
  var values = {}, problems = [];
  var source = settingsKindIsObject(input) ? input : {};
  if (!settingsKindIsObject(input) && input !== undefined && input !== null) {
    problems.push({ entity: '', field: '', reason: 'Bảng ngầm định phải là một bảng theo thực thể.' });
  }
  Object.keys(source).forEach(function (entity) {
    var schema = DATA_SCHEMA[entity];
    if (!schema || !settingsKindIsObject(source[entity])) {
      problems.push({ entity: entity, field: '', reason: 'Không có thực thể "' + entity + '" để đặt ngầm định.' });
      return;
    }
    Object.keys(source[entity]).forEach(function (name) {
      var spec = schema[name], reason = settingsDefaultsBlockReason(spec, name);
      var item = settingsDefaultsItem(source[entity][name]), checked = reason ? { reason: reason } : settingsDefaultsItemCheck(entity, spec, item, category);
      if (checked.reason) { problems.push({ entity: entity, field: name, reason: checked.reason }); return; }
      (values[entity] = values[entity] || {})[name] = { kind: item.kind, value: checked.value };
    });
  });
  var required = settingsDefaultsRequired(field);
  Object.keys(required).forEach(function (entity) {
    required[entity].forEach(function (name) {
      var item = (values[entity] || {})[name];
      var already = problems.some(function (p) { return p.entity === entity && p.field === name; });
      if (!already && (!item || settingsKindText(item.value) === '')) {
        problems.push({ entity: entity, field: name, missing: true, reason: 'Trường bắt buộc "' + DATA_SCHEMA[entity][name].label + '" cần giá trị (cố định hoặc dự phòng): kênh này không có người gõ bù.' });
      }
    });
  });
  return { values: values, problems: problems };
}
