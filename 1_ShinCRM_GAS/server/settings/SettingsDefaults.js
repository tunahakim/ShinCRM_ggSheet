/**
 * Ngầm định gõ tay của các kênh nhập (phần cài đặt kiểu `fieldDefaults`): luật trường nào được đặt, danh sách trường được mời và bộ kiểm một bảng ngầm định. Tài liệu 01 Phần 2.8.
 *
 * Tách khỏi `SettingsKinds.js` vì đây là một việc riêng (luật của ngầm định), còn bảng kiểu chỉ là bảng tra; kiểu `fieldDefaults` gọi `settingsDefaultsCheck` ở đây. Hàm thuần, không đọc Sheet hay kho.
 */

/**
 * Vì sao một trường không được đặt ngầm định gõ tay (rỗng khi được): luật duy nhất cho cả bộ kiểm lẫn danh sách trường màn Cài đặt mời, nên màn không bao giờ mời trường mà bộ kiểm sẽ từ chối. `allowed` là danh sách tên trường được phép của thực thể theo kênh (`field.entities[entity]`), `null` khi kênh không giới hạn.
 *
 * Bốn loại trường bị chặn bằng luật chứ không bằng phép kiểm giá trị: trường chỉ đọc (máy điền), trường duy nhất (`unique`: ngầm định cho mọi bản ghi mới là tạo trùng), trường đã có ngầm định tính toán trong `DATA_SCHEMA` (luật một nguồn ngầm định, tài liệu 03 Phần 2) và trường ngày (ngày cố định gõ tay hết đúng sau một ngày; ngày nên tính bằng hàm như `today`).
 */
function settingsDefaultsBlockReason(spec, name, allowed) {
  if (!spec) { return 'Không có trường "' + name + '".'; }
  if (allowed && allowed.indexOf(name) < 0) { return 'Kênh này không đặt ngầm định cho trường "' + spec.label + '".'; }
  if (spec.readonly) { return 'Trường "' + spec.label + '" do máy điền, không đặt ngầm định.'; }
  if (spec.default) { return 'Trường "' + spec.label + '" đã có ngầm định tính toán, mỗi trường chỉ một nguồn ngầm định.'; }
  if (spec.unique) { return 'Trường "' + spec.label + '" phải khác nhau ở mỗi bản ghi, không đặt ngầm định.'; }
  if (spec.type === 'DATE') { return 'Trường ngày "' + spec.label + '" không đặt ngầm định gõ tay.'; }
  return '';
}

/** Tên hiện của thực thể ở màn Cài đặt (tab ngầm định, dòng tóm tắt, nhãn cột sắp xếp). Thực thể mới của `DATA_SCHEMA` chưa có tên ở đây thì `settingsEntityLabel` ném, không hiện tên kỹ thuật. */
var SETTINGS_ENTITY_LABELS = { customer: 'Khách hàng', activity: 'Giao dịch' };

function settingsEntityLabel(entity) {
  if (!Object.prototype.hasOwnProperty.call(SETTINGS_ENTITY_LABELS, entity)) { throw new Error('Thực thể "' + entity + '" chưa có tên hiện ở `SETTINGS_ENTITY_LABELS`.'); }
  return SETTINGS_ENTITY_LABELS[entity];
}

/** Trường được đặt ngầm định của một kênh, theo thực thể rồi thứ tự khai ở `DATA_SCHEMA`: `{ customer: ['product', ...], activity: [...] }`. Thực thể không còn trường nào được đặt thì không có mặt. */
function settingsDefaultsAllowed(field) {
  var result = {};
  Object.keys(DATA_SCHEMA).forEach(function (entity) {
    var allowed = field.entities ? field.entities[entity] || [] : null;
    var names = Object.keys(DATA_SCHEMA[entity]).filter(function (name) { return settingsDefaultsBlockReason(DATA_SCHEMA[entity][name], name, allowed) === ''; });
    if (names.length) { result[entity] = names; }
  });
  return result;
}

/**
 * Kiểm bảng ngầm định gõ tay của một kênh nhập: `{ customer: { tênTrường: giá trị } }`. Trả `{ values, problems }`: `values` chỉ giữ mục đạt, `problems` mỗi mục hỏng một dòng `{ entity, field, reason }`.
 *
 * Giá trị kiểm bằng đúng bộ kiểm của cửa ghi (`writeGateCheckValue`), nên ngầm định đạt ở đây thì lưu xuống cũng đạt. Trường nào bị chặn do `settingsDefaultsBlockReason`.
 *
 * `field.entities` (nếu có) giới hạn trường được phép theo kênh, ví dụ kênh kéo từ FBM chỉ điền những trường FBM không có.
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
    var allowed = field.entities ? field.entities[entity] || [] : null;
    Object.keys(source[entity]).forEach(function (name) {
      var raw = source[entity][name];
      if (settingsKindText(raw) === '') { return; }
      var spec = schema[name];
      var reason = settingsDefaultsBlockReason(spec, name, allowed);
      if (!reason) {
        var checked = writeGateCheckValue(raw, spec, {}, spec.source ? writeGateSelectAllowed(category, [spec.source]) : null);
        if (checked.reason) { reason = checked.reason; }
        else {
          values[entity] = values[entity] || {};
          values[entity][name] = checked.value;
          return;
        }
      }
      problems.push({ entity: entity, field: name, reason: reason });
    });
  });
  return { values: values, problems: problems };
}
