/** Tên field/API và hằng số sync; file này không truy cập Sheet. */
if (typeof FbmSync === 'undefined' || !FbmSync) { FbmSync = {}; }

FbmSync.VERSION = '1.0.0';
FbmSync.CONTROLLERS = { customer: 'zccrAccount', activity: 'zccrAccountTask', user: 'User' };
FbmSync.ENDPOINTS = {
  grid: '/AppService/FastBusiness.ReportExtenderService.asmx/GetGridViewPage',
  dir: '/AppService/FastBusiness.ReportExtenderService.asmx/GetDirViewPage',
  completion: '/FastBusiness.DataService.asmx/GetCompletionList'
};
FbmSync.SYNC_STATUS = {
  notPushed: 'chưa đẩy', pending: 'chờ đối soát', pushing: 'đang đẩy', pushed: 'đã đẩy chờ xác nhận', synced: 'đã đồng bộ',
  missing: 'không thấy bên FBM', transferred: 'đã chuyển cho người khác', conflict: 'xung đột chờ quyết', error: 'đẩy lỗi', notApplied: 'đẩy không ăn',
  skipped: 'không đủ điều kiện đẩy', unknownCategory: 'mã danh mục lạ'
};

/**
 * Lời dễ hiểu và tông màu của nhãn đồng bộ hiện ở Sidebar, theo từng tình trạng kỹ thuật; bảng duy nhất đổi `SYNC_STATUS` sang chữ cho người dùng (Sidebar không giữ bản sao). Khóa là tên khóa của `SYNC_STATUS`, không phải chữ lưu trong ô, để đổi chữ ô không làm lệch nhãn. Tông: `ok` đã xong, `neutral` đang chờ hoặc không đồng bộ, `info` đang chạy, `warning` cần người quyết, `error` hỏng.
 * Ô tình trạng để trống (bản ghi chưa từng qua đồng bộ) là `notPushed`.
 */
FbmSync.SYNC_LABELS = {
  notPushed: { text: 'Chờ đồng bộ', tone: 'neutral' }, pending: { text: 'Chờ đồng bộ', tone: 'neutral' },
  pushing: { text: 'Đang đồng bộ', tone: 'info' }, pushed: { text: 'Chờ xác nhận', tone: 'info' },
  synced: { text: 'Đã đồng bộ', tone: 'ok' },
  missing: { text: 'Không thấy bên FBM', tone: 'error' }, transferred: { text: 'Đã chuyển cho người khác', tone: 'warning' },
  conflict: { text: 'Xung đột', tone: 'warning' }, error: { text: 'Lỗi đồng bộ', tone: 'error' }, notApplied: { text: 'FBM chưa nhận', tone: 'error' },
  skipped: { text: 'Không đủ điều kiện', tone: 'neutral' }, unknownCategory: { text: 'Mã danh mục lạ', tone: 'error' }
};

/** Quyền đồng bộ mà nhãn ghi thay cho tình trạng: khách hoặc giao dịch không đi qua đồng bộ nên tình trạng không có nghĩa. */
FbmSync.SYNC_LABEL_PERMISSIONS = ['Không đồng bộ', 'Cấm đồng bộ'];

/**
 * Nhãn đồng bộ của một bản ghi: quyền Không/Cấm đồng bộ thì ghi quyền, ngược lại ghi tình trạng. Chữ tình trạng lạ (ô sửa tay, bản cũ) hiện nguyên văn tông `warning` để người dùng thấy chứ không bị che.
 * Thuần: nhận bản ghi đã đọc, không đọc Sheet.
 */
FbmSync.syncLabelOf = function (record) {
  var permission = String(record && record.fbmSyncPermission || '').trim();
  if (FbmSync.SYNC_LABEL_PERMISSIONS.indexOf(permission) >= 0) { return { text: permission, tone: 'neutral' }; }
  var status = String(record && record.syncStatus || '').trim();
  if (!status) { return FbmSync.SYNC_LABELS.notPushed; }
  var key = Object.keys(FbmSync.SYNC_STATUS).filter(function (k) { return FbmSync.SYNC_STATUS[k] === status; })[0];
  return key ? FbmSync.SYNC_LABELS[key] : { text: status, tone: 'warning' };
};

