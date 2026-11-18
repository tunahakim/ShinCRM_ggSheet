/**
 * Bộ nạp code Apps Script vào hộp cát của Node, để bộ kiểm offline gọi được hàm thật chứ không phải chép lại logic sang chỗ khác.
 *
 * Vì sao phải có tệp này: Apps Script không có require, không có module.exports — mọi tệp dùng chung một vùng tên toàn cục.
 * Muốn kiểm hàm thật mà không chép lại code thì phải dựng lại đúng cái vùng tên đó, nên ở đây một hộp cát `vm` được giữ chung
 * cho nhiều tệp, đúng như cách Google chạy chúng.
 *
 * Phía client là tệp `.html` bọc thẻ `<script>`, nên trước khi nạp phải cắt lấy phần ruột. Phép cắt nằm ngay trong tệp này,
 * đọc được và sửa được — khác hẳn với việc đi đoán luật đổi ký tự của Google.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const hopFbm = require('./fbm/hop-gas');
const { taoKhoThuocTinh } = require('./gas/kho-thuoc-tinh');
const { GiaDocument, TOAN_CUC_DOM } = require('./dom-gia');
const GAS_DIR = path.join(__dirname, '..', '..', '1_ShinCRM_GAS');
const NOTICE_STUBS = { noticeRaise: (list) => (notice) => { list.push(['raise', notice.topic, notice]); return true; }, noticeResolve: (list) => (topic, scope) => { list.push(['resolve', topic, scope]); return null; }, noticeList: () => () => [] };

/**
 * Dựng một hộp cát rỗng. Truyền `stubs` để đặt sẵn những thứ chỉ có trên Google — ví dụ một `SpreadsheetApp` giả.
 * Không đặt sẵn gì thì hàm nào đụng tới `SpreadsheetApp` sẽ ném lỗi "is not defined", và đó là điều mong muốn:
 * hàm thuần thì không được đụng vào nó.
 */
function taoHopCat(stubs) {
  // `Utilities` có sẵn vì chỉ là hàm thuần (độ dài byte, mã ngẫu nhiên); mã GAS gọi thẳng, không dò sự có mặt của nó.
  const utilities = { newBlob: (value) => ({ getBytes: () => Buffer.from(String(value), 'utf8') }), getUuid: () => 'test-uuid-' + (++utilities.seq), seq: 0 };
  // `Session` chỉ có múi giờ script, cùng múi với dự án: biên giới ngày `dateToText` hỏi nó để chọn đường nhanh.
  const hopCat = Object.assign({ console: console, Utilities: utilities, Session: { getScriptTimeZone: () => 'Asia/Ho_Chi_Minh' } }, stubs || {});
  // Khóa điều phối giả mặc định (luôn lấy được); ca cần thử nhánh bận tự truyền `LockService`.
  // Hạn chờ khóa của GAS thật; ca cần số khác tự truyền `SETTINGS`.
  if (!hopCat.SETTINGS) { hopCat.SETTINGS = { LOCK_WAIT_MS: 15000 }; }
  // Cửa ghi Log (LogGate) mặc định nuốt dòng, cổng thông báo (NoticeGate) mặc định ghi vào `_notices`; ca cần đọc Log tự truyền `logEvent`, ca cần cổng thật tự nạp NoticeGate. Mã GAS gọi thẳng, không dò sự có mặt.
  const notices = hopCat._notices = hopCat._notices || []; Object.keys(NOTICE_STUBS).forEach((key) => { if (!hopCat[key]) { hopCat[key] = NOTICE_STUBS[key](notices); } });
  ['logEvent', 'logTrace', 'flushLogIfTraced', 'logRegisterContext'].forEach((key) => { if (!hopCat[key]) { hopCat[key] = () => {}; } });
  ['LOG_OK', 'LOG_WARN', 'LOG_ERROR'].forEach((key) => { if (!hopCat[key]) { hopCat[key] = key.slice(4).toLowerCase(); } });
  // Tầng lõi ShinCRM mà `fbm_sync` gọi thẳng (trên GAS mọi tệp cùng một dự án): bảng cột danh mục rỗng nên cổng danh mục đọc ra rỗng, dựng cột Sheet coi như đã đủ. Ca nạp tệp thật (`SheetLayout.js`, `CategoryRead.js`, `SyncSchema.js`) thì bản thật đè.
  const LOI_GIA = { CATEGORY_COLUMNS: () => [], CATEGORY_FBM_SUFFIX: () => '_FBM', categoryIsCompanion: () => () => false, categoryReadColumns: () => () => ({}), fbmEnsureSyncColumns: () => () => {} };
  Object.keys(LOI_GIA).forEach((key) => { if (!(key in hopCat)) { hopCat[key] = LOI_GIA[key](); } });
  // Hộp cát có DOM giả thì có luôn các tên toàn cục mà trình duyệt luôn có (`Element`, `Node`, `CSS`...): thư viện so khớp của bộ vẽ dùng chúng.
  if (hopCat.document instanceof GiaDocument) { Object.keys(TOAN_CUC_DOM).forEach((key) => { if (!(key in hopCat)) { hopCat[key] = TOAN_CUC_DOM[key]; } }); }
  if (!hopCat.LockService) { hopCat.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) }; }
  vm.createContext(hopCat);
  return hopCat;
}

