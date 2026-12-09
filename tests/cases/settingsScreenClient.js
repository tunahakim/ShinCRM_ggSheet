/**
 * Ca kiểm cho màn Cài đặt phía Sidebar (`client/screen/settingsScreen.html`, `settingsScreenFlow.html`): cây trang vẽ từ bảng khai GAS, đi giữa các trang, chữ gõ vào kho, trường tập hợp (dòng, ngầm định), lưu theo trang, lỗi theo ô, phần hỏng khóa, cổng chưa lưu. Chỗ hỏng âm thầm được kiểm kỹ: rời trang đang có chữ chưa lưu phải bị cổng giữ lại; thêm/xóa dòng không được làm chữ đã gõ ở dòng khác trôi sang dòng bên cạnh (chỉ số dòng đổi); lưu phải gửi cả phần chứ không chỉ ô đổi (cổng lưu thay cả phần); ngầm định chỉ hiện trường đã đặt và chỉ mời trường bộ kiểm không chặn; ô sai ở thẻ đang ẩn phải được đưa ra trước mắt.
 */

const { dungKhungForm, goO } = require('../lib/khung-form');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { dungHop } = require('../lib/dung-hop');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');

const STORED = {
  core_ops: { USER_NAME: 'Lan', LOG_TRACE: 'core', CELL_BUDGET: '600000' },
  core_data: { sort: [] },
  core_columns: { customer: [{ col: '@CUS_RIENG', type: 'NUMBER' }], activity: [] },
  defaults_sidebar: { items: { customer: { verifyStatus: { kind: 'fixed', value: 'Đã xác thực' } } } }
};
const SUMMARIES = { core_ops: 'Tên người dùng: Lan', core_data: '', core_columns: 'Customer: 1 cột', defaults_sidebar: 'Khách hàng: 1' };

/** Khung form cộng bảng khai thật của GAS, cửa GAS giả ghi lại lời gọi, và chỗ bận giả (dải bận có test riêng). */
function build(replies) {
  const hop = dungKhungForm();
  hop.SIDEBAR_SERVER_DATA = { settings: dungHop().hop.settingsScreenSpec() };
  hop.calls = [];
  hop.reply = (name, value) => { replies[name] = value; };
  hop.callServer = (name, args) => { hop.calls.push([name, JSON.parse(JSON.stringify(args))]); return Promise.resolve(JSON.parse(JSON.stringify(replies[name]))); };
  hop.SAVE_FLOW_KEY = 'saveFlow';
  hop.sidebarBusyKeyHeld = () => false;
  hop.sidebarBusyKeyHold = () => null;
  hop.sidebarBusyRun = (message, work) => work();
  return hop;
}

const body = (hop) => hop.document.getElementById('sidebar-body');
const text = (hop) => body(hop).textContent;
const fieldNames = (hop) => body(hop).querySelectorAll('[data-field]').map((o) => o.getAttribute('data-field'));
const navRows = (hop) => body(hop).querySelectorAll('.shin-list-item[data-action]').map((o) => [o.getAttribute('data-action'), o.getAttribute('data-pick')]);
const header = (hop) => hop.document.getElementById('sidebar-header').querySelectorAll('[data-action]').map((o) => o.getAttribute('data-action'));
const page = (hop) => hop.screenStateTop().ui.page;
const SEEN_ACTIONS = new Set(); // tên hành động của mọi nút đã thấy qua các trang
const seeActions = (hop) => hop.document.querySelectorAll('[data-action]').forEach((o) => SEEN_ACTIONS.add(o.getAttribute('data-action')));
/** Chọn một giá trị ở ô chọn: đi qua đúng cửa ghi kho của bộ nghe chung. */
const choose = (hop, path, value) => hop.formCollectStore({ entity: 'settings', name: path.slice('settings.'.length) }, value, false);
const lastSave = (hop) => hop.calls.filter((c) => c[0] === 'sidebarSettingsSave').slice(-1)[0][1][0];

