/**
 * Hàm dò DEV xuất bản chụp dữ liệu mẫu thật từ Sheet DEV cho thư mục giao diện thử `3_ShinCRM_UI/`.
 * Không lấy dữ liệu khách thật (chỉ dùng trên Sheet DEV), không trả cookie, mật khẩu, token hay khóa bí mật.
 */

/** Kiểm tra đệ quy để chắc chắn không lọt khóa nhạy cảm vào bản chụp JSON. */
function uiFixtureStripSensitive_(value) {
  if (!value || typeof value !== 'object') { return value; }
  if (Array.isArray(value)) { return value.map(uiFixtureStripSensitive_); }
  var blocked = ['password', 'cookie', 'token', 'authorized', 'relaykey', 'devtoken'];
  var out = {};
  Object.keys(value).forEach(function (key) {
    if (blocked.indexOf(String(key).toLowerCase()) >= 0) { return; }
    out[key] = uiFixtureStripSensitive_(value[key]);
  });
  return out;
}

/** Chọn tối đa 12 khách mẫu (ưu tiên giữ kèm ít nhất 1 khách đã xóa mềm nếu có) và tối đa 30 giao dịch của các khách đó. */
function uiFixturePickSample_(customerPack, activityPack) {
  var cFields = customerPack && Array.isArray(customerPack.fields) ? customerPack.fields : [];
  var cRows = customerPack && Array.isArray(customerPack.rows) ? customerPack.rows : [];
  var idIdx = cFields.indexOf('id');
  var statusIdx = cFields.indexOf('recordStatus');
  var pickedRows = [];
  var pickedIds = {};
  var deletedRow = statusIdx >= 0 ? cRows.filter(function (r) { return r[statusIdx] === 'deleted'; })[0] : null;
  cRows.forEach(function (row) {
    if (pickedRows.length >= (deletedRow ? 11 : 12)) { return; }
    if (deletedRow && row === deletedRow) { return; }
    pickedRows.push(row);
    if (idIdx >= 0 && row[idIdx]) { pickedIds[String(row[idIdx])] = true; }
  });
  if (deletedRow) {
    pickedRows.push(deletedRow);
    if (idIdx >= 0 && deletedRow[idIdx]) { pickedIds[String(deletedRow[idIdx])] = true; }
  }
  var aFields = activityPack && Array.isArray(activityPack.fields) ? activityPack.fields : [];
  var aRows = activityPack && Array.isArray(activityPack.rows) ? activityPack.rows : [];
  var aCusIdx = aFields.indexOf('customerId');
  var pickedActivities = [];
  aRows.forEach(function (row) {
    if (pickedActivities.length >= 30) { return; }
    if (aCusIdx >= 0 && pickedIds[String(row[aCusIdx])]) { pickedActivities.push(row); }
  });
  return {
    customers: { fields: cFields, rows: pickedRows, totalRows: cRows.length },
    activities: { fields: aFields, rows: pickedActivities, totalRows: aRows.length }
  };
}

/** Xuất bản chụp dữ liệu mẫu từ Sheet DEV với đúng hình dạng GAS trả cho Sidebar. */
function probeUiSampleSnapshot() {
  var serverData = {};
  if (typeof SIDEBAR_SERVER_DATA_PROVIDERS === 'object' && SIDEBAR_SERVER_DATA_PROVIDERS) {
    Object.keys(SIDEBAR_SERVER_DATA_PROVIDERS).forEach(function (owner) {
      serverData[owner] = SIDEBAR_SERVER_DATA_PROVIDERS[owner]();
    });
  }
  var core = loadCore({ internal: true, withActivity: true });
  var categories = core.blocked ? categoryReadAll().categories : core.categories;
  var schema = core.blocked ? DATA_SCHEMA : core.schema;
  var sample = core.blocked
    ? { customers: { fields: [], rows: [], totalRows: 0 }, activities: { fields: [], rows: [], totalRows: 0 } }
    : uiFixturePickSample_(core.customer, core.activity);
  var settings = sidebarSettingsRead();
  var notices = core.notices || noticeList();
  var fbmStatus = typeof fbmCommandRun_ === 'function' ? fbmCommandRun_('status', {}, 'dev') : null;
  var templateHtml = HtmlService.createTemplateFromFile('client/Sidebar').evaluate().getContent();

  return uiFixtureStripSensitive_({
    exportedAt: new Date().toISOString(),
    sidebarTemplateChars: templateHtml.length,
    serverData: serverData,
    schema: schema,
    categories: categories,
    config: core.config || null,
    columns: core.columns || null,
    prefs: core.prefs || null,
    budget: core.budget || null,
    customers: sample.customers,
    activities: sample.activities,
    settings: settings,
    notices: notices,
    fbmStatus: fbmStatus
  });
}