/**
 * Cắt lấy phần ruột của các thẻ `<script>` trong một tệp client.
 *
 * Mỗi đoạn bị cắt bỏ được thay bằng đúng số dòng trống tương ứng, nên số dòng trong thông báo lỗi vẫn trỏ đúng dòng của tệp gốc.
 * Không có thẻ `<script>` nào thì ném lỗi chứ không trả về chuỗi rỗng: nạp một tệp rỗng trong im lặng là cách chắc chắn nhất
 * để có một bộ kiểm xanh mà chẳng kiểm gì.
 */
function catRuotScript(raw, nhan) {
  const mo = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  const phan = [];
  let daDoc = 0;
  let khop;

  const demDong = (text) => text.split('\n').length - 1;

  while ((khop = mo.exec(raw)) !== null) {
    const truoc = raw.slice(daDoc, khop.index + khop[0].indexOf(khop[1]));
    phan.push('\n'.repeat(demDong(truoc)));
    phan.push(khop[1]);
    daDoc = khop.index + khop[0].length;
  }

  if (!phan.length) {
    throw new Error('Tệp client "' + nhan + '" không có thẻ <script> nào. Không nạp được gì, nên coi là lỗi chứ không im lặng.');
  }

  return phan.join('');
}

/** Đọc một tệp trong dự án GAS. Thiếu tệp thì nói rõ thiếu tệp nào, vì đây là lỗi hay gặp nhất lúc mới dựng. */
function docTep(duongDanTuongDoi) {
  const duongDan = path.join(GAS_DIR, duongDanTuongDoi);
  if (!fs.existsSync(duongDan)) {
    throw new Error('Không thấy tệp "' + duongDanTuongDoi + '" trong 1_ShinCRM_GAS. Chưa dựng hoặc đặt sai chỗ.');
  }
  // Repo lưu LF nhưng Windows có thể checkout CRLF; test so chuỗi nhiều dòng bằng '\n' nên luôn đọc về LF.
  return fs.readFileSync(duongDan, 'utf8').replace(/\r\n/g, '\n');
}

/**
 * Đồng bộ ghi Sheet qua Cửa bản ghi (`recordGateRun`), còn hộp cát FBM chỉ nạp tệp đồng bộ và tự gán `FbmSync.readLocal`, `writeGateSave`. Nạp cửa và sổ bận thật; phần chỉ có trên Google thay bằng bản tối thiểu, chỉ khi hộp cát chưa có:
 *   - không có khóa tài liệu (`LockService.getDocumentLock`) hoặc `SETTINGS` thì khóa tài liệu là bộ đếm lồng (đủ để sổ bận biết đang trong khóa);
 *   - không có `PropertiesService` thì kho tài liệu nằm trong bộ nhớ;
 *   - không có tầng đọc bản ghi thì `gate.read`/`gate.readById` đọc qua `FbmSync.readLocal` mà test đã gán.
 */
