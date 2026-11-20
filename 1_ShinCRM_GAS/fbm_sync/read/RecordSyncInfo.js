if (typeof FbmSync === 'undefined' || !FbmSync) { FbmSync = {}; }

/**
 * Cột đồng bộ của MỘT bản ghi cho form Sửa. Chỉ đọc, không ghi, không đổi state.
 *
 * Cột đồng bộ không nằm trong `DATA_SCHEMA` nên bản ghi RAM của Sidebar không có chúng; form chỉ hiển thị, nên đọc riêng một lần khi mở form qua `FbmSync.readLocalById` thay vì nhét cột đồng bộ vào gói nạp chung. Trả nhãn kèm giá trị để Sidebar không giữ bản sao nhãn: nhãn thuộc `SYNC_SCHEMA`.
 */
FbmSync.recordSyncInfoRead = function (input) {
  var value = input || {};
  var entity = String(value.entity || '');
  var id = String(value.id || '').trim();
  if (!Object.prototype.hasOwnProperty.call(SYNC_SCHEMA, entity)) {
    throw new Error('Đọc thông tin đồng bộ cần `entity` là một trong: ' + Object.keys(SYNC_SCHEMA).join(', ') + '. Nhận được "' + entity + '".');
  }
  if (!id) { throw new Error('Đọc thông tin đồng bộ cần mã bản ghi (`id`), nhận được chuỗi rỗng.'); }

  var record = FbmSync.readLocalById(entity, id);
  var labels = {};
  var values = {};
  var types = {};
  Object.keys(SYNC_SCHEMA[entity]).forEach(function (name) {
    labels[name] = SYNC_SCHEMA[entity][name].label;
    types[name] = SYNC_SCHEMA[entity][name].type;
    values[name] = record && record[name] !== undefined && record[name] !== null ? String(record[name]) : '';
  });
  return { ok: true, found: !!record, labels: labels, types: types, values: values };
};
