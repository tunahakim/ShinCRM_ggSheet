/**
 * Cây Block mà builder hiện tại thật sự sinh ra cho từng màn, để luật cấu trúc kiểm trên cây chứ không quét chữ.
 *
 * Màn FBM dựng cây rồi đưa thẳng cho bộ vẽ, nên không có cây để đọc lại: ở đây `uiBlock` (cửa dựng chung của mọi component) được bọc để ghi mọi node vừa sinh. Màn lõi (xem, ba form) dựng qua `screenBuild` trả cây hoàn chỉnh nên chỉ cần duyệt. Mỗi kịch bản là một màn ở một trạng thái; khóa kịch bản là khóa của danh sách ngoại lệ.
 *
 * Chưa phủ: các dòng do bảng `SLOTS` (`ui/slots.html`) sinh lúc vẽ lịch sử khách; chặng 4 thêm khi có danh mục.
 */

const { taoSidebarDongBo } = require('./bo-dong-bo');
const { napTheoSidebar } = require('./nap-sidebar');
const { statusGas, stateDangChay } = require('../fbm/status-gas');

const MAN_LOI = ['view', 'customerForm', 'activityForm', 'noteForm'];

/** Mọi node trong các nhánh `elements`, `titleActions`, `header`, `footer` của một cây. */
function duyet(goc, ra) {
  (Array.isArray(goc) ? goc : [goc]).forEach((n) => {
    if (!n || typeof n !== 'object' || !n.role) { return; }
    ra.push(n);
    if (Array.isArray(n.elements)) { duyet(n.elements, ra); }
    if (Array.isArray(n.titleActions)) { duyet(n.titleActions, ra); }
  });
  return ra;
}

function cayLoi() {
  const hop = napTheoSidebar(['client/ui/uiClassMap.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/screenBuild.html',
    'client/schema/screens/formHeader.html', 'client/schema/screens/view.html', 'client/schema/screens/customerForm.html',
    'client/schema/screens/activityForm.html', 'client/schema/screens/noteForm.html', 'client/schema/uiSchema.html']);
  return MAN_LOI.map((ten) => {
    const man = hop.screenBuild(hop.UI_SCHEMA[ten], ten);
    return { khoa: 'loi:' + ten, nodes: duyet([].concat(man.header || [], man.body || [], man.footer || []), []) };
  });
}

function cayDongBo() {
  const { hop, content } = taoSidebarDongBo();
  let hienTai = null;
  const goc = hop.uiBlock;
  hop.uiBlock = function (ten, spec) { const n = goc(ten, spec); hienTai.nodes.push(n); return n; };
  const ve = (khoa, fn) => {
    hienTai = { khoa: 'fbm:' + khoa, nodes: [] };
    content.textContent = '';
    hop.RENDER_INDEX = { nodes: {}, menus: {}, ctx: null, dem: 0 };
    fn();
    return hienTai;
  };
  const rai = statusGas({ phase: 'idle' });
  const ra = [
    ve('run-rai', () => hop.fbmSyncReplaceBlocks(content, [hop.fbmSyncScreenRun(rai)])),
    ve('run-dang-chay', () => hop.fbmSyncReplaceBlocks(content, [hop.fbmSyncScreenRun(statusGas(stateDangChay()))])),
    ve('tai-khoan', () => hop.fbmSyncReplaceBlocks(content, [hop.fbmSyncScreenAccount(rai)]))
  ];
  ['summary', 'errors', 'log', 'audit', 'conflict'].forEach((tab) => {
    hop.screenStateUiSet('resultsTab', tab);
    ra.push(ve('ket-qua-' + tab, () => hop.fbmSyncReplaceBlocks(content, [hop.fbmSyncScreenResults(rai)])));
  });
  hop.screenStateUiSet('resultsTab', 'summary');
  ra.push(ve('cai-dat', () => hop.fbmSyncReplaceBlocks(content, [hop.fbmSyncScreenSettings(rai)])));
  ra.push(ve('khung', () => hop.fbmSyncRenderShell(rai)));
  Object.assign(hop.FBM_SYNC_CLIENT, { conflict: { entity: 'customer', id: 'CUS-1', snapshot: { old: {} }, fields: [{ field: 'phone', localField: 'phone', left: '1', right: '2', editable: true }] }, conflictChoices: {}, conflictDraft: {} });
  ra.push(ve('xung-dot', () => hop.fbmSyncConflictContentBlocks(rai)));
  return ra;
}

let nho = null;
/** Mọi kịch bản `{ khoa, nodes }`, dựng một lần cho cả lần chạy test. */
function thuCay() {
  if (!nho) { nho = cayLoi().concat(cayDongBo()); }
  return nho;
}

module.exports = { thuCay, duyetCayUi: duyet };