async function checkTree(so, hop) {
  const opened = hop.settingsScreenOpen();
  check(so, 'vừa mở: khung settings ở đỉnh, trang gốc, chữ đang nạp', [hop.ScreenState.screen, page(hop), text(hop).indexOf('Đang nạp cài đặt') >= 0], ['settings', 'home', true]);
  await opened;
  seeActions(hop);
  check(so, 'trang gốc: mỗi trang con một dòng bấm được, không có ô và không có nút Lưu',
    [navRows(hop), fieldNames(hop), header(hop)], [[['settingsPage', 'system'], ['settingsPage', 'view'], ['settingsPage', 'columns'], ['settingsPage', 'defaults']], [], ['settingsBack']]);
  check(so, 'dòng của trang sửa hiện tóm tắt GAS gửi, trang danh mục hiện hướng dẫn', [text(hop).indexOf('Tên người dùng: Lan') >= 0, text(hop).indexOf('theo nguồn nhập') >= 0], [true, true]);
  hop.settingsScreenGo('system');
  seeActions(hop);
  check(so, 'trang Hệ thống: ô theo thứ tự khai, trường kỹ thuật dưới tiêu đề Nâng cao, có nút Lưu',
    [fieldNames(hop), text(hop).indexOf('Nâng cao') > text(hop).indexOf('Tên người dùng'), header(hop)],
    [['settings.core_ops.USER_NAME', 'settings.core_ops.LOG_TRACE', 'settings.core_ops.CELL_BUDGET'], true, ['settingsBack', 'saveForm']]);
  check(so, 'ô hiện giá trị đang lưu, ô chọn hiện đúng mã trong biến code', [hop.document.querySelector('[data-field="settings.core_ops.CELL_BUDGET"]').value, text(hop).indexOf('core') >= 0], ['600.000', true]);
  hop.settingsScreenBack();
  check(so, 'lùi từ trang sửa về trang cha', page(hop), 'home');
  hop.settingsScreenBack();
  check(so, 'lùi ở trang gốc là đóng Cài đặt', [hop.ScreenState.screen, hop.ScreenState.formStack.length], ['view', 0]);
  await hop.settingsScreenOpen('defaults_sidebar');
  check(so, 'mở kèm tên phần (nút của thông báo) thì vào thẳng trang của phần đó', page(hop), 'defaults_sidebar');
  hop.settingsScreenBack();
  check(so, 'trang Ngầm định là danh mục các kênh nhập', navRows(hop), [['settingsPage', 'defaults_sidebar']]);
  hop.settingsScreenBack(); hop.settingsScreenBack();
}

async function checkEditAndSave(so, hop) {
  await hop.settingsScreenOpen();
  hop.settingsScreenGo('system');
  const provider = hop.settingsScreenUnsavedProvider();
  check(so, 'chưa gõ gì: không có thay đổi, lùi chạy được', [provider.read().dirty, provider.canRun({ action: 'settingsBack' }, provider.read())], [false, true]);
  goO(hop, 'settings.core_ops.CELL_BUDGET', '700000');
  check(so, 'gõ vào ô: vào kho theo đường nháp và tính là thay đổi', [hop.screenStateTop().draft['settings.core_ops.CELL_BUDGET'], provider.read().dirty, provider.read().fieldIds], ['700000', true, ['shin-f-settings-core_ops-CELL_BUDGET']]);
  check(so, 'đang có thay đổi: Lưu và thao tác trong trang chạy được; lùi, đóng, sang trang bị giữ lại',
    ['saveForm', 'settingsRowAdd', 'settingsBack', 'cancelForm', 'settingsPage', 'openSettings'].map((action) => provider.canRun({ action }, provider.read())), [true, true, false, false, false, false]);
  goO(hop, 'settings.core_ops.CELL_BUDGET', '600000');
  check(so, 'gõ lại đúng giá trị cũ: hết thay đổi', provider.read().dirty, false);
  goO(hop, 'settings.core_ops.CELL_BUDGET', 'abc');
  hop.reply('sidebarSettingsSave', { ok: false, problems: [{ section: 'core_ops', field: 'CELL_BUDGET', label: 'Trần số ô', reason: 'Trần số ô: phải là số nguyên.' }] });
  await hop.settingsScreenSave(true);
  check(so, 'lưu gửi cả phần đang sửa, không chỉ ô đổi, không gửi phần không đổi', [Object.keys(lastSave(hop)), lastSave(hop).core_ops], [['core_ops'], { USER_NAME: 'Lan', LOG_TRACE: 'core', CELL_BUDGET: 'abc' }]);
  check(so, 'lưu sai: ở lại trang, giữ nháp, lỗi hiện dưới ô', [page(hop), hop.screenStateTop().draft['settings.core_ops.CELL_BUDGET'], text(hop).indexOf('phải là số nguyên') >= 0], ['system', 'abc', true]);
  goO(hop, 'settings.core_ops.CELL_BUDGET', '650000');
  check(so, 'gõ lại vào ô sai thì dấu lỗi của ô đó mất', hop.screenStateTop().errors['settings.core_ops.CELL_BUDGET'], undefined);
  hop.reply('sidebarSettingsSave', { ok: true, values: { core_ops: { USER_NAME: 'Lan', LOG_TRACE: 'core', CELL_BUDGET: '650000' } }, summaries: { core_ops: 'Tên người dùng: Lan · Trần số ô của tệp: 650000' } });
  await hop.settingsScreenSave(true);
  check(so, 'lưu đúng: nhận bản lưu mới, hết nháp, lùi lên trang cha và dòng tóm tắt hiện giá trị mới',
    [hop.screenStateTop().record.core_ops.CELL_BUDGET, Object.keys(hop.screenStateTop().draft), page(hop), text(hop).indexOf('650000') >= 0], ['650000', [], 'home', true]);
  // Cổng chưa lưu: chọn Lưu thì chỉ lưu, hành động đang chờ (lùi) tự chạy sau nên lưu không được tự lùi thêm một trang.
  hop.settingsScreenGo('system');
  goO(hop, 'settings.core_ops.USER_NAME', 'Mai');
  hop.reply('sidebarSettingsSave', { ok: true, values: { core_ops: { USER_NAME: 'Mai', LOG_TRACE: 'core', CELL_BUDGET: '650000' } }, summaries: { core_ops: 'Tên người dùng: Mai' } });
  const viaGate = await provider.save();
  check(so, 'Lưu qua cổng chưa lưu: báo đạt và ở nguyên trang cho hành động đang chờ', [viaGate.ok, page(hop)], [true, 'system']);
  goO(hop, 'settings.core_ops.USER_NAME', 'Hoa');
  provider.discard();
  check(so, 'Bỏ thay đổi qua cổng: hết nháp, ô về giá trị đang lưu', [provider.read().dirty, hop.document.querySelector('[data-field="settings.core_ops.USER_NAME"]').value], [false, 'Mai']);
  const before = hop.calls.length;
  await hop.settingsScreenSave(true);
  check(so, 'không đổi gì mà bấm Lưu: chỉ lùi trang, không gọi GAS lưu', [page(hop), hop.calls.slice(before).length], ['home', 0]);
  hop.settingsScreenBack();
}

