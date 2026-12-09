/** Khung chung cho các ca form: nạp tầng màn form cùng bộ vẽ, bảng khai thật, kho trạng thái và bộ nghe chung trên DOM giả, kèm một khách và một giao dịch mẫu. */

const { napTheoSidebar } = require('./sidebar/nap-sidebar');
const { dungHop } = require('./dung-hop');
const { khungGia } = require('./khung-gia');

const KHACH = { id: 'CUS-000001', companyName: 'Công ty Thép Hòa Phát', phone: '0912345678', contactPerson: 'Anh Tuấn', note: 'Khách quen, gọi buổi sáng', recordStatus: 'active' };

/** Giao dịch gần nhất còn sống của khách, mang sẵn hai trường kế tục để `fieldLogicNewRecord` có gì mà bê sang bản ghi mới. */
const GIAO_DICH = { id: 'ACT-000001', customerId: 'CUS-000001', workDate: '2026-09-01', taskType: 'Gọi điện', content: 'Chào hàng lần đầu', priority: 'Cao', dueAt: '2026-09-10 09:00', recordStatus: 'active' };

function dungKhungForm() {
  const hop = napTheoSidebar(['client/util/textNormalize.html', 'client/schema/schemaAccess.html', 'client/ram/store.html', 'client/ram/columns.html',
    'client/ram/prefs.html', 'client/ram/screenState.html', 'client/util/valueText.html',
    'client/ui/icons.html', 'client/ui/uiClassMap.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/screenBuild.html',
    'client/ui/renderEngine.html', 'client/ui/slots.html', 'client/schema/screens/formHeader.html',
    'client/schema/screens/view.html', 'client/schema/screens/customerForm.html', 'client/schema/screens/activityForm.html',
    'client/schema/screens/noteForm.html', 'client/schema/uiSchema.html',
    'client/schema/fieldLogic.html', 'client/screen/viewScreen.html', 'client/screen/formScreen.html', 'client/screen/formSyncInfo.html', 'client/screen/viewSyncInfo.html', 'client/screen/settingsScreen.html', 'client/screen/settingsScreenDefaults.html', 'client/screen/settingsScreenItems.html', 'client/screen/settingsScreenFlow.html', 'client/save/formCollect.html', 'client/ui/inputs.html']);

  hop.Schema = hop.buildSchema(dungHop().hop.DATA_SCHEMA);
  khungGia(hop);
  hop.DISPATCH_ROOT_ID = 'sidebar-root';
  hop.dispatchAfter = () => null;
  hop.errorReport = (err) => { throw err; };
  hop.fbmSyncCommand = (lenh) => Promise.resolve(lenh === 'record_sync_labels' ? { ok: true, customer: null, activities: {} } : { ok: true, found: true, labels: { fbmId: 'FBM ID', fbmCustomerCode: 'Mã khách FBM', fbmHash: 'Dấu vân FBM', syncStatus: 'Tình trạng đồng bộ', syncedAt: 'Đồng bộ lúc' }, types: { fbmId: 'TEXT', fbmCustomerCode: 'TEXT', fbmHash: 'TEXT', syncStatus: 'TEXT', syncedAt: 'DATE' }, values: { fbmId: 'F1', fbmCustomerCode: 'ALT001', fbmHash: 'h', syncStatus: 'Đã đồng bộ', syncedAt: '2026-11-01 10:00' } });
  hop.formCollectInstall();
  hop.storeReset();
  hop.prefsReset();
  hop.screenStateReset();
  hop.Store.upsertRecord('customer', KHACH);
  hop.Store.upsertRecord('activity', GIAO_DICH);
  // Ngầm định kênh Sidebar chưa lưu gì: đúng giá trị khởi đầu GAS khai, không chép tay.
  hop.Store.config = { counters: { customer: 12, activity: 34 }, defaults: dungHop().hop.settingsValue('defaults_sidebar', 'items') };
  hop.Store.activityState = hop.STORE_READY;
  hop.screenStateSetCustomer('CUS-000001');
  return hop;
}

/** Gõ vào ô như người dùng: đổi chữ trong ô rồi phát `input` lên tới bộ nghe chung trên khung. */
function goO(hop, duong, chu) {
  const o = hop.document.querySelector('[data-field="' + duong + '"]');
  if (!o) { throw new Error('Màn đang hiện không có ô ' + duong); }
  o.value = chu;
  o.dispatchEvent({ type: 'input' });
  return o;
}

module.exports = { dungKhungForm, goO };
