/**
 * Ngầm định của các kênh nhập, cả hai phía. Luật (`server/settings/SettingsDefaults.js` qua cổng cài đặt): hai loại `fixed`/`recent`, mốc ngày và ngày cố định, trường được mời, trường bắt buộc của kênh không người xem, bước chuyển từ dạng cũ, giá trị lệch Category. Sidebar (`client/schema/fieldLogic.html`): ngầm định máy và ngầm định kênh qua bộ áp chung `fieldDefaultsApply` (bản GAS in vào khung Sidebar). Ca kéo FBM kiểm phía lượt kéo.
 *
 * Chỗ hỏng trong im lặng đáng kiểm nhất: mã xem trước sinh từ bộ đếm là **chuỗi**; `recent` phải đi qua `Store.getLatestActivity` chứ không phải phần tử đầu mảng (có thể đã xóa mềm); ngầm định không bao giờ đè ô đã có giá trị.
 */
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { dungHop, ghiO } = require('../lib/dung-hop');
const { napServer, taoHopCat } = require('../lib/load-gas');
const { buildSettingsBox, noticesOf } = require('../lib/settings-box');
const { trongLanGoi } = require('../lib/gas/lan-goi');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');

function kiemLuat(so) {
  section('Ngầm định kênh nhập — hai loại, kiểm, chuyển dạng cũ');
  let hop;
  try { hop = buildSettingsBox().hop; } catch (err) { return ghiLoiNap(so, 'nạp cổng cài đặt', err); }

  checkThrows(so, 'phần cần Category mà người điều phối không truyền Category thì ném',
    () => hop.settingsValidate(hop.settingsSection('defaults_sidebar'), { items: {} }, {}), 'Category');

  // Ngầm định kênh: hai loại, giá trị kiểm bằng đúng bộ kiểm của cửa ghi.
  const fixed = (value) => ({ kind: 'fixed', value: value }), recent = (value) => ({ kind: 'recent', value: value });
  check(so, 'chưa lưu gì thì kênh Sidebar có ngầm định khởi đầu chuyển từ DATA_SCHEMA: ngày làm việc hôm nay, ba trường theo giao dịch gần nhất',
    hop.settingsValue('defaults_sidebar', 'items'),
    { activity: { workDate: fixed('today'), product: recent(''), priority: recent(''), dueAt: recent('') } });
  check(so, 'DATA_SCHEMA chỉ còn ngầm định của trường máy điền',
    ['customer', 'activity'].map((e) => Object.keys(hop.DATA_SCHEMA[e]).filter((n) => hop.DATA_SCHEMA[e][n].default && !hop.DATA_SCHEMA[e][n].readonly)), [[], []]);
  const saved = trongLanGoi(hop, () => hop.settingsSave({ defaults_sidebar: { items: { customer: { verifyStatus: fixed('Đã xác thực') }, activity: { dueAt: fixed('now'), workDate: fixed('today'), priority: recent('') } } } }));
  check(so, 'ngầm định có trong Category thì lưu; recent không cần dự phòng; trường có giờ phút nhận now, trường ngày nhận today',
    [saved.ok, saved.values.defaults_sidebar],
    [true, { items: { customer: { verifyStatus: fixed('Đã xác thực') }, activity: { dueAt: fixed('now'), workDate: fixed('today'), priority: recent('') } } }]);
  const fixedDates = hop.settingsDefaultsCheck({ customer: { bidClosingDate: fixed('2026-01-05') }, activity: { dueAt: fixed('2026-01-05 08:30') } }, {}, hop.categoryReadAll());
  check(so, 'trường ngày nhận cả ngày cố định, lưu ở dạng chữ ngày của dự án',
    [fixedDates.problems, fixedDates.values], [[], { customer: { bidClosingDate: fixed('2026-01-05') }, activity: { dueAt: fixed('2026-01-05 08:30') } }]);
  const badDefaults = hop.settingsValidate(hop.settingsSection('defaults_sidebar'), { items: {
    customer: { verifyStatus: fixed('Không có'), id: fixed('KH1'), khongCo: fixed('x'), note: recent('a'), product: fixed(''), searchAliases: { kind: 'la', value: 'x' } },
    activity: { workDate: fixed('now') }, la: {} } }, { category: hop.categoryReadAll() });
  check(so, 'ngầm định chặn giá trị ngoài Category, trường máy điền, trường lạ, recent ở Customer, fixed rỗng, loại lạ, mốc now ở trường chỉ có ngày và thực thể lạ',
    [badDefaults.ok, ['Không có', 'máy điền', 'khongCo', 'recent.', 'cần một giá trị', 'fixed hoặc recent', 'không nhận mốc now', 'la'].map((t) => badDefaults.problems[0].reason.indexOf(t) >= 0)], [false, Array(8).fill(true)]);
  const uniqueField = Object.keys(hop.DATA_SCHEMA.customer).filter((n) => hop.DATA_SCHEMA.customer[n].unique && !hop.DATA_SCHEMA.customer[n].readonly)[0];
  if (uniqueField) {
    check(so, 'trường duy nhất không đặt ngầm định (mọi bản ghi mới sẽ trùng)',
      hop.settingsDefaultsCheck({ customer: { [uniqueField]: fixed('x') } }, {}, hop.categoryReadAll()).problems[0].reason.indexOf('khác nhau') >= 0, true);
  }
  check(so, 'kênh khai trường bắt buộc thì thiếu giá trị (kể cả recent không dự phòng) bị từ chối',
    hop.settingsDefaultsCheck({ activity: { priority: recent('') } }, { required: () => ({ activity: ['priority'], customer: ['verifyStatus'] }) }, hop.categoryReadAll()).problems.map((p) => p.field), ['priority', 'verifyStatus']);

  // Bước chuyển dữ liệu: dạng cũ `values` trơn thành `fixed`, phủ lên ngầm định khởi đầu.
  const legacy = buildSettingsBox({}, ['Đã xác thực']);
  legacy.props['SETTINGS:defaults_sidebar'] = JSON.stringify({ values: { customer: { verifyStatus: 'Đã xác thực', note: '' }, activity: { priority: 'Cao' } } });
  check(so, 'dạng cũ đọc thành fixed, ô rỗng bỏ, giá trị cũ thắng ngầm định khởi đầu cùng trường',
    legacy.hop.settingsValue('defaults_sidebar', 'items'),
    { activity: { workDate: fixed('today'), product: recent(''), priority: fixed('Cao'), dueAt: recent('') }, customer: { verifyStatus: fixed('Đã xác thực') } });

  // Category đổi sau khi lưu: giá trị lệch bị bỏ và có thông báo; khớp lại thì thông báo tự hết.
  const stale = buildSettingsBox({ defaults_sidebar: { items: { customer: { verifyStatus: fixed('Đã xác thực') } } } }, ['Chưa xác thực']);
  const staleRead = trongLanGoi(stale.hop, () => stale.hop.settingsReadAll(stale.hop.categoryReadAll()));
  check(so, 'ngầm định lệch Category thì không điền và phát settings_stale theo tên phần',
    [staleRead.defaults, noticesOf(stale.hop, 'settings_stale').map((n) => n.scope)], [{}, ['defaults_sidebar']]);
  ghiO(stale, 'Category', stale.hop.SHEET_LAYOUT.Category.firstDataRow + 1, '@CAT_XAC_THUC', 'Đã xác thực');
  const matchedRead = trongLanGoi(stale.hop, () => stale.hop.settingsReadAll(stale.hop.categoryReadAll()));
  check(so, 'Category khớp lại thì ngầm định điền lại và thông báo tự hết',
    [matchedRead.defaults, noticesOf(stale.hop, 'settings_stale').length], [{ customer: { verifyStatus: fixed('Đã xác thực') } }, 0]);
}

