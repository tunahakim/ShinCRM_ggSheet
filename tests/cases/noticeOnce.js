/**
 * Kiểm tin báo một lần (`show: 'once'` ở `client/ui/notices.html`): kết quả của một thao tác chỉ hiện ở hộp thông báo có nút Đóng, không lặp ở dải chữ. Hỏng âm thầm ở đây là người dùng thấy cùng một lỗi hai lần, hoặc đóng hộp rồi lỗi vẫn nằm ở dải.
 */
const { section, check, ghiLoiNap } = require('../lib/assert');
const { taoCanh } = require('../lib/sidebar/canh-loi');

async function chay(so) {
  section('Thông báo — tin báo một lần: một hộp có nút Đóng, không lặp ở dải chữ');
  let a;
  try { a = taoCanh({ ok: true }); } catch (err) { return ghiLoiNap(so, 'nạp tin báo một lần', err); }
  const hop = a.hop, mo = [];
  let dong = null;
  hop.dialogOpen = (build) => { mo.push(build.name); hop.DIALOG.open = true; hop.DIALOG.build = build; return new Promise((resolve) => { dong = resolve; }); };
  hop.dialogResolve = (choice) => { hop.DIALOG.open = false; hop.DIALOG.build = null; dong(choice); };
  hop.dialogRepaint = () => {};
  hop.noticeSet('actionError', { line: 'Lỗi: Chọn khách hàng trước đã', level: 'error', blocks: [{ variant: 'error', title: 'Lỗi', lines: [] }] });
  hop.noticeSet('recordDeferred', { line: 'Nạp lại bị hoãn', level: 'warning', blocks: [{ variant: 'warning', title: 'Hoãn', lines: [] }] });
  check(so, 'tin lỗi thao tác mở hộp đúng một lần; hộp đang mở thì dải chữ chỉ còn tin `line`, không lặp tin lỗi', [
    mo.length, hop.noticeStripList().map((n) => n.line), hop.noticeRule('actionError').show
  ], [1, ['Nạp lại bị hoãn'], 'once']);

  hop.noticeSet('actionError', { line: 'Lỗi: Chọn khách hàng trước đã', level: 'error', blocks: [{ variant: 'error', title: 'Lỗi', lines: [] }] });
  check(so, 'cùng nội dung đặt lại thì không mở hộp thêm lần nữa', mo.length, 1);

  hop.dialogResolve('closed');
  await Promise.resolve();
  check(so, 'hộp bị hộp hỏi đè (kết quả closed): tin còn nguyên và hiện lại ở dải chữ để không mất', [!!hop.NOTICES.actionError, hop.noticeStripList().length], [true, 2]);

  hop.noticeDialogOpen();
  hop.dialogResolve('cancel');
  await Promise.resolve();
  check(so, 'người dùng đóng hộp (✕, Esc, bấm nền): tin báo một lần mất, tin trạng thái ở lại', [!!hop.NOTICES.actionError, !!hop.NOTICES.recordDeferred], [false, true]);

  // Tin của GAS khai hộp + chỉ ✕ mới hết (lệnh menu Sheet lỗi): đóng hộp bằng ✕ hay Esc thì gỡ qua GAS như bấm Đóng, không còn nằm ở dải chữ.
  const goiServer = [];
  hop.callServer = (name, args) => { goiServer.push([name, args[0]]); return Promise.resolve({ notices: [] }); };
  hop.noticeServerApply([{ key: 'entry_failure_user:shinRenderCurrentView', level: 'error', clear: 'dismiss', show: 'dialog', title: 'Sheet quản trị lỗi', lines: ['Việc gây ra: shinRenderCurrentView'] }]);
  hop.dialogResolve('cancel');
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  check(so, 'đóng hộp lỗi do người bấm ở menu Sheet: GAS được báo gỡ đúng khóa và dải chữ không còn tin đó', [goiServer, hop.noticeStripList().filter((n) => n.serverKey).length], [[['shinNoticeDismiss', 'entry_failure_user:shinRenderCurrentView']], 0]);

  hop.noticeZoneSet('settings.relay', 'error', 'Lưu thẻ hỏng', []);
  hop.noticeZoneSet('settings.machine', 'pending', 'Đang lưu', []);
  check(so, 'tin vùng: lỗi là tin một lần, "đang làm" vẫn ở dải chữ', [hop.noticeRule('zone:settings.relay').show, hop.noticeRule('zone:settings.machine').show], ['once', 'line']);
}

module.exports = { chay };
