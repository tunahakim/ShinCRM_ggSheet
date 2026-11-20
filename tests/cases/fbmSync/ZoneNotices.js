/**
 * Thông báo vùng của màn FBM: mỗi lỗi báo qua một đường, kết quả đang chờ không kẹt khi lượt bị bỏ qua, rời màn thì gỡ hết, lệnh đang gửi không gửi lần hai.
 */
const { taoSidebarDongBo } = require('../../lib/sidebar/bo-dong-bo');
const { section, check, ghiLoiNap } = require('../../lib/assert');

const vung = (hop) => Object.keys(hop.NOTICES).filter((key) => key.indexOf('zone:') === 0).sort();

async function chay(so) {
  section('FBM sync — thông báo vùng: một đường báo lỗi, không kẹt, gỡ khi rời màn');
  let hop;
  try { ({ hop } = taoSidebarDongBo()); } catch (err) { return ghiLoiNap(so, 'nạp bộ đồng bộ', err); }
  const loi = [];
  hop.fbmSyncReportError = (error) => { loi.push(String(error && error.message || error)); };
  hop.fbmSyncPaint = () => undefined;

  hop.fbmSyncSettingsSend = () => Promise.reject(new Error('GAS không trả lời'));
  const luu = await hop.fbmSyncSaveExtensionSettings();
  check(so, 'lưu cài đặt thất bại: một đường báo duy nhất qua cửa lỗi, không dựng thêm thông báo vùng trùng', [luu.ok, loi, vung(hop)], [false, ['GAS không trả lời'], []]);

  hop.FBM_SYNC_CLIENT.loginStatus = { configured: true, credentialRef: 'ref-1' };
  hop.fbmSyncDrive = () => Promise.resolve({ ok: false, code: 'SYNC_BACKGROUND_SKIPPED' });
  await hop.fbmSyncTestLogin();
  check(so, 'đăng nhập thử bị bỏ qua (nền chạy tiếp): thông báo đang chờ được gỡ, không kẹt "đang đăng nhập thử"', vung(hop), []);

  hop.noticeZoneSet('settings.relay', 'error', 'lỗi cũ'); hop.noticeZoneSet('settings.machine', 'success', 'xong'); hop.noticeZoneSet('account.login', 'pending', 'đang chờ');
  hop.syncScreenClose();
  check(so, 'rời màn FBM: gỡ mọi thông báo vùng, kể cả khối máy nền không thuộc thẻ nào', vung(hop), []);

  let lanGui = 0, xong;
  const gui = () => { lanGui += 1; return new Promise((resolve) => { xong = resolve; }); };
  const dau = hop.fbmSyncCommandHold('run', gui), sau = hop.fbmSyncCommandHold('run', gui);
  await Promise.resolve(); await Promise.resolve();
  check(so, "lệnh đang gửi: lệnh thứ hai không gửi lần hai mà chờ lệnh đang bay", [lanGui, typeof sau.then], [1, 'function']);
  await Promise.resolve(); await Promise.resolve(); xong(); await dau;
  check(so, 'xong lệnh thì khóa nhả, lệnh sau gửi được', hop.sidebarBusyKeyHeld(hop.FBM_SYNC_COMMAND_KEY), false);
}

module.exports = { chay };