async function checkRows(so, hop) {
  const path = 'settings.core_columns.customer', sort = 'settings.core_data.sort';
  hop.Store.setColumns({ customer: [{ code: '@CUS_RIENG', label: 'Cột riêng', owner: 'custom' }, { code: '@CUS_MA_KH', label: 'Mã khách', owner: 'schema' }], activity: [{ code: '@ACT_MOI', label: 'Ngày hẹn', owner: 'custom' }] });
  await hop.settingsScreenOpen();
  hop.settingsScreenGo('columns');; seeActions(hop);
  const options = hop.renderChoiceOptions(hop.document.querySelector('[data-field="' + path + '.0.col"]')).map((o) => [o.value, o.meta]);
  check(so, 'kiểu cột: mỗi sheet một khu, mỗi dòng ô mã cột và ô kiểu; nhãn ô là chữ hàng 2; ô mã chỉ mời cột tự thêm của đúng sheet',
    [fieldNames(hop), text(hop).indexOf('Cột riêng') >= 0, options], [[path + '.0.col', path + '.0.type'], true, [['@CUS_RIENG', 'Cột riêng']]]);
  hop.settingsScreenRowAdd(path);
  goO(hop, path + '.1.col', '@CUS_MAT');
  choose(hop, path + '.1.type', 'DATE');
  hop.settingsScreenItemRemove(path + '.0');
  check(so, 'xóa dòng trên: chữ đã gõ ở dòng dưới dồn lên đúng chỗ, nháp ô con cũ bị bỏ; cột không còn trên sheet thì nhãn ô báo để xóa khỏi cài đặt',
    [hop.settingsScreenValue(hop.screenStateTop(), path), Object.keys(hop.screenStateTop().draft), text(hop).indexOf('không còn trên sheet Customer') >= 0], [[{ col: '@CUS_MAT', type: 'DATE' }], [path], true]);
  hop.reply('sidebarSettingsSave', { ok: true, values: { core_columns: { customer: [{ col: '@CUS_MAT', type: 'DATE' }], activity: [] } }, summaries: { core_columns: 'Customer: 1 cột' } });
  await hop.settingsScreenSave(true);
  const columnsSaved = lastSave(hop);
  hop.settingsScreenGo('view');
  [1, 2].forEach(() => hop.settingsScreenRowAdd(sort));
  [['.0.col', '@CUS_MA_KH'], ['.1.sheet', 'activity']].forEach(([key, value]) => choose(hop, sort + key, value));
  hop.settingsScreenItemMove(sort + '.1', 'up');
  const activityOptions = hop.renderChoiceOptions(hop.document.querySelector('[data-field="' + sort + '.0.col"]')).map((o) => o.value);
  hop.reply('sidebarSettingsSave', { ok: true, values: { core_data: { sort: [] } }, summaries: { core_data: '' } });
  await hop.settingsScreenSave(true);
  check(so, 'lưu gửi nguyên cả phần (cả khu không đổi); sắp xếp: dòng mới theo mẫu GAS, nút lên đổi thứ tự cấp, đổi sheet thì ô mã chỉ mời cột của sheet đó',
    [columnsSaved, lastSave(hop), activityOptions], [{ core_columns: { customer: [{ col: '@CUS_MAT', type: 'DATE' }], activity: [] } }, { core_data: { sort: [{ sheet: 'activity', col: '', level: 'asc' }, { sheet: 'customer', col: '@CUS_MA_KH', level: 'asc' }] } }, ['@ACT_MOI']]);
  checkThrows(so, 'thêm dòng vào trường không sửa theo dòng thì ném', () => hop.settingsScreenRowAdd('settings.core_ops.USER_NAME'), 'không sửa theo dòng');
  hop.settingsScreenBack();
}

