/**
 * Ca kiểm cho màn Cài đặt phía Sidebar (`client/screen/settingsScreen.html`, `settingsScreenFlow.html`): vẽ từ bảng khai GAS, chữ gõ vào kho, lưu cả gói, lỗi theo ô, phần hỏng khóa, cổng chưa lưu.
 *
 * Chỗ hỏng âm thầm được kiểm kỹ: hai kênh nhập cùng khai một trường nhưng ô không được trùng id hay trùng đường nháp; gõ rồi gõ lại đúng như cũ không được tính là thay đổi; lưu phải gửi cả phần chứ không chỉ ô đổi (cổng lưu thay cả phần); màn không được hiện ô cho trường mà bộ kiểm chặn.
 */

const { dungKhungForm, goO } = require('../lib/khung-form');
const { dungHop } = require('../lib/dung-hop');
const { section, check, ghiLoiNap } = require('../lib/assert');

const STORED = {
  core_ops: { LOG_TRACE: 'core', CELL_BUDGET: '600000', USER_NAME: '' },
  core_data: { columnTypes: '', sort: '' },
  defaults_sidebar: { values: { customer: { verifyStatus: 'Đã xác thực' } } }
};

/** Khung form cộng bảng khai thật của GAS, cửa GAS giả ghi lại lời gọi, và chỗ bận giả (dải bận có test riêng). */
function build(replies) {
  const hop = dungKhungForm();
  hop.SIDEBAR_SERVER_DATA = { settings: dungHop().hop.settingsScreenSpec() };
  hop.calls = [];
  hop.callServer = (name, args) => { hop.calls.push([name, args]); return Promise.resolve(JSON.parse(JSON.stringify(replies[name]))); };
  hop.SAVE_FLOW_KEY = 'saveFlow';
  hop.sidebarBusyKeyHeld = () => false;
  hop.sidebarBusyKeyHold = () => null;
  hop.sidebarBusyRun = (message, work) => work();
  return hop;
}

const body = (hop) => hop.document.getElementById('sidebar-body');
const fieldNames = (hop) => body(hop).querySelectorAll('[data-field]').map((o) => o.getAttribute('data-field'));

