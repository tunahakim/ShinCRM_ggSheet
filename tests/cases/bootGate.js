/**
 * Cửa một lượt nạp (`client/ram/bootGate.html`) và việc nhả khóa khung ngay khi danh sách khách đã dùng được (`bootstrap.html`).
 *
 * Hỏng âm thầm cần chặn: hai lượt nạp chồng nhau thì lượt sau dọn `Store` khi lượt trước còn xếp gói giao dịch vào, trộn dữ liệu hai lần đọc; khung khóa suốt lượt nạp giao dịch thì người dùng ngồi chờ phần họ không cần.
 */

const { dungClient } = require('../lib/dung-client');
const { section, check, ghiLoiNap } = require('../lib/assert');

/** Một hộp cát đủ để chạy `sidebarBoot` thật: máy chủ giả do ca kiểm cầm, mọi việc bung dữ liệu và vẽ là hàm giả ghi lại thứ tự gọi. */
function dungBoot() {
  const hop = dungClient({ tep: ['client/ui/actionError.html', 'client/ram/bootstrap.html', 'client/ram/bootGate.html'], stubs: { Promise } });
  const nhatKy = [];
  const ghi = (ten) => (...args) => { nhatKy.push(ten + (args.length ? ':' + args.join(',') : '')); };
  hop._nhatKy = nhatKy;
  hop._cho = {};
  Object.assign(hop, {
    NOTICES: {}, console: { error() {}, info() {}, warn() {} },
    callTimingReset() {}, callTimingFirstPaint() {}, callTimingReport: () => ({}), dispatchInstall() {}, formCollectInstall() {}, selectionPollInstall() {},
    sheetLinkInstall() {}, changeSignalInstall() {}, selectionPollSetReady() {}, noticeServerApply() {}, noticeSet() {}, errorReportClear() {},
    ingestCore: () => [], ingestActivityChunk: () => 0, ingestActivityDone() {}, bootTellProblems() {}, collapseScan() {},
    menuInstall() {}, collapseInstall() {}, searchInstall() {}, comboInstall() {}, inputsInstall() {},
    errorReport: () => Promise.resolve('logged'),
    sidebarRenderAfterBoot: ghi('ve'),
    sidebarBusyKey: (khoa) => khoa,
    sidebarBusyKeyHold: (khoa) => { nhatKy.push('khoa:' + khoa); },
    sidebarBusyBegin: (chu, tuyChon) => { const ten = tuyChon.block ? 'chan' : 'nen'; nhatKy.push('bat-' + ten); const nha = () => nhatKy.push('nha-' + ten); nha.say = () => {}; return nha; }
  });
  // Máy chủ giả: `loadCore` và `loadActivityChunk` chỉ trả khi ca kiểm bấm `hop._cho.core()` / `hop._cho.chunk()`.
  hop.callServer = (ten) => new Promise((xong, loi) => {
    nhatKy.push('goi:' + ten);
    if (hop._hong) { loi(hop._hong); return; }
    if (ten === 'loadCore') { hop._cho.core = () => xong({ ok: true, notices: [], blocked: false, activity: { total: 0 }, warnings: [] }); }
    else { hop._cho.chunk = () => xong({ fields: [], rows: [], nextCursor: null }); }
  });
  return hop;
}

const tick = () => new Promise((xong) => setImmediate(xong));

async function chay(so) {
  section('Cửa một lượt nạp — không chồng lượt, gộp yêu cầu chờ, nhả khóa khi danh sách khách xong');
  let hop;
  try { hop = dungBoot(); } catch (err) { return ghiLoiNap(so, 'nạp bootstrap và bootGate', err); }

  const a = hop.sidebarBoot();
  await tick();
  const b = hop.sidebarBoot({ preserveView: true });
  const c = hop.sidebarBoot({ preserveView: true });
  const d = hop.sidebarBoot();
  check(so, 'ba yêu cầu đến lúc đang có lượt chạy gộp vào đúng một lượt kế: cùng một lời hứa', [b === c, c === d, a === b], [true, true, false]);
  await tick();
  check(so, 'lượt kế chưa gọi máy chủ khi lượt đầu còn chạy', hop._nhatKy.filter((x) => x === 'goi:loadCore').length, 1);

  hop._cho.core();
  await tick();
  check(so, 'danh sách khách xong: khung nhả khóa trước khi giao dịch nạp xong, nút Thêm giao dịch bị khóa suốt lúc đó',
    [hop._nhatKy.indexOf('nha-chan') > 0, hop._nhatKy.indexOf('khoa:openActivityForm') > 0, hop._nhatKy.indexOf('nha-nen') < 0],
    [true, true, true]);
  check(so, 'màn xem vẽ trước khi nhả khóa', hop._nhatKy.indexOf('ve:false') < hop._nhatKy.indexOf('nha-chan'), true);

  hop._cho.chunk();
  await a;
  await tick();
  check(so, 'lượt đầu xong hẳn (kể cả giao dịch) rồi lượt kế mới gọi máy chủ', hop._nhatKy.filter((x) => x === 'goi:loadCore').length, 2);

  hop._cho.core();
  await tick();
  hop._cho.chunk();
  const [kb, kc, kd] = await Promise.all([b, c, d]);
  check(so, 'mọi bên chờ nhận cùng một kết quả; tổng cộng ba yêu cầu chỉ chạy hai lượt nạp', [kb === kc, kc === kd, kb.ok, hop._nhatKy.filter((x) => x === 'goi:loadCore').length], [true, true, true, 2]);
  check(so, 'có một yêu cầu không xin giữ màn nên lượt kế vẽ lại màn xem từ đầu, không giữ màn đang đứng', hop._nhatKy.filter((x) => x === 've:false').length >= 2, true);

  const e = hop.sidebarBoot();
  await tick();
  check(so, 'sau khi mọi lượt xong cửa mở lại: yêu cầu mới chạy ngay', hop._nhatKy.filter((x) => x === 'goi:loadCore').length, 3);
  hop._cho.core();
  await tick();
  hop._cho.chunk();
  await e;

  // Nhánh lỗi: lỗi máy chủ không được kẹt cửa hay khóa khung, và lượt đang xếp hàng vẫn chạy sau lượt lỗi.
  hop._hong = new Error('mạng đứt');
  hop._nhatKy.length = 0;
  const f = hop.sidebarBoot();
  await tick();
  const g = hop.sidebarBoot();
  const kf = await f;
  check(so, 'lượt lỗi trả lỗi cho bên gọi và nhả khóa khung', [kf.ok, kf.error, hop._nhatKy.indexOf('nha-chan') > 0], [false, 'mạng đứt', true]);
  const kg = await g;
  check(so, 'lượt đang xếp hàng vẫn chạy sau lượt lỗi (cửa đã mở lại) và cũng báo lỗi riêng của nó',
    [kg.ok, hop._nhatKy.filter((x) => x === 'goi:loadCore').length, hop._nhatKy.filter((x) => x === 'nha-chan').length], [false, 2, 2]);
  hop._hong = null;
  const h = hop.sidebarBoot();
  await tick();
  check(so, 'sau lỗi, yêu cầu mới chạy ngay chứ không bị kẹt', hop._nhatKy.filter((x) => x === 'goi:loadCore').length, 3);
  hop._cho.core();
  await tick();
  hop._cho.chunk();
  await h;
}

module.exports = { chay };