function capCuaBanGhi(hopCat) {
  if (typeof hopCat.recordGateRun === 'function') { return; }
  if (!hopCat.PropertiesService) {
    const kho = taoKhoThuocTinh({});
    hopCat.PropertiesService = { getDocumentProperties: () => kho };
  }
  if (!hopCat.LockService || typeof hopCat.LockService.getDocumentLock !== 'function' || !hopCat.SpreadsheetApp) {
    // Hộp thiếu khóa tài liệu hoặc Sheet giả (bản thật cần cả hai để chốt ghi): như bản thật trừ phần Google: vào lớp ngoài cùng thì bỏ bản đọc, ra lớp ngoài cùng thì gửi kho phần ghi chờ trong khóa.
    vm.runInContext('documentLockRun = function (work) { var outer = DOCUMENT_STORE.docLockDepth === 0; if (outer) { documentStoreRefresh(); } DOCUMENT_STORE.docLockDepth += 1; try { return work(); } finally { DOCUMENT_STORE.docLockDepth -= 1; if (outer) { documentStoreFlush(DOCUMENT_STORE_DIRTY_DOC); if (!documentStoreActive()) { documentStoreClear(); } } } };', hopCat);
  }
  if (typeof hopCat.entityReadAllCombined !== 'function') {
    // `FbmSync.readLocal` thật cũng đọc qua tầng này; test chưa gán Sheet giả thì lần gọi lồng trả Sheet rỗng thay vì đệ quy vô tận.
    let dangDoc = false;
    const khoi = (entity, loc) => {
      if (dangDoc) { return { entity, fields: [], rows: [] }; }
      dangDoc = true;
      try {
        const records = (hopCat.FbmSync.readLocal(entity) || []).filter(loc || (() => true));
        const fields = [];
        records.forEach((record) => Object.keys(record).forEach((field) => { if (fields.indexOf(field) < 0) { fields.push(field); } }));
        return { entity, fields, rows: records.map((record) => fields.map((field) => record[field])) };
      } finally { dangDoc = false; }
    };
    hopCat.entityReadAllCombined = (entity) => khoi(entity);
    hopCat.entityReadRecordById = (entity, schemas, id) => khoi(entity, (record) => String(record.id || '').trim() === String(id || '').trim());
  }
  if (typeof hopCat.entityBlockRecords !== 'function') { vm.runInContext(docTep('server/sheet/EntityRead.js').match(/function entityBlockRecords[\s\S]*?\n}\n/)[0], hopCat); }
  ['server/state/RecordHolds.js', 'server/gate/RecordGate.js'].forEach((tep) => vm.runInContext(docTep(tep), hopCat, { filename: tep }));
}

/** Ghi một mục giữ của chủ `by` vào sổ bận qua cửa thật. */
function giuBanGhi(hopCat, by, entity, id, reason) {
  return hopCat.recordGateRun({ by: by, run: 'run-thu', decide: () => ({ hold: [{ entity: entity, ids: [id], reason: reason || 'Tiến trình ' + by + ' đang giữ bản ghi này.' }] }) });
}

/** Ghi một mục giữ của đồng bộ vào sổ bận, như lúc đồng bộ đánh dấu "đang đẩy". */
function giuBanGhiDongBo(hopCat, entity, id) {
  return giuBanGhi(hopCat, 'fbm', entity, id, 'Đồng bộ đang đẩy bản ghi này lên FBM.');
}

/** Sổ bận hiện tại `{ "entity:mã": { by, run, reason, at } }`, đọc qua đúng cổng trong khóa tài liệu. */
function soBan(hopCat) {
  return hopCat.documentLockRun(() => hopCat.recordHoldsRead());
}

/** Công cụ đọc/ghi Sheet tầng 1–3 (tài liệu 06 Phần 2): mọi tệp chạm Sheet đi qua chúng. */
const TEP_TANG_SHEET = ['server/sheet/SheetReadCopy.js', 'server/sheet/SheetPolicy.js', 'server/sheet/SheetCellWrite.js', 'server/sheet/SheetStructure.js', 'server/sheet/SheetGrid.js', 'server/sheet/SheetRegions.js', 'server/sheet/SheetLocate.js', 'server/sheet/EntityWrite.js'];