FbmSync.GRID_FIELDS = {
  customer: ['stt_rec_kh', 'ma_kh', 'ten_kh', 'ma_so_thue', 'ong_ba', 'dc_lh', 'dien_thoai', 'email', 'ten_tt', 'website', 'ten_lv', 'ten_qmo', 'ten_dclh_tinh', 'ten_loai', 'nh_kh1', 'nh_kh2', 'nh_kh3', 'ten_cv', 'ten_nguon_dm', 'nv_tele', 'nv_kd', 'ten_sp', 'ten_module', 'ngay_gd', 'ngay_kh', 'datetime0', 'nguoi_sua', 'xorder'],
  activity: ['id', 'ten_loai', 'ten_cv', 'details', 'start_date', 'end_date', 'ten_tt', 'owner', 'nguoi_sua', 'datetime0', 'line_nbr']
};

FbmSync.CUSTOMER_MEMVARS = [
  'stt_rec_kh', 'stt_rec_kh0', 'user_ref', 'ma_kh', 'ten_kh', 'kh_me', 'ngay_tl', 'ma_so_thue', 'ong_ba', 'chuc_danh',
  'dien_thoai', 'fax', 'email', 'website', 'ma_lvkd', 'qm_ns', 'sl_kt', 'loai_kh', 'nguon_dm', 'dc_lh', 'dc_lh_tinh',
  'dc_lh_quan', 'dc_lh_qg', 'dc_gh', 'nh_kh1', 'nh_kh2', 'nh_kh3', 'ma_cv', 'ma_sp', 'ma_module', 'ghi_chu', 'ma_tt',
  'status', 'controller', 'parentController', 'nv_kd', 'nv_tele', 'ngay_gd', 'ngay_kh', 'datetime0', 'nguoi_sua', 'nguoi_tim', 'id', 'ds_ma_hd'
];
// Field ngày trong form FBM: ô trống phải gửi null như form gốc; gửi "" thì FBM không đổi được sang ngày và trả HTTP 500 (FBM-046).
FbmSync.FORM_DATE_FIELDS = ['ngay_tl', 'ngay_gd', 'ngay_kh', 'datetime0', 'start_date', 'end_date', 'ngay_nhac'];
// Bảng con của form Customer (chia sẻ KH, người liên hệ phụ). ShinCRM không đồng bộ hai bảng này nhưng form lưu vẫn phải có, gửi rỗng và không đổi (ch13 13.4).
FbmSync.CUSTOMER_FORM_GRIDS = ['chiasekh', 'crlhkh'];
FbmSync.ACTIVITY_MEMVARS = [
  'id', 'event_yn', 'text', 'ma_cv', 'assigned_name', 'muc_do', 'start_date', 'start_time', 'end_date', 'end_time',
  'ngay_nhac', 'gio_nhac', 'full_day', 'details', 'private', 'share_user', 'share_group', 'ma_nhom', 'owner', 'comment',
  'nguoi_sua', 'datetime0', 'status', 'gia_bao', 'gia_dt', 'ma_dt', 'nd_chinh_sua', 'ma_sp', 'ma_module', 'ma_kh',
  'stt_rec', 'type', 'user_ref', 'fileupload', 'fileticket', 'filekey'
];

// Row form dùng cho OldValue; ô trống trong bảng là field chỉ hiển thị hoặc chưa dùng.
FbmSync.CUSTOMER_FORM_ROW_FIELDS = [];
FbmSync.CUSTOMER_FORM_ROW_FIELDS[0] = 'stt_rec_kh'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[1] = 'stt_rec_kh0'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[2] = 'user_ref'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[3] = 'ma_kh';
FbmSync.CUSTOMER_FORM_ROW_FIELDS[4] = 'ten_kh'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[5] = 'kh_me'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[7] = 'ngay_tl'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[8] = 'ma_so_thue'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[9] = 'ong_ba'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[10] = 'chuc_danh';
FbmSync.CUSTOMER_FORM_ROW_FIELDS[11] = 'dien_thoai'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[12] = 'fax'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[13] = 'email'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[14] = 'website'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[15] = 'ma_lvkd'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[17] = 'qm_ns'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[19] = 'sl_kt'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[20] = 'loai_kh'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[22] = 'nguon_dm';
FbmSync.CUSTOMER_FORM_ROW_FIELDS[24] = 'dc_lh'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[25] = 'dc_lh_tinh'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[27] = 'dc_lh_quan'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[29] = 'dc_lh_qg'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[31] = 'dc_gh'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[32] = 'nh_kh1'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[33] = 'nh_kh2'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[34] = 'nh_kh3'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[35] = 'ma_sp'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[37] = 'ma_module'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[38] = 'ma_cv'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[44] = 'ghi_chu'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[45] = 'ma_tt'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[47] = 'status'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[54] = 'nv_kd'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[55] = 'nv_tele'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[56] = 'ngay_gd'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[57] = 'ngay_kh'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[58] = 'datetime0'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[59] = 'nguoi_sua'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[60] = 'nguoi_tim'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[62] = 'id'; FbmSync.CUSTOMER_FORM_ROW_FIELDS[63] = 'ds_ma_hd';
FbmSync.ACTIVITY_FORM_ROW_FIELDS = [];
FbmSync.ACTIVITY_FORM_ROW_FIELDS[0] = 'id'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[1] = 'event_yn'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[2] = 'text'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[3] = 'ma_cv'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[5] = 'assigned_name'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[7] = 'muc_do'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[8] = 'start_date'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[9] = 'start_time'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[10] = 'end_date'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[11] = 'end_time'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[12] = 'ngay_nhac'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[13] = 'gio_nhac'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[14] = 'full_day'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[15] = 'details'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[16] = 'private'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[17] = 'share_user'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[18] = 'share_group'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[19] = 'ma_nhom'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[21] = 'owner'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[22] = 'comment'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[23] = 'nguoi_sua'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[24] = 'datetime0'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[25] = 'status'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[26] = 'gia_bao'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[27] = 'gia_dt'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[28] = 'ma_dt'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[29] = 'nd_chinh_sua'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[30] = 'ma_sp'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[31] = 'ma_module'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[37] = 'stt_rec'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[38] = 'type'; FbmSync.ACTIVITY_FORM_ROW_FIELDS[39] = 'user_ref';