function kiemSidebar(so) {
  section('fieldLogic — ngầm định máy và ngầm định kênh Sidebar của form');

  let hop;
  try {
    hop = napTheoSidebar(['client/schema/schemaAccess.html', 'client/ram/store.html', 'client/ram/columns.html', 'client/schema/fieldLogic.html']);
    hop.Schema = hop.buildSchema(dungHop().hop.DATA_SCHEMA);
  } catch (err) {
    return ghiLoiNap(so, 'nạp fieldLogic cùng bảng khai trường thật', err);
  }

  const moc = new Date(2026, 8, 5, 14, 7, 3);
  check(so, 'today ra YYYY-MM-DD theo giờ máy, không lệch múi giờ', hop.fieldLogicToday(moc), '2026-09-05');
  check(so, 'now ra YYYY-MM-DD HH:mm, dấu cách chứ không phải chữ T', hop.fieldLogicNow(moc), '2026-09-05 14:07');

  // Mã xem trước: bộ đếm là chuỗi, và mã phải đủ sáu chữ số.
  hop.Store.config = { counters: { customer: '17', activity: '4' } };
  check(so, 'mã xem trước là bộ đếm cộng một, đệm đủ sáu chữ số',
    [hop.DEFAULTS.nextCustomerCode(), hop.DEFAULTS.nextActivityCode()], ['CUS-000018', 'ACT-000005']);

  hop.Store.config = { counters: {} };
  check(so, 'chưa có bộ đếm cho thực thể thì trả chuỗi rỗng, không đoán số 1', hop.DEFAULTS.nextCustomerCode(), '');

  hop.Store.config = { counters: { customer: 'không phải số' } };
  check(so, 'bộ đếm hỏng thì trả chuỗi rỗng chứ không ra CUS-00NaN', hop.DEFAULTS.nextCustomerCode(), '');

  // Ngầm định kênh Sidebar: bảng khai GAS đã kiểm, áp qua bộ áp chung.
  const fixed = (value) => ({ kind: 'fixed', value: value }), recent = (value) => ({ kind: 'recent', value: value });
  hop.storeReset();
  hop.Store.config = { counters: { activity: '9' }, defaults: { activity: { workDate: fixed('today'), dueAt: fixed('now'), priority: recent('Thấp'), product: recent(''), content: fixed('Gọi lại') }, customer: { verifyStatus: fixed('Chưa xác thực'), province: fixed('Hà Nội'), bidClosingDate: fixed('2026-12-31') } } };
  hop.Store.activitiesByCustomer['CUS-000001'] = [
    { id: 'ACT-000009', customerId: 'CUS-000001', workDate: '2026-09-04', priority: 'Cao', product: 'Thép hình H', recordStatus: 'active' },
    { id: 'ACT-000003', customerId: 'CUS-000001', workDate: '2026-08-01', priority: 'Thấp', product: 'Tôn', recordStatus: 'active' }
  ];
  hop.Store.activitiesByCustomer['CUS-000002'] = [
    { id: 'ACT-000020', customerId: 'CUS-000002', workDate: '2026-09-05', priority: 'Khẩn', product: 'Ống', recordStatus: 'deleted' },
    { id: 'ACT-000011', customerId: 'CUS-000002', workDate: '2026-09-01', priority: 'Vừa', product: '', recordStatus: 'active' }
  ];

  const moi = hop.fieldLogicNewRecord('activity', { customerId: 'CUS-000001' });
  check(so, 'recent lấy giá trị của giao dịch gần nhất cùng khách và báo tên trường kế tục; fixed điền giá trị cố định',
    [moi.record.priority, moi.record.product, moi.record.content, moi.carried.sort()], ['Cao', 'Thép hình H', 'Gọi lại', ['priority', 'product']]);
  check(so, 'mốc today và now đổi thành ngày theo giờ máy, mã xem trước vẫn từ ngầm định máy',
    [/^\d{4}-\d{2}-\d{2}$/.test(moi.record.workDate), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(moi.record.dueAt), moi.record.id], [true, true, 'ACT-000010']);
  const deletedFirst = hop.fieldLogicNewRecord('activity', { customerId: 'CUS-000002' });
  check(so, 'giao dịch đầu mảng đã xóa mềm thì recent lấy bản còn dùng; bản đó để trống ô thì không kế tục ô đó',
    [deletedFirst.record.priority, deletedFirst.record.product, deletedFirst.carried], ['Vừa', undefined, ['priority']]);
  const rong = hop.fieldLogicNewRecord('activity', { customerId: 'CUS-000404' });
  check(so, 'khách chưa có giao dịch thì recent dùng giá trị dự phòng, không báo kế tục; không có dự phòng thì để trống',
    [rong.record.priority, rong.record.product, rong.carried], ['Thấp', undefined, []]);
  check(so, 'ô đã có giá trị (seed) không bị ngầm định nào đè, kể cả recent và mốc ngày',
    [hop.fieldLogicNewRecord('activity', { customerId: 'CUS-000001', workDate: '2026-01-01', priority: 'Khẩn' }).record.workDate, hop.fieldLogicNewRecord('activity', { customerId: 'CUS-000001', priority: 'Khẩn' }).record.priority], ['2026-01-01', 'Khẩn']);
  const customerForm = hop.fieldLogicNewRecord('customer', { province: 'Đà Nẵng' });
  check(so, 'form khách điền ngầm định của khách, ngày cố định giữ nguyên, seed thắng; không lan sang thực thể khác',
    [customerForm.record.verifyStatus, customerForm.record.province, customerForm.record.bidClosingDate, moi.record.verifyStatus], ['Chưa xác thực', 'Đà Nẵng', '2026-12-31', undefined]);
  check(so, 'Sidebar chạy đúng bản bộ áp của GAS (in nguyên văn qua sidebarServerData)',
    String(hop.fieldDefaultsApply), String(napServer(taoHopCat(), 'server/settings/FieldDefaultsApply.js').fieldDefaultsApply));

  // Bảng DEFAULTS thiếu tên là lỗi bảng khai, phải hét lên chứ không im lặng để trống ô.
  const luu = hop.DEFAULTS.nextActivityCode;
  delete hop.DEFAULTS.nextActivityCode;
  checkThrows(so, 'trường khai ngầm định không có trong bảng DEFAULTS thì nói rõ các tên hiện có',
    () => hop.fieldLogicNewRecord('activity', {}), 'không có trong bảng DEFAULTS');
  hop.DEFAULTS.nextActivityCode = luu;

  check(so, 'đệm số giữ nguyên số dài hơn ô đệm chứ không cắt mất chữ số',
    [hop.fieldLogicPad(7, 6), hop.fieldLogicPad(1234567, 6)], ['000007', '1234567']);
}

function chay(so) {
  kiemLuat(so);
  kiemSidebar(so);
}

module.exports = { chay };
