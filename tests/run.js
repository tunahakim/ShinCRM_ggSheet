/**
 * Bộ kiểm thử chạy bằng Node trên máy, không cần mạng và không cần Google.
 *
 * Vì sao nó tồn tại: Apps Script không có khung kiểm thử, mà phần lớn luật ShinCRM là hàm thuần, không đụng SpreadsheetApp. Những hàm đó kiểm được ở đây, và đó là cái phanh cho một phiên code chạy không có người ngồi cạnh.
 *
 * Tệp này chỉ làm một việc: gọi từng nhóm ca rồi in tổng kết. Ca kiểm nằm ở `tests/cases/`, mỗi tệp một chủ đề; các phép so nằm ở `tests/lib/assert.js`. Thêm một chủ đề thì thêm một tệp vào `cases/` rồi thêm một dòng vào danh sách dưới đây — không sửa gì khác.
 * Chạy tóm tắt: node tests/run.js
 * Chạy đầy đủ khi dò lỗi: node tests/run.js --verbose
 * Đạt thì mã thoát 0, không đạt thì khác 0 — nên một phiên tự động biết mình vừa làm hỏng cái gì mà không cần hỏi ai.
 *
 * Hai bộ kiểm cần mạng nằm riêng, cố ý không gọi từ đây: `node tests/check-sheet.js` đối chiếu hàng 1 của sheet thật, `node tests/gas.js <tên hàm>` chạy một hàm thật trên Google. Trộn vào đây thì mất mạng là bộ kiểm đỏ, và một bộ kiểm đỏ vì lý do không liên quan tới code là bộ kiểm người ta sẽ thôi đọc.
 */

// Mốc bắt đầu đặt trước mọi require để thời gian in ra gồm cả lúc nạp tệp test.
const startedAt = Date.now();
const path = require('path');
const { taoSo, section } = require('./lib/assert');
const VERBOSE = process.argv.includes('--verbose');
// Nhóm chạy lâu hơn ngưỡng này thì được kể tên trong tổng kết, tối đa SLOW_GROUP_MAX nhóm.
const SLOW_GROUP_SECONDS = 5;
const SLOW_GROUP_MAX = 10;

const NHOM_CA = [
  require('./cases/textNormalize'),
  require('./cases/schemaCheck'),
  require('./cases/namespace'),
  require('./cases/devProbes'),
  require('./cases/sourceEncoding'),
  require('./cases/settings'),
  require('./cases/settingsScreen'),
  require('./cases/logMask'),
  require('./cases/logGate'),
  require('./cases/clientError'),
  require('./cases/bootGate'),
  require('./cases/entryPoint'),
  require('./cases/triggerSetup'),
  require('./cases/noticeGate'),
  require('./cases/dateText'),
  require('./cases/sheetGrid'),
  require('./cases/book'),
  require('./cases/cellBudget'),
  require('./cases/setupSheets'),
  require('./cases/columnFormat'),
  require('./cases/creatorField'),
  require('./cases/entityRead'),
  require('./cases/categoryRead'),
  require('./cases/idGate'),
  require('./cases/dirtyState'),
  require('./cases/documentStore'),
  require('./cases/sheetReadCopy'),
  require('./cases/sheetTiers'),
  require('./cases/reloadDecision'),
  require('./cases/recordGate'),
  require('./cases/reloadGates'),
  require('./cases/writeGateAudit'),
  require('./cases/testRules'),
  require('./cases/lib'),
  require('./cases/wrapChecks'),
  require('./cases/fileSize'),
  require('./cases/uiChanQuet'),
  require('./cases/uiChanCung'),
  require('./cases/uiChanTran'),
  require('./cases/userPrefs'),
  require('./cases/schemaAccess'),
  require('./cases/fieldLogic'),
  require('./cases/loadService'),
  require('./cases/selectionService'),
  require('./cases/ramStore'),
  require('./cases/screenState'),
  require('./cases/prefs'),
  require('./cases/callTiming'),
  require('./cases/bootstrap'),
  require('./cases/uiBuilder'),
  require('./cases/blockKeys'),
  require('./cases/uiCatalog'),
  require('./cases/uiComponents'),
  require('./cases/cssClass'),
  require('./cases/sharedShell'),
  require('./cases/layoutSpacing'),
  require('./cases/screenSchemaAudit'),
  require('./cases/uiSchema'),
  require('./cases/domGia'),
  require('./cases/renderEngine'),
  require('./cases/renderMorph'),
  require('./cases/choice'),
  require('./cases/combo'),
  require('./cases/slots'),
  require('./cases/viewScreen'),
  require('./cases/formScreen'),
  require('./cases/formKho'),
  require('./cases/formSyncRefresh'),
  require('./cases/settingsScreenClient'),
  require('./cases/sharedScreenHelpers'),
  require('./cases/actions'),
  require('./cases/extensionBridge'),
  require('./cases/link'),
  require('./cases/viewLanguage'),
  require('./cases/view'),
  require('./cases/triggers'),
  require('./cases/columnLabels'),
  require('./cases/menu'),
  require('./cases/refresh'),
  require('./cases/domUi'),
  require('./cases/actionError'),
  require('./cases/dispatchKey'),
  require('./cases/unsavedExempt'),
  require('./cases/statusStrip'),
  require('./cases/pendingDelete'),
  require('./cases/liveModelReader'),
  require('./cases/bindWatcher'),
  require('./cases/fbmSync'),
  require('./cases/fbmSync/FunctionTrace'),
  require('./cases/fbmSync/SliceFailure'),
  require('./cases/fbmSync/LateReply'),
  require('./cases/unsavedChanges'),
  require('./cases/noticeOnce'),
  require('./cases/fbmSync/AutoLoginChuKy'),
  require('./cases/fbmSync/AutoLoginGiuPhien'),
  require('./cases/fbmSync/AutoLoginProbe'),
  require('./cases/fbmSync/AutoLoginFailClosed'),
  require('./cases/fbmSync/AutoLoginThatBai'),
  require('./cases/fbmSync/AutoLoginThu'),
  require('./cases/fbmSync/AutoLoginKhoaCho'),
  require('./cases/fbmSync/AutoLoginSauXoa'),
  require('./cases/fbmSync/LoginReply'),
  require('./cases/fbmSync/ForceLoginResume'),
  require('./cases/fbmSync/Sidebar'),
  require('./cases/fbmSync/SidebarRun'),
  require('./cases/fbmSync/SidebarRunActions'),
  require('./cases/fbmSync/SidebarBackground'),
  require('./cases/fbmSync/SidebarAccount'),
  require('./cases/fbmSync/SidebarConflict'),
  require('./cases/fbmSync/SidebarReport'),
  require('./cases/fbmSync/ZoneNotices'),
  require('./cases/fbmSync/Components'),
  require('./cases/fbmSync/ComponentSpacing'),
  require('./cases/fbmSync/MatranKeoCursor'),
  require('./cases/fbmSync/MatranDayKhoiPhuc'),
  require('./cases/fbmSync/MatranDayDanhSach'),
  require('./cases/fbmSync/MatranXungDotKeo'),
  require('./cases/fbmSync/MatranXungDotChot'),
  require('./cases/fbmSync/MatranXungDotDoc'),
  require('./cases/fbmSync/MatranKhoThuocTinh'),
  require('./cases/fbmSync/MatranXungDotActivity')];