/** Nạp một hoặc nhiều tệp `.js` phía máy chủ vào hộp cát, theo đúng thứ tự truyền vào. */
function napServer(hopCat, ...danhSach) {
  // Khung lượt đã gồm vài tệp mà ca kiểm cũng liệt kê riêng; mỗi tệp chỉ chạy một lần như trên GAS.
  const duongDans = danhSach.filter((tep, viTri) => danhSach.indexOf(tep) === viTri);
  // Trên GAS mọi tệp chung một không gian tên; cửa kho DocumentProperties và tầng đọc/ghi Sheet là phụ thuộc của gần như mọi tệp server nên luôn nạp trước, như bản thật.
  if (typeof hopCat.documentProps !== 'function' && duongDans.indexOf('server/state/DocumentStore.js') < 0) {
    vm.runInContext(docTep('server/state/DocumentStore.js'), hopCat, { filename: 'server/state/DocumentStore.js' });
  }
  if (typeof hopCat.documentMemoRead !== 'function' && duongDans.indexOf('server/state/DocumentMemo.js') < 0) {
    vm.runInContext(docTep('server/state/DocumentMemo.js'), hopCat, { filename: 'server/state/DocumentMemo.js' });
  }
  if (typeof hopCat.sheetReadHeader !== 'function') {
    TEP_TANG_SHEET.filter((tep) => duongDans.indexOf(tep) < 0).forEach((tep) => vm.runInContext(docTep(tep), hopCat, { filename: tep }));
  }
  // Ngày của đồng bộ đổi sang chữ qua biên giới ngày duy nhất của lõi, như bản thật.
  if (duongDans.some((duongDan) => duongDan.indexOf('fbm_sync/') === 0) && typeof hopCat.dateToText !== 'function' && duongDans.indexOf('server/util/DateText.js') < 0) { vm.runInContext(docTep('server/util/DateText.js'), hopCat, { filename: 'server/util/DateText.js' }); }
  // Công tắc, ngưỡng, phạm vi và nhịp của đồng bộ đọc qua cổng cài đặt, nên mọi hộp nạp tệp `fbm_sync` cần cổng và phần cài đặt của đồng bộ, như bản thật.
  if (duongDans.some((duongDan) => duongDan.indexOf('fbm_sync/') === 0) && typeof hopCat.settingsValues !== 'function') {
    // Hàm giả test đã gắn vào hộp trước đó thắng bản thật của tệp nạp kèm, như khi test gắn giả sau khi nạp.
    const truoc = ['settingsValue', 'settingsDefaultsChecked'].filter((ten) => typeof hopCat[ten] === 'function').map((ten) => [ten, hopCat[ten]]);
    hopFbm.TEP_CAI_DAT_FBM.filter((tep) => duongDans.indexOf(tep) < 0).forEach((tep) => vm.runInContext(docTep(tep), hopCat, { filename: tep }));
    truoc.forEach(([ten, ham]) => { hopCat[ten] = ham; });
  }
  duongDans.forEach((duongDan) => {
    hopFbm.capTruocTep(hopCat, duongDan, duongDans);
    vm.runInContext(docTep(duongDan), hopCat, { filename: duongDan });
    hopFbm.capSauTep(hopCat, duongDan);
    if (duongDan === 'fbm_sync/write/SheetSave.js' || duongDan === 'fbm_sync/state/State.js') { capCuaBanGhi(hopCat); }
  });
  hopFbm.capSauNap(hopCat, duongDans);
  return hopCat;
}

/** Nạp một hoặc nhiều tệp client `.html`, cắt thẻ `<script>` rồi chạy phần ruột trong cùng hộp cát. */
function napClient(hopCat, ...duongDans) {
  duongDans.forEach((duongDan) => {
    const js = catRuotScript(docTep(duongDan), duongDan);
    vm.runInContext(js, hopCat, { filename: duongDan });
  });
  return hopCat;
}

/**
 * Nạp một tệp vào hộp cát **riêng** của nó. Dùng cho phép so hai bản sinh đôi server và client:
 * hai bản cùng tên hàm, nạp chung một hộp thì bản sau ghi đè bản trước và phép so trở thành vô nghĩa.
 */
function napRieng(duongDan, stubs) {
  const hopCat = taoHopCat(stubs);
  return duongDan.endsWith('.html') ? napClient(hopCat, duongDan) : napServer(hopCat, duongDan);
}

/** Dòng sổ nhật ký nạp lại mới nhất (rỗng nếu chưa có), để ca kiểm xem một lần chạy đã báo đổi phần nào. */
function dongSoCuoi(hopCat) {
  return hopCat.reloadJournalRead().entries.slice(-1)[0] || {};
}

module.exports = { GAS_DIR, taoHopCat, napServer, TEP_KHUNG_LUOT: hopFbm.TEP_KHUNG_LUOT, giuBanGhi, giuBanGhiDongBo, soBan, napClient, napRieng, catRuotScript, docTep, dongSoCuoi, TRANG_FBM_THU: hopFbm.TRANG_FBM_THU };