FbmSync.FIELD_ALIASES = {
  customer: { id: 'ma_kh', companyName: 'ten_kh', taxNumber: 'ma_so_thue', phone: 'dien_thoai', email: 'email', address: 'dc_lh', province: 'dc_lh_tinh', website: 'website', contactPerson: 'ong_ba', leadSource: 'nguon_dm' },
  activity: { id: 'id', customerId: 'ma_kh', workDate: 'end_date', taskType: 'ma_cv', content: 'details', createdAt: 'datetime0' }
};

/* Chỉ fingerprint field nghiệp vụ; alias hiển thị không tham gia. */
FbmSync.FINGERPRINT_FIELDS = {
  // stt_rec_kh/ma_kh là định danh FBM riêng, không được biến thành thay đổi nội dung ShinCRM.
  customer: ['ten_kh', 'ma_so_thue', 'ong_ba', 'dien_thoai', 'email', 'website', 'dc_lh', 'dc_lh_tinh', 'nguon_dm'],
  // Quan hệ với Customer là khóa nối, không phải nội dung của Activity.
  activity: ['id', 'ma_cv', 'details', 'end_date']
};

/* Trường FBM sở hữu, đứng ngoài fingerprint nên hash không lộ khi chúng đổi; lượt kéo luôn ghi đè theo FBM (09/03, 09/04 Phần 6). */
FbmSync.PULL_OVERWRITE_FIELDS = {
  customer: ['fbmCustomerCode'],
  // customerId đã được đổi sang mã Customer ShinCRM trước khi so; FBM thắng để dòng lỡ xóa hoặc gõ sai mã khách tự nối lại, nếu không ngày giao dịch cuối của khách lệch FBM mãi.
  activity: ['enteredBy', 'customerId']
};

/* Ghi đè trường FBM sở hữu nào là sửa dữ liệu người dùng làm hỏng, cần để lại dấu ở Log; trường còn lại ghi đè lặng lẽ vì chỉ là thông tin hiển thị. */
FbmSync.PULL_OVERWRITE_LOGGED = {
  customerId: 'Giao dịch mất hoặc lệch mã khách so với FBM; đã nối lại vào khách '
};

/* Cột grid mang giá trị của một trường fingerprint khi tên khác: grid trả tên hiển thị, form và fingerprint dùng mã. */
FbmSync.GRID_COLUMN_OF = {
  customer: { dc_lh_tinh: 'ten_dclh_tinh', nguon_dm: 'ten_nguon_dm' },
  activity: { ma_cv: 'ten_cv' }
};
/* Cột kỹ thuật một lượt quét cần ngoài fingerprint: định danh, trường FBM ghi đè, sort key của con trỏ trang; Customer thêm `ten_cv` để so giao dịch cuối. */
FbmSync.SCAN_KEY_FIELDS = {
  customer: ['stt_rec_kh', 'ma_kh', 'ten_cv', 'ngay_gd', 'datetime0', 'xorder'],
  activity: ['owner', 'datetime0', 'line_nbr']
};
/** Danh sách cột của một lượt quét, nguồn duy nhất cho chiếu cột ở Extension và kiểm metadata grid; thêm trường fingerprint là tự có cột. */
FbmSync.scanFields = function (entity) {
  var columnOf = FbmSync.GRID_COLUMN_OF[entity] || {}, fields = [];
  (FbmSync.FINGERPRINT_FIELDS[entity] || []).map(function (alias) { return columnOf[alias] || alias; }).concat(FbmSync.SCAN_KEY_FIELDS[entity] || []).forEach(function (field) { if (fields.indexOf(field) < 0) { fields.push(field); } });
  return fields;
};

