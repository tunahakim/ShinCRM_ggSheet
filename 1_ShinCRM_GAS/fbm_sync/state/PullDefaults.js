/**
 * Công cụ lấy ngầm định cho bản ghi mới kéo từ FBM; phần cài đặt `defaults_fbm_pull` khai ở `FbmSettings.js`.
 *
 * Ngầm định kéo từ FBM là kênh nhập riêng, không dùng chung khai với Sidebar; kênh không có người xem trước khi ghi nên trường bắt buộc FBM không mang (`FbmSync.LOCAL_FIELDS`) phải có giá trị. Áp vào bản ghi qua bộ áp chung `fieldDefaultsApply`: chỉ điền ô trống.
 */
if (typeof FbmSync === 'undefined' || !FbmSync) { FbmSync = {}; }
/** Tên thực thể trong lời báo thiếu ngầm định. */
FbmSync.PULL_ENTITY_LABELS = { customer: 'khách', activity: 'giao dịch' };

/** Khai ngầm định đã kiểm với Category cho bản ghi mới của một thực thể. Trường bắt buộc mà FBM không mang phải có ngầm định: preflight đã chặn khi thiếu, thiếu mà vẫn tới đây thì ném chứ không ghi ô trống. */
FbmSync.pullDefaults = function (entity, category) {
  var values = settingsDefaultsChecked('defaults_fbm_pull', category)[entity] || {};
  var missing = FbmSync.requiredLocalFields(entity).filter(function (field) { return !values[field] || !String(values[field].value === undefined || values[field].value === null ? '' : values[field].value).trim(); });
  if (missing.length) {
    var error = new Error('Chưa chọn giá trị hợp lệ cho ' + missing.map(function (field) { return '"' + DATA_SCHEMA[entity][field].label + '"'; }).join(', ') + ' của ' + FbmSync.PULL_ENTITY_LABELS[entity] + ' kéo từ FBM (Cài đặt › Ngầm định khi kéo từ FBM).');
    error.code = 'FBM_PULL_DEFAULT_MISSING';
    throw error;
  }
  return values;
};

/**
 * Cách đọc giao dịch của lượt kéo cho công cụ chọn giao dịch gần nhất (`activityLatestKeep`): ngày làm việc là `Date` thì đổi về chữ ngày; giao dịch vừa kéo trong lượt chưa có mã thì xếp sau giao dịch cùng ngày đã có mã, vì cửa ghi sẽ cấp mã lớn hơn. Lượt kéo đưa vào mọi giao dịch đã đọc rồi từng giao dịch mới của trang, nên giao dịch tạo trước trong cùng trang cũng là "lần nhập gần nhất".
 */
FbmSync.pullRecentRead = function (record, name) {
  var value = record[name];
  if (name === 'workDate') { return dateTextIsDate(value) ? dateTextLocal(value, 'day') : String(value || ''); }
  if (name === 'id') { return value ? String(value) : '\uffff'; }
  return value;
};

/** Giá trị ngầm định cho ô trống của một bản ghi mới kéo từ FBM, qua bộ áp chung; mốc ngày đổi bằng đồng hồ GAS (`writeGateNow`), ngày cố định đổi từ chữ (`textToDate`). */
FbmSync.pullDefaultValues = function (entity, incoming, declared, latest) {
  var resolve = function (value, name) {
    var spec = DATA_SCHEMA[entity][name];
    if (spec.type !== 'DATE') { return value; }
    return Object.prototype.hasOwnProperty.call(FIELD_DEFAULT_DATE_TOKENS, value) ? writeGateNow(FIELD_DEFAULT_DATE_TOKENS[value]) : textToDate(value, spec.precision);
  };
  return fieldDefaultsApply(incoming, declared, latest, resolve).values;
};
