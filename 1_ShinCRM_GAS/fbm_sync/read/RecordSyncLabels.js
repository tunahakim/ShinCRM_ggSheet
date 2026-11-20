if (typeof FbmSync === 'undefined' || !FbmSync) { FbmSync = {}; }

/**
 * Mã khách FBM và nhãn đồng bộ của một khách cùng các giao dịch của nó, cho màn xem khách. Chỉ đọc, không ghi, không đổi state.
 *
 * Cột đồng bộ không nằm trong `DATA_SCHEMA` nên RAM của Sidebar không có; màn xem chỉ hiển thị, nên một lời gọi đọc cả khách lẫn các giao dịch đang hiện (hai lần mở sheet, không phải một lần mỗi dòng). Chữ và tông của nhãn do `FbmSync.syncLabelOf` quyết, Sidebar không giữ bản sao bảng đổi chữ.
 * Mã không còn trên Sheet thì không có khóa trong kết quả (Sidebar không vẽ nhãn); khách vắng thì `customer` là `null`.
 */
FbmSync.recordSyncLabelsRead = function (input) {
  var value = input || {};
  var customerId = String(value.customerId || '').trim();
  if (!customerId) { throw new Error('Đọc nhãn đồng bộ cần mã khách (`customerId`), nhận được chuỗi rỗng.'); }
  if (value.activityIds !== undefined && !Array.isArray(value.activityIds)) { throw new Error('`activityIds` phải là mảng mã giao dịch.'); }

  var customer = FbmSync.readLocalById('customer', customerId);
  var activities = {};
  var ids = (value.activityIds || []).map(function (id) { return String(id).trim(); }).filter(Boolean);
  if (ids.length) {
    var context = entityReadContext('activity', entityReadCombinedFields('activity', FbmSync.recordSchemas()));
    entityBlockRecords(entityReadByIds(context, ids)).forEach(function (record) { activities[record.id] = FbmSync.syncLabelOf(record); });
  }
  return {
    ok: true,
    customer: customer ? { fbmCustomerCode: String(customer.fbmCustomerCode || ''), label: FbmSync.syncLabelOf(customer) } : null,
    activities: activities
  };
};
