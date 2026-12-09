/**
 * Bảng khai các phần cài đặt người dùng chỉnh được, và danh sách gom phần của mọi module cho cổng cài đặt. Tài liệu 01 Phần 2.8.
 *
 * Một phần là dữ liệu: `name` (tên phần, cũng là đuôi khóa kho), `owner` (module sở hữu), `label`, `fields` theo tên trường; `sidebarConfig: true` khi phần nằm trong gói `config` của Sidebar (lưu xong phải nạp lại); `page` (tên trang của màn Cài đặt chứa phần này; phần có màn và lệnh riêng như `fbm_*` không khai, trừ phần ngầm định kéo FBM); `check` (tùy chọn, thuần) nhận giá trị hiệu lực cả phần, trả danh sách `{ field, reason }` cho ràng buộc giữa các trường. Mỗi trường có `kind` (một kiểu của `SETTINGS_KINDS`), `label`, `hint` (hướng dẫn cho màn Cài đặt), `default` (tùy chọn: giá trị khi để trống, nơi duy nhất giữ mặc định), `advanced: true` (màn xếp trường vào khu Nâng cao), `placeholder` (chữ mờ trong ô trống) và thuộc tính riêng của kiểu (`options` + `empty`, `min`, `max`, `entities`, `pattern`, `maxItems`).
 *
 * Ngầm định gõ tay gắn với kênh nhập: mỗi kênh một phần riêng (`defaults_sidebar` của lõi, `defaults_fbm_pull` của `fbm_sync`, sau này kênh bot có phần của bot), cùng kiểu `fieldDefaults` nên cùng một bộ kiểm.
 *
 * Gõ sai mà làm hỏng code thì không thuộc đây mà thuộc `SETTINGS` (tài liệu 01 Phần 2.8).
 */

/** Nguồn log có thể bật vết; `all` và tổ hợp là lựa chọn vận hành, không phải nguồn mới. */
var LOG_TRACE_SOURCE_OPTIONS = ['off', 'all', 'core', 'sidebar', 'fbm_sync', 'core,sidebar'];

/** Tên trường của phần `core_ops`; mỗi tên đặt cạnh chỗ đọc nó để bên đọc không gõ chuỗi tay. */
var LOG_TRACE_SETTING = 'LOG_TRACE';
var CELL_BUDGET_SETTING = 'CELL_BUDGET';
var USER_NAME_SETTING = 'USER_NAME';

function coreSettingsSections() {
  return [
    {
      name: 'core_ops',
      owner: 'core',
      label: 'Hệ thống',
      page: 'system',
      sidebarConfig: true,
      fields: {
        [USER_NAME_SETTING]: {
          kind: 'text', label: 'Tên người dùng', max: 100,
          hint: 'Tự điền vào cột "Người tạo trên FBM" của giao dịch tạo mới. Gõ đúng tên đầy đủ của tài khoản FBM để giao dịch chưa và đã đồng bộ hiện cùng một tên. Để trống = cột này trống cho tới khi giao dịch được đồng bộ.'
        },
        [LOG_TRACE_SETTING]: {
          kind: 'select', label: 'Ghi log chi tiết', options: LOG_TRACE_SOURCE_OPTIONS, empty: 'off', advanced: true,
          hint: 'Chỉ bật trong lúc chẩn đoán lỗi: ghi log chi tiết ra sheet Log. Mật khẩu, cookie, token luôn bị che nhưng dữ liệu khách ghi nguyên văn. Tắt trước khi chia sẻ tệp.'
        },
        [CELL_BUDGET_SETTING]: {
          kind: 'number', label: 'Trần số ô của tệp', min: 1, advanced: true, placeholder: CELL_BUDGET_DEFAULT + ' (mặc định)',
          hint: 'Trần tổng số ô của cả tệp, tính cả ô rỗng. Vượt trần thì Sidebar chặn, không nạp dữ liệu. Để trống = dùng mặc định ' + CELL_BUDGET_DEFAULT + ' ô.'
        }
      }
    },
    {
      name: 'core_data',
      owner: 'core',
      label: 'Sheet quản trị',
      page: 'view',
      sidebarConfig: true,
      fields: {
        sort: {
          kind: 'sortLevels', label: 'Sắp xếp chung',
          hint: 'Thứ tự sắp xếp mặc định của sheet quản trị, cấp trên ưu tiên trước. Sheet quản trị có ô sắp xếp riêng thì dùng ô riêng.'
        }
      }
    },
    {
      name: 'core_columns',
      owner: 'core',
      label: 'Kiểu cột tự thêm',
      page: 'columns',
      sidebarConfig: true,
      legacy: settingsColumnTypesLegacy,
      fields: settingsColumnTypesFields()
    },
    {
      name: 'defaults_sidebar',
      owner: 'core',
      page: 'defaults_sidebar',
      sidebarConfig: true,
      label: 'Ngầm định khi nhập trên Sidebar',
      fields: {
        items: {
          kind: 'fieldDefaults', label: 'Giá trị điền sẵn', initial: SETTINGS_SIDEBAR_DEFAULTS_INITIAL, legacy: settingsDefaultsLegacy,
          hint: 'Giá trị điền sẵn vào ô còn trống của form thêm mới trên Sidebar: fixed là giá trị cố định, recent lấy theo giao dịch gần nhất của khách (ô giá trị là dự phòng). Giá trị không còn hợp lệ (ví dụ đã xóa khỏi Category) thì không điền và Sidebar báo để sửa.'
        }
      }
    }
  ];
}

