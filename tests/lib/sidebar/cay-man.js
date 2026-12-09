/**
 * Cây Block mà builder hiện tại thật sự sinh ra cho từng màn, để luật cấu trúc kiểm trên cây chứ không quét chữ.
 *
 * Danh sách màn đọc từ chính bảng đăng ký màn (`UI_SCHEMA` của màn lõi, `FBM_SYNC_UI_SCHEMA.screens` và tab của màn Kết quả), nên thêm màn là có kịch bản, không phải sửa ở đây. Màn FBM dựng cây rồi đưa thẳng cho bộ vẽ, nên không có cây để đọc lại: `uiNode` (cửa dựng chung của mọi node, cả node bên trong component ghép) được bọc để ghi mọi node vừa sinh. Màn lõi dựng qua `screenBuild` trả cây hoàn chỉnh; node mang tên slot (`elements` là chuỗi) và khối thông tin chung (`infoBar`) được nở bằng chính hàm `SLOTS` trên kho mẫu, mỗi trạng thái khách (đang dùng, đã xóa, chưa chọn) một kịch bản. Khóa kịch bản là khóa của danh sách ngoại lệ.
 */

const { taoSidebarDongBo } = require('./bo-dong-bo');
const { napTheoSidebar } = require('./nap-sidebar');
const { statusGas, stateDangChay } = require('../fbm/status-gas');
const { gieoKho, ctxCua } = require('./kho-mau');

/** Trạng thái khách để nở slot: mã khách của kho mẫu (rỗng là chưa chọn) và nấc lọc lịch sử. */
const KHACH_SLOT = { 'khach': ['CUS-000001', 'all'], 'khach-xoa': ['CUS-000002', ''], 'chua-chon': ['', ''] };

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

/** Node do slot sinh dưới mọi node mang tên slot của cây, và khối thông tin chung khi màn bật `infoBar`; cùng cửa `SLOTS` mà bộ vẽ gọi. */
function noSlot(hop, schema, nodes, ctx) {
  const ten = nodes.filter((n) => typeof n.elements === 'string').map((n) => n.elements).concat(schema.infoBar ? [schema.infoSlot || 'infoBarContent'] : []);
  return ten.reduce((ra, t) => duyet(hop.SLOTS[t](ctx), ra), []);
}

/** Ngữ cảnh dựng form cho kịch bản cây: cả hai nhóm thu gọn mở và thông tin đồng bộ đủ trường, để mọi ô của bản khai đều sinh node. */
const SYNC_MAU = {
  labels: { fbmId: 'FBM ID', fbmCustomerCode: 'Mã khách FBM', fbmHash: 'Dấu vân FBM', syncStatus: 'Tình trạng đồng bộ', syncedAt: 'Đồng bộ lúc' },
  types: { fbmId: 'TEXT', fbmCustomerCode: 'TEXT', fbmHash: 'TEXT', syncStatus: 'TEXT', syncedAt: 'DATE' }, values: { fbmId: 'F1', fbmCustomerCode: 'ALT001', fbmHash: 'h', syncStatus: 'Đã đồng bộ', syncedAt: '2026-11-01 10:00' }
};
const laForm = (decl) => Array.isArray(decl.body) && decl.body.length > 0 && decl.body.every((cum) => Array.isArray(cum.rows));

function cayForm(hop, decl, ten) {
  gieoKho(hop, '');
  const khach = hop.Store.getCustomer('CUS-000001');
  const records = { customer: khach, activity: { id: 'ACT-000001', customerId: 'CUS-000001', recordStatus: 'active' } };
  const ctx = { entity: decl.entity, records, carried: null, errors: null, sync: SYNC_MAU, prefs: { formSystemOpen: true, formSyncOpen: true } };
  return hop.screenFormTree(decl, ctx, ten);
}

function cayLoi() {
  const hop = napTheoSidebar(['client/util/textNormalize.html', 'client/schema/schemaAccess.html', 'client/ram/store.html', 'client/ram/columns.html', 'client/ram/prefs.html', 'client/util/valueText.html',
    'client/ui/uiClassMap.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/screenBuild.html', 'client/ui/renderEngine.html', 'client/screen/formScreen.html', 'client/ui/slots.html',
    'client/schema/screens/formHeader.html', 'client/schema/screens/view.html', 'client/schema/screens/customerForm.html',
    'client/schema/screens/activityForm.html', 'client/schema/screens/noteForm.html', 'client/schema/uiSchema.html']);
  const ra = [];
  Object.keys(hop.UI_SCHEMA).forEach((ten) => {
    const man = laForm(hop.UI_SCHEMA[ten]) ? cayForm(hop, hop.UI_SCHEMA[ten], ten) : hop.screenBuild(hop.UI_SCHEMA[ten], ten);
    const nodes = duyet([].concat(man.header || [], man.body || [], man.footer || []), []);
    ra.push({ khoa: 'loi:' + ten, entity: hop.UI_SCHEMA[ten].entity, nodes: nodes });
    if (!nodes.some((n) => typeof n.elements === 'string') && !hop.UI_SCHEMA[ten].infoBar) { return; }
    Object.keys(KHACH_SLOT).forEach((trangThai) => {
      gieoKho(hop, KHACH_SLOT[trangThai][1]);
      ra.push({ khoa: 'loi:' + ten + ':slot-' + trangThai, entity: hop.UI_SCHEMA[ten].entity, nodes: noSlot(hop, hop.UI_SCHEMA[ten], nodes, Object.assign(ctxCua(hop, KHACH_SLOT[trangThai][0]), { screen: ten })) });
    });
  });
  return ra;
}

function cayDongBo() {
  const { hop, content } = taoSidebarDongBo();
  let hienTai = null;
  const goc = hop.uiNode;
  hop.uiNode = function (ten, spec) { const n = goc(ten, spec); hienTai.nodes.push(n); return n; };
  const ve = (khoa, fn) => {
    hienTai = { khoa: 'fbm:' + khoa, nodes: [] };
    content.textContent = '';
    hop.RENDER_INDEX = { nodes: {}, menus: {}, ctx: null, dem: 0 };
    fn();
    return hienTai;
  };
  const rai = statusGas({ phase: 'idle' });
  const than = (man, status) => () => hop.fbmSyncReplaceBlocks(content, [hop.fbmSyncScreenNode(man, status)]);
  const ra = [];
  hop.FBM_SYNC_UI_SCHEMA.screens.forEach((man) => {
    if (man.id !== 'results') { ra.push(ve(man.id, than(man.id, rai))); return; }
    hop.FBM_SYNC_RESULTS_SCHEMA.tabs.forEach((tab) => { hop.screenStateUiSet('resultsTab', tab.id); ra.push(ve('results-' + tab.id, than('results', rai))); });
    hop.screenStateUiSet('resultsTab', 'summary');
  });
  ra.push(ve('run-dang-chay', than('run', statusGas(stateDangChay()))));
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