async function chay(so) {
  section('Màn Cài đặt phía Sidebar');
  let hop;
  try { hop = build({ sidebarSettingsRead: { ok: true, values: STORED, corrupt: {} } }); } catch (err) { return ghiLoiNap(so, 'dựng khung màn Cài đặt', err); }

  const opened = hop.settingsScreenOpen();
  check(so, 'vừa mở: khung settings ở đỉnh và màn hiện chữ đang nạp, chưa có ô', [hop.ScreenState.screen, body(hop).textContent.indexOf('Đang nạp cài đặt') >= 0, fieldNames(hop)], ['settings', true, []]);
  await opened;
  const names = fieldNames(hop);
  check(so, 'đọc xong: có ô của từng phần, theo bảng khai', [names.indexOf('settings.core_ops.LOG_TRACE') >= 0, names.indexOf('settings.core_ops.CELL_BUDGET') >= 0, names.indexOf('settings.core_data.columnTypes') >= 0], [true, true, true]);
  check(so, 'ngầm định: ô của trường được mời, không có ô của trường máy điền hay ngày', [
    names.indexOf('settings.defaults_sidebar.values.customer.verifyStatus') >= 0, names.indexOf('settings.defaults_sidebar.values.activity.fbmSyncPermission') >= 0,
    names.indexOf('settings.defaults_sidebar.values.customer.id') >= 0, names.indexOf('settings.defaults_sidebar.values.customer.bidClosingDate') >= 0], [true, true, false, false]);
  check(so, 'mỗi ô một đường nháp và một id, không trùng', [new Set(names).size === names.length, new Set(body(hop).querySelectorAll('[data-field]').map((o) => o.id)).size === names.length], [true, true]);
  check(so, 'ô hiện giá trị đang lưu', [hop.document.querySelector('[data-field="settings.core_ops.CELL_BUDGET"]').value, hop.document.querySelector('[data-field="settings.defaults_sidebar.values.customer.verifyStatus"]').value], ['600.000', 'Đã xác thực']);

  // Gõ vào ô: vào kho, tính là thay đổi; gõ lại đúng như cũ thì hết thay đổi.
  const provider = hop.settingsScreenUnsavedProvider();
  check(so, 'chưa gõ gì: không có thay đổi chưa lưu', provider.read().dirty, false);
  goO(hop, 'settings.core_ops.CELL_BUDGET', '700000');
  check(so, 'gõ vào ô: vào kho theo đường nháp và tính là thay đổi', [hop.screenStateTop().draft['settings.core_ops.CELL_BUDGET'], provider.read().dirty, provider.read().fieldIds], ['700000', true, ['shin-f-settings-core_ops-CELL_BUDGET']]);
  check(so, 'đang có thay đổi: Lưu chạy được, Hủy bị giữ lại', [provider.canRun({ action: 'saveForm' }, provider.read()), provider.canRun({ action: 'cancelForm' }, provider.read())], [true, false]);
  goO(hop, 'settings.core_ops.CELL_BUDGET', '600000');
  check(so, 'gõ lại đúng giá trị cũ: hết thay đổi', [provider.read().dirty, provider.canRun({ action: 'cancelForm' }, provider.read())], [false, true]);

  // Lưu sai: GAS trả lỗi từng ô, màn giữ nguyên và tô đúng ô.
  goO(hop, 'settings.core_ops.CELL_BUDGET', 'abc');
  goO(hop, 'settings.defaults_sidebar.values.customer.verifyStatus', 'Không có');
  hop.callServer = (name, args) => {
    hop.calls.push([name, args]);
    return Promise.resolve({ ok: false, problems: [
      { section: 'core_ops', field: 'CELL_BUDGET', label: 'Ngân sách ô', reason: 'Ngân sách ô: phải là số nguyên.' },
      { section: 'defaults_sidebar', field: 'values', label: 'Giá trị điền sẵn', reason: 'Giá trị điền sẵn: có ô sai.', cells: [{ entity: 'customer', field: 'verifyStatus', reason: 'Không có trong Category.' }] }] });
  };
  await hop.settingsScreenSave();
  const sent = hop.calls.filter((c) => c[0] === 'sidebarSettingsSave')[0][1][0];
  check(so, 'lưu gửi cả phần đang sửa (không chỉ ô đổi) và không gửi phần không đổi', [Object.keys(sent), sent.core_ops, sent.defaults_sidebar.values.customer.verifyStatus], [['core_ops', 'defaults_sidebar'], { LOG_TRACE: 'core', CELL_BUDGET: 'abc', USER_NAME: '' }, 'Không có']);
  check(so, 'lưu sai: màn giữ nguyên khung và nháp, lỗi nằm đúng ô', [hop.ScreenState.screen, Object.keys(hop.screenStateTop().errors).sort(), hop.screenStateTop().draft['settings.core_ops.CELL_BUDGET']],
    ['settings', ['core_ops.CELL_BUDGET', 'defaults_sidebar.values', 'defaults_sidebar.values.customer.verifyStatus'].map((k) => 'settings.' + k).sort(), 'abc']);
  check(so, 'lỗi hiện trên màn', body(hop).textContent.indexOf('phải là số nguyên') >= 0, true);
  goO(hop, 'settings.core_ops.CELL_BUDGET', '650000');
  check(so, 'gõ lại vào ô sai thì dấu lỗi của ô đó mất', hop.screenStateTop().errors['settings.core_ops.CELL_BUDGET'], undefined);

  // Lưu đúng: nhận giá trị GAS trả về làm bản lưu mới và đóng màn.
  hop.callServer = (name, args) => { hop.calls.push([name, args]); return Promise.resolve({ ok: true, values: { core_ops: { LOG_TRACE: 'core', CELL_BUDGET: '650000', USER_NAME: '' }, defaults_sidebar: { values: {} } } }); };
  await hop.settingsScreenSave();
  check(so, 'lưu đúng: đóng màn về màn xem, hết khung', [hop.ScreenState.screen, hop.ScreenState.formStack.length], ['view', 0]);

  // Không đổi gì mà bấm Lưu thì chỉ đóng, không gọi GAS lưu.
  hop.callServer = (name, args) => { hop.calls.push([name, args]); return Promise.resolve({ ok: true, values: STORED, corrupt: {} }); };
  await hop.settingsScreenOpen();
  const before = hop.calls.length;
  await hop.settingsScreenSave();
  check(so, 'không đổi gì: Lưu chỉ đóng màn, không gọi GAS lưu', [hop.ScreenState.screen, hop.calls.slice(before).filter((c) => c[0] === 'sidebarSettingsSave').length], ['view', 0]);

  // Phần hỏng khóa: chỉ lời báo và nút đặt về mặc định; đặt lại xong thì phần đó có ô.
  const broken = build({
    sidebarSettingsRead: { ok: true, values: { core_data: STORED.core_data, defaults_sidebar: STORED.defaults_sidebar }, corrupt: { core_ops: 'Khóa hỏng.' } },
    sidebarSettingsReset: { ok: true, section: 'core_ops', values: { LOG_TRACE: 'off', CELL_BUDGET: '', USER_NAME: '' } }
  });
  await broken.settingsScreenOpen();
  check(so, 'phần hỏng khóa: có lời báo và nút đặt về mặc định, không có ô của phần đó',
    [body(broken).textContent.indexOf('Khóa hỏng.') >= 0, fieldNames(broken).filter((f) => f.indexOf('settings.core_ops.') === 0), body(broken).textContent.indexOf('Đặt về mặc định') >= 0], [true, [], true]);
  await broken.settingsScreenReset('core_ops');
  check(so, 'đặt lại xong: phần đó có ô và hết lời báo', [body(broken).textContent.indexOf('Khóa hỏng.') >= 0, fieldNames(broken).indexOf('settings.core_ops.LOG_TRACE') >= 0], [false, true]);

  // Đọc hỏng: lời báo kèm nút nạp lại.
  const failed = build({});
  failed.callServer = () => Promise.reject(new Error('mất mạng'));
  failed.errorReport = () => null;
  await failed.settingsScreenOpen();
  check(so, 'đọc hỏng: hiện lỗi và nút nạp lại, không vẽ ô nào', [body(failed).textContent.indexOf('mất mạng') >= 0, body(failed).textContent.indexOf('Nạp lại') >= 0, fieldNames(failed)], [true, true, []]);
  return so;
}

module.exports = { chay };