async function checkDefaults(so, hop) {
  const P = 'settings.defaults_sidebar.items';
  await hop.settingsScreenOpen('defaults_sidebar'); seeActions(hop);
  check(so, 'ngầm định: mỗi trường đã đặt của thẻ đang chọn có ô Loại và ô Giá trị, dòng đầu là mã cột', [fieldNames(hop), text(hop).indexOf('@CUS_XAC_THUC') >= 0], [[P + '.customer.verifyStatus.kind', P + '.customer.verifyStatus.value'], true]);
  hop.settingsScreenTab(P, 'activity'); check(so, 'thẻ chưa đặt gì: không có ô, có câu báo', [fieldNames(hop), text(hop).indexOf('Chưa đặt ngầm định nào cho Activity') >= 0], [[], true]);
  hop.settingsScreenDefaultAdd(P + '.activity.fbmSyncPermission');
  goO(hop, P + '.activity.fbmSyncPermission.value', 'Cho phép'); choose(hop, P + '.activity.fbmSyncPermission.kind', 'recent'); hop.settingsScreenDefaultAdd(P + '.activity.dueAt');
  check(so, 'trường có giờ phút có ô chọn mốc today, now và ô ngày cố định; recent đổi nhãn thành giá trị dự phòng',
    [fieldNames(hop).filter((f) => f.indexOf('dueAt') >= 0).length, text(hop).indexOf('Giá trị dự phòng') >= 0], [3, true]);
  hop.settingsScreenItemRemove(P + '.activity.dueAt'); hop.settingsScreenItemRemove(P + '.customer.verifyStatus');
  check(so, 'thêm trường được mời, gõ loại và giá trị, bỏ trường ở thẻ khác: giá trị đang hiện đúng cả hai thẻ',
    hop.settingsScreenValue(hop.screenStateTop(), P), { customer: {}, activity: { fbmSyncPermission: { kind: 'recent', value: 'Cho phép' } } });
  checkThrows(so, 'thêm trường không được mời (máy điền) thì ném', () => hop.settingsScreenDefaultAdd(P + '.customer.id'), 'không phải trường được đặt ngầm định');
  hop.settingsScreenTab(P, 'customer'); hop.reply('sidebarSettingsSave', { ok: false, problems: [{ section: 'defaults_sidebar', field: 'items', label: 'Giá trị điền sẵn', reason: 'có ô sai.', cells: [{ entity: 'activity', field: 'fbmSyncPermission', reason: 'Không có trong Category.' }] }] });
  await hop.settingsScreenSave(true);
  check(so, 'lưu gửi nguyên bảng ngầm định', lastSave(hop), { defaults_sidebar: { items: { customer: {}, activity: { fbmSyncPermission: { kind: 'recent', value: 'Cho phép' } } } } });
  check(so, 'ô sai nằm ở thẻ đang ẩn: màn chuyển sang thẻ đó và báo lỗi ở mục', [hop.screenStateTop().ui.tabs[P], text(hop).indexOf('Không có trong Category') >= 0], ['activity', true]);
  hop.settingsScreenUnsavedProvider().discard();
  hop.settingsScreenBack(); hop.settingsScreenBack(); hop.settingsScreenBack();
}