FbmSync.AUTH_VARS = {
  customer: [
    { Name: 'recordID', Type: 'String', Value: '' },
    { Name: 'viewPageMode', Type: 'Boolean' },
    { Name: 'viewParentController', Type: 'String', Value: '' }
  ],
  activity: [
    { Name: 'recordID', Type: 'String', Value: '' },
    { Name: 'viewPageMode', Type: 'Boolean', Value: false }
  ]
};

/* Controller lookup là tên API; mã trả về được giữ trong state phiên. */
FbmSync.SYNC_LOOKUPS = [
  { key: '@CAT_TINH_THANH', controller: 'crProvinceCity' },
  { key: '@CAT_NGUON_KH', controller: 'crLeadSource' },
  { key: '@CAT_CONG_VIEC', controller: 'crJob' }
];

/**
 * Trường của DATA_SCHEMA mà FBM không mang theo mỗi thực thể: lượt kéo không bao giờ đưa giá trị vào, nên giữ nguyên ở bản ghi đã có và lấy từ ngầm định của kênh FBM (`defaults_fbm_pull`) ở bản ghi mới.
 * Thêm trường vào DATA_SCHEMA mà FBM không có thì thêm vào đây; trường FBM mang thì không được ở đây vì ngầm định không bao giờ được dùng.
 */
FbmSync.LOCAL_FIELDS = {
  customer: ['note', 'fbmSyncPermission', 'verifyStatus', 'customerGroup', 'searchAliases', 'bidClosingDate', 'product', 'parentCompanyName'],
  activity: ['fbmSyncPermission', 'contractValue', 'priority', 'dueAt']
};
/** Trường bắt buộc của DATA_SCHEMA mà FBM không mang (thuần): nguồn duy nhất cho chỗ ném lỗi và chỗ kiểm trước lượt, để hai nơi không lệch nhau về trường nào phải có ngầm định. */
FbmSync.requiredLocalFields = function (entity) {
  return (FbmSync.LOCAL_FIELDS[entity] || []).filter(function (field) { return DATA_SCHEMA[entity][field].required === true; });
};

/** Trường bắt buộc FBM không mang, theo thực thể: khai `required` của phần ngầm định kéo FBM, để bộ kiểm cài đặt từ chối lưu khi thiếu. */
FbmSync.requiredLocalFieldMap = function () {
  var result = {};
  Object.keys(FbmSync.LOCAL_FIELDS).forEach(function (entity) { result[entity] = FbmSync.requiredLocalFields(entity); });
  return result;
};

FbmSync.ACTIVITY_MARKER_RE = /\s+#SC-([A-Za-z0-9_-]+)\s*$/;

/** Đọc field an toàn, phân biệt null/undefined với giá trị 0 hoặc false. */
FbmSync.value = function (record, key, fallback) {
  return record && record[key] !== undefined && record[key] !== null ? record[key] : (fallback === undefined ? '' : fallback);
};

/**
 * Bản ghi vắng hoặc đã chuyển cho người khác, và giao dịch của khách mang hai trạng thái đó, không được đẩy: người dùng không còn quyền với bản ghi bên FBM, đẩy chỉ sinh lỗi hoặc ghi nhầm sang bản ghi của người khác (09/05 Phần 9). Sửa trên Sheet vẫn giữ; cửa ghi chiều lấy về xét lại khi bản ghi được thấy lại.
 */
FbmSync.isPushFrozen = function (record, parent) {
  var frozen = [FbmSync.SYNC_STATUS.missing, FbmSync.SYNC_STATUS.transferred];
  return frozen.indexOf(String(record && record.syncStatus || '')) >= 0 || (!!parent && frozen.indexOf(String(parent.syncStatus || '')) >= 0);
};

/** Mã tạm TMP- đứng ngoài mọi kỳ quét để không bị đẩy nhầm lên FBM. */
FbmSync.isTemporaryRecord = function (entity, record) {
  var keys = entity === 'customer' ? ['id', 'fbmCustomerCode', 'fbmId', 'stt_rec_kh', 'ma_kh'] : ['id', 'fbmId', 'customerFbmCode'];
  return keys.some(function (key) { return /^TMP-/i.test(String(FbmSync.value(record, key, '')).trim()); });
};