console.log('ShinCRM — bộ kiểm thử offline');
console.log('='.repeat(60));

async function main() {
  const so = taoSo();
  // Tên nhóm lấy từ require.cache để không phải sửa danh sách NHOM_CA.
  const groupName = (group) => {
    const found = Object.values(require.cache).find((mod) => mod.exports === group);
    return found ? path.relative(path.join(__dirname, 'cases'), found.filename).replace(/\\/g, '/').replace(/\.js$/, '') : '(không rõ tên)';
  };
  const groupTimes = [];
  // Mặc định im mọi dòng in của các nhóm để phiên AI đọc kết quả tốn ít token; phép kiểm không đạt vẫn được liệt kê đủ chi tiết ở phần tổng kết. Cần xem từng nhóm thì chạy với --verbose.
  const consoleOriginal = { log: console.log, info: console.info, warn: console.warn, error: console.error };
  if (!VERBOSE) { console.log = console.info = console.warn = console.error = () => {}; }
  try {
    for (const nhom of NHOM_CA) {
      const groupStartedAt = Date.now();
      await nhom.chay(so);
      groupTimes.push({ name: groupName(nhom), ms: Date.now() - groupStartedAt });
    }
  } finally {
    Object.assign(console, consoleOriginal);
  }

  section('Tổng kết');
  console.log('  Đạt: ' + so.passed + '   Không đạt: ' + so.failed);
  console.log('  Thời gian chạy: ' + ((Date.now() - startedAt) / 1000).toFixed(1) + ' giây');
  const groupTotalMs = groupTimes.reduce((sum, item) => sum + item.ms, 0);
  console.log('  Trong đó nạp tệp test: ' + ((Date.now() - startedAt - groupTotalMs) / 1000).toFixed(1) + ' giây');
  const slowGroups = groupTimes.filter((item) => item.ms >= SLOW_GROUP_SECONDS * 1000).sort((a, b) => b.ms - a.ms).slice(0, SLOW_GROUP_MAX);
  if (slowGroups.length) {
    console.log('  Nhóm chạy từ ' + SLOW_GROUP_SECONDS + ' giây trở lên:');
    slowGroups.forEach((item) => console.log('    ' + (item.ms / 1000).toFixed(1).padStart(6) + ' giây  ' + item.name));
  }

  // Không có phép kiểm nào chạy cũng là hỏng. Nếu không chặn ở đây, một lỗi nạp tệp sẽ cho ra "đạt" trong khi thực tế chẳng kiểm gì — một cái phanh giả nguy hơn không có phanh.
  if (so.passed === 0 && so.failed === 0) {
    console.log('');
    console.log('❌ KHÔNG một phép kiểm nào chạy. Hoặc chưa dựng hàm nào, hoặc đường nạp tệp đã hỏng.');
    process.exit(2);
  }

  if (so.failed > 0) {
    console.log('');
    console.log('Các phép kiểm không đạt:');
    so.failures.forEach((name, index) => {
      console.log('  - ' + name);
      (so.failureDetails && so.failureDetails[index] || []).forEach((detail) => console.log('     ' + detail));
    });
    process.exit(1);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Bộ kiểm thử bị dừng: ' + (err && err.stack ? err.stack : err));
  process.exit(1);
});