async function checkDefaultTab(so) {
  const hop = build({ sidebarSettingsRead: { ok: true, values: Object.assign({}, STORED, { defaults_sidebar: { items: { activity: { priority: { kind: 'recent', value: '' } } } } }), summaries: {}, corrupt: {} } });
  await hop.settingsScreenOpen('defaults_sidebar');
  check(so, 'chưa chọn thẻ: mở vào thực thể đầu tiên đã có giá trị, không vào thẻ trống', fieldNames(hop)[0], 'settings.defaults_sidebar.items.activity.priority.kind');
}

async function checkBroken(so) {
  const broken = build({
    sidebarSettingsRead: { ok: true, values: { core_data: STORED.core_data, defaults_sidebar: STORED.defaults_sidebar }, summaries: {}, corrupt: { core_ops: 'Khóa hỏng.' } },
    sidebarSettingsReset: { ok: true, section: 'core_ops', values: { USER_NAME: '', LOG_TRACE: 'off', CELL_BUDGET: '' }, summary: 'Ghi log chi tiết: Tắt' }
  });
  await broken.settingsScreenOpen();
  check(so, 'phần hỏng khóa: dòng của trang mang dấu Hỏng', text(broken).indexOf('Hỏng') >= 0, true);
  broken.settingsScreenGo('system');
  seeActions(broken);
  check(so, 'trang của phần hỏng: lời báo và nút đặt về mặc định, không có ô', [text(broken).indexOf('Khóa hỏng.') >= 0, fieldNames(broken), text(broken).indexOf('Đặt về mặc định') >= 0], [true, [], true]);
  await broken.settingsScreenReset('core_ops');
  check(so, 'đặt lại xong: có ô, hết lời báo, tóm tắt mới', [text(broken).indexOf('Khóa hỏng.') >= 0, fieldNames(broken).indexOf('settings.core_ops.LOG_TRACE') >= 0, broken.screenStateTop().ui.summaries.core_ops], [false, true, 'Ghi log chi tiết: Tắt']);
  const failed = build({});
  failed.callServer = () => Promise.reject(new Error('mất mạng'));
  failed.errorReport = () => null;
  await failed.settingsScreenOpen();
  check(so, 'đọc hỏng: hiện lỗi và nút nạp lại, không vẽ dòng hay ô nào', [text(failed).indexOf('mất mạng') >= 0, text(failed).indexOf('Nạp lại') >= 0, fieldNames(failed), navRows(failed)], [true, true, [], []]);
}

async function chay(so) {
  section('Màn Cài đặt phía Sidebar');
  let hop;
  try { hop = build({ sidebarSettingsRead: { ok: true, values: STORED, summaries: SUMMARIES, corrupt: {} } }); } catch (err) { return ghiLoiNap(so, 'dựng khung màn Cài đặt', err); }
  await checkTree(so, hop);
  await checkEditAndSave(so, hop);
  await checkRows(so, hop);
  await checkDefaults(so, hop);
  await checkDefaultTab(so);
  await checkBroken(so);
  // Hành động do màn sinh lúc vẽ không nằm trong schema nên phép kiểm tên lúc khởi động không thấy: kiểm ở đây với đúng thứ tự nạp của Sidebar. Mục menu và dòng trỏ của module khác không có trên DOM nên kể thêm.
  const withActions = napTheoSidebar(['client/ui/actions.html', 'client/sync/fbmSyncActions.html', 'client/screen/settingsScreenActions.html']);
  const names = [...SEEN_ACTIONS, 'settingsDefaultAdd', 'openSyncSettings', 'settingsItemUp', 'settingsItemDown'];
  check(so, 'mọi nút của màn Cài đặt có hành động trong bảng ACTIONS', names.filter((name) => typeof withActions.ACTIONS[name] !== 'function'), []);
  check(so, 'đã gom đủ các loại nút để phép kiểm trên có nghĩa', ['settingsPage', 'settingsBack', 'saveForm', 'settingsRowAdd', 'settingsItemRemove', 'settingsTab', 'settingsReset'].filter((name) => !SEEN_ACTIONS.has(name)), []);
  return so;
}

module.exports = { chay };