/**
 * Module có phần cài đặt riêng tự đăng ký hàm trả danh sách phần ở tệp của mình, khóa là tên module; lõi không biết module nào tồn tại. Module không có trong bản cài thì không đăng ký, nên không có phần của nó.
 * Khai báo dạng `var ... typeof` vì GAS nạp tệp không theo thứ tự cố định: tệp đăng ký có thể chạy trước tệp này.
 */
var SETTINGS_SECTION_PROVIDERS = typeof SETTINGS_SECTION_PROVIDERS !== 'undefined' ? SETTINGS_SECTION_PROVIDERS : {};

/** Mọi phần cài đặt đang có. Hai phần trùng tên là lỗi lập trình (hai module tranh một khóa kho), ném ngay. */
function settingsSectionList() {
  var list = coreSettingsSections();
  Object.keys(SETTINGS_SECTION_PROVIDERS).forEach(function (owner) { list = list.concat(SETTINGS_SECTION_PROVIDERS[owner]()); });
  var seen = {};
  list.forEach(function (section) {
    if (seen[section.name]) { throw new Error('Hai module cùng khai phần cài đặt "' + section.name + '" (' + seen[section.name] + ', ' + section.owner + ').'); }
    seen[section.name] = section.owner;
  });
  return list;
}

/**
 * Cây trang của màn Cài đặt (Sidebar). Một trang là dữ liệu: `name`, `parent` (tên trang cha; trang gốc `home` không có), `label`, `hint` (một dòng dưới tên ở dòng danh mục, cho trang không có tóm tắt giá trị), `order` (thứ tự trong trang cha), `opens` (tùy chọn: hành động Sidebar mở màn riêng của module thay vì một trang của màn này).
 * Loại trang suy từ cây, không khai: có `opens` là trang trỏ, có trang con là trang danh mục, có phần cài đặt (`page` của phần) là trang sửa. Luật cây do `settingsPageTree` kiểm.
 */
var SETTINGS_ROOT_PAGE = 'home';

function coreSettingsPages() {
  return [
    { name: SETTINGS_ROOT_PAGE, owner: 'core', label: 'Cài đặt' },
    { name: 'system', owner: 'core', parent: SETTINGS_ROOT_PAGE, label: 'Hệ thống', order: 10 },
    { name: 'view', owner: 'core', parent: SETTINGS_ROOT_PAGE, label: 'Sheet quản trị', order: 20 },
    { name: 'columns', owner: 'core', parent: SETTINGS_ROOT_PAGE, label: 'Kiểu cột tự thêm', hint: 'Kiểu dữ liệu của cột @ tự thêm vào sheet kho', order: 25 },
    { name: 'defaults', owner: 'core', parent: SETTINGS_ROOT_PAGE, label: 'Ngầm định', hint: 'Giá trị điền sẵn cho bản ghi mới, theo nguồn nhập', order: 30 },
    { name: 'defaults_sidebar', owner: 'core', parent: 'defaults', label: 'Khi nhập trên Sidebar', order: 10 }
  ];
}

/** Ngầm định khởi đầu của kênh Sidebar (khi chưa lưu gì): ngày làm việc là hôm nay, sản phẩm, ưu tiên và hạn xử lý theo giao dịch gần nhất của khách. */
var SETTINGS_SIDEBAR_DEFAULTS_INITIAL = {
  activity: { workDate: { kind: 'fixed', value: 'today' }, product: { kind: 'recent', value: '' }, priority: { kind: 'recent', value: '' }, dueAt: { kind: 'recent', value: '' } }
};

/** Một trường kiểu cột cho mỗi sheet kho, nhãn là tên sheet. Cột không khai được đọc là chữ. */
function settingsColumnTypesFields() {
  var fields = {};
  Object.keys(ENTITY_SHEETS).forEach(function (entity) { fields[entity] = { kind: 'columnTypes', entity: entity, label: ENTITY_SHEETS[entity] }; });
  return fields;
}

/**
 * Bước chuyển dữ liệu: kiểu cột từng nằm ở `core_data.columnTypes` (một bảng chung hai sheet). Chưa có khóa `core_columns` thì cổng đọc giá trị cũ chia theo tiền tố mã; lần ghi cài đặt đầu tiên ghi nó thành khóa mới trước khi ghi đè `core_data` (`settingsMigrateLegacy`). Mã không thuộc sheet nào bị bỏ, vì bộ kiểm mới cũng không nhận.
 */
function settingsColumnTypesLegacy() {
  var old = documentPropertyJson(documentProps(), SETTINGS_KEY_PREFIX + 'core_data', 'cài đặt Sheet quản trị', 'object');
  if (!old || !old.columnTypes || typeof old.columnTypes !== 'object') { return null; }
  var result = {};
  Object.keys(ENTITY_SHEETS).forEach(function (entity) { result[entity] = {}; });
  Object.keys(old.columnTypes).forEach(function (code) { var entity = entityOfColumnCode(code); if (entity) { result[entity][code] = old.columnTypes[code]; } });
  return result;
}

/** Module có trang riêng tự đăng ký ở tệp của mình, cùng khuôn `SETTINGS_SECTION_PROVIDERS`. */
var SETTINGS_PAGE_PROVIDERS = typeof SETTINGS_PAGE_PROVIDERS !== 'undefined' ? SETTINGS_PAGE_PROVIDERS : {};

/** Mọi trang đang có, chưa kiểm cây. */
function settingsPageList() {
  var list = coreSettingsPages();
  Object.keys(SETTINGS_PAGE_PROVIDERS).forEach(function (owner) { list = list.concat(SETTINGS_PAGE_PROVIDERS[owner]()); });
  return list;
}
