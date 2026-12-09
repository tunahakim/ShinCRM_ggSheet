/**
 * Ca kiểm cho cột `@` của hai sheet kho (`server/sheet/EntityColumns.js`, `client/ram/columns.html`): gói nạp mang mã và nhãn hàng 2 đọc từ sheet; sửa hàng 1 và hàng 2 đi đúng đường sửa bản ghi (07A mục 5); Sidebar chỉ thay nhãn của đúng các cột được nạp lại.
 */

const { dungHop, TEP_NEN } = require('../lib/dung-hop');
const { dongSoCuoi } = require('../lib/load-gas');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { section, check, ghiLoiNap } = require('../lib/assert');

function eventRange(sheet, row, column, columns) {
  return { getSheet: () => sheet, getRow: () => row, getLastRow: () => row, getColumn: () => column, getLastColumn: () => column + (columns || 1) - 1 };
}

function chayGas(so) {
  let nen;
  try {
    nen = dungHop({ sheets: ['Customer', 'Activity', 'Category', 'Log'], tep: TEP_NEN.concat(['server/Triggers.js']) });
  } catch (err) {
    return ghiLoiNap(so, 'nạp EntityColumns cùng Triggers', err);
  }
  const hop = nen.hop;
  const customer = nen.sheet('Customer');
  const maKhach = hop.DATA_SCHEMA.customer.id.code;

  const core = hop.loadCore();
  const cot = core.columns.customer.filter((c) => c.code === maKhach)[0];
  check(so, 'gói lõi mang cột @ của hai sheet kho, nhãn đọc ở hàng 2, mỗi sheet chỉ mã đúng tiền tố',
    [Object.keys(core.columns).sort(), !!cot && cot.label === customer.getRange(2, 1).getValue(), core.columns.activity.every((c) => c.code.indexOf('@ACT_') === 0)],
    [['activity', 'customer'], true, true]);

  customer.getRange(2, 1).setValue('Nhãn mới');
  check(so, 'nạp nhãn chỉ trả đúng các cột được hỏi, đọc lại hàng 2',
    [hop.reloadLabels('customer', [maKhach]).reloadMode, hop.reloadLabels('customer', [maKhach]).columns], ['labels', [{ code: maKhach, label: 'Nhãn mới', owner: 'schema' }]]);
  check(so, 'kế hoạch nạp: thực thể nạp trọn đã mang nhãn nên bỏ phần nhãn của nó, thực thể kia vẫn nạp nhãn',
    hop.reloadByPlan({ customer: true, customerLabels: [maKhach], activityLabels: true }).parts.map((p) => p.reloadMode), ['customer', 'labels']);

  const clear = () => { hop.documentProps().deleteProperty('reloadJournal'); hop.documentProps().deleteProperty('viewsStaleRevision'); };
  const stale = () => hop.reloadStateRead().viewsStaleRevision > 0;
  clear();
  hop.shinOnEdit({ range: eventRange(customer, 2, 1) });
  const nhan = dongSoCuoi(hop);
  check(so, 'sửa nhãn hàng 2 dưới mã hợp lệ chỉ ghi phần nhãn của đúng mã cột đó, như sửa bản ghi ghi đúng mã: không bản ghi, không lõi, không làm view cũ',
    [nhan.customerLabels, nhan.customer, nhan.core, stale()], [[maKhach], undefined, undefined, false]);
  clear();
  hop.shinOnEdit({ range: eventRange(customer, 2, 1, 3) });
  check(so, 'sửa vùng nhiều ô hàng 2 ghi đủ mã cột của vùng', dongSoCuoi(hop).customerLabels.length, 3);

  const thuong = customer.getLastColumn() + 1;
  customer.getRange(1, thuong).setValue('Ghi chú tay');
  const tuThem = thuong + 1;
  customer.getRange(1, tuThem).setValue('@CUS_COT_THEM');
  hop.shinHeaderSnapshotWrite(customer);
  clear();
  hop.shinOnEdit({ range: eventRange(customer, 3, 1) });
  hop.shinOnEdit({ range: eventRange(nen.sheet('Category'), 2, 1) });
  hop.shinOnEdit({ range: eventRange(customer, 2, thuong) });
  check(so, 'hàng 3 (ghi chú), hàng 2 của Category và hàng 2 dưới cột không mã không tạo dấu', hop.reloadStateRead().revision, 0);

  const chu = hop.loadColumns(['customer']).customer.filter((c) => c.code === '@CUS_COT_THEM')[0];
  hop.ENTITY_MODULE_COLUMN_PROVIDERS.probe = (entity) => (entity === 'customer' ? ['@CUS_MODULE_THU'] : []);
  check(so, 'chủ của cột do GAS quyết một nơi: cột code, cột module khai qua sổ, cột tự thêm; sai tiền tố hoặc sai dạng thì không thuộc sheet',
    [chu && chu.owner, hop.entityColumnOwner('customer', maKhach), hop.entityColumnOwner('customer', '@CUS_MODULE_THU'), hop.entityColumnOwner('customer', '@ACT_X'), hop.entityColumnOwner('customer', '@CUS_sai dạng'), hop.entityOfColumnCode('@ACT_X')],
    ['custom', 'schema', 'module', '', '', 'activity']);
  check(so, 'kiểu cột tự thêm chỉ nhận cột tự thêm: cột module và cột của code bị từ chối',
    [!!hop.SETTINGS_KINDS.columnTypes.check({ '@CUS_COT_THEM': 'number' }, { entity: 'customer' }).value, !!hop.SETTINGS_KINDS.columnTypes.check({ '@CUS_MODULE_THU': 'NUMBER' }, { entity: 'customer' }).reason, !!hop.SETTINGS_KINDS.columnTypes.check({ [maKhach]: 'TEXT' }, { entity: 'customer' }).reason],
    [true, true, true]);
  delete hop.ENTITY_MODULE_COLUMN_PROVIDERS.probe;
  customer.getRange(1, tuThem).setValue('@CUS_COT_MOI');
  hop.shinOnEdit({ range: eventRange(customer, 1, tuThem), oldValue: '@CUS_COT_THEM', value: '@CUS_COT_MOI' });
  const doiMa = dongSoCuoi(hop);
  check(so, 'đổi mã cột ngoài DATA_SCHEMA (cột tự thêm, cột module) ở hàng 1 nạp trọn đúng thực thể đó, không nạp lõi',
    [doiMa.customer, doiMa.activity, doiMa.core, stale()], [true, undefined, undefined, true]);
  clear();
  customer.getRange(1, thuong).setValue('@ACT_SAI_SHEET');
  hop.shinOnEdit({ range: eventRange(customer, 1, thuong), oldValue: 'Ghi chú tay', value: '@ACT_SAI_SHEET' });
  check(so, 'mã không đúng tiền tố của sheet (mã Activity gõ ở Customer) không phải cột của sheet nên không nạp', hop.reloadStateRead().revision, 0);

  const doiNhan = hop.reloadDecisionForChange({ source: 'edit', surface: 'labels', entity: 'activity', codes: ['@ACT_X', '@ACT_X'] });
  check(so, 'quyết định đổi nhãn: đúng phần nhãn của thực thể, mã không trùng, không làm view cũ',
    [doiNhan.kind, doiNhan.signal.labels, doiNhan.signal.allViews], ['labels', { activity: ['@ACT_X'] }, false]);
  const keHoach = hop.reloadDecisionForState({ journal: { rev: 3, floor: 0, entries: [{ r: 2, customerLabels: ['@CUS_A'] }, { r: 3, customerLabels: ['@CUS_B', '@CUS_A'] }] }, lastSeenRevision: 1 });
  check(so, 'sổ chỉ có phần nhãn: nạp từng phần, gộp mã cột như gộp mã bản ghi',
    [keHoach.ram.mode, keHoach.ram.plan.customerLabels, keHoach.ram.plan.customer], ['parts', ['@CUS_A', '@CUS_B'], null]);
}

function chaySidebar(so) {
  let hop;
  try {
    hop = napTheoSidebar(['client/util/textNormalize.html', 'client/ui/popupFilter.html', 'client/ram/store.html', 'client/ram/columns.html']);
  } catch (err) {
    return ghiLoiNap(so, 'nạp store và columns', err);
  }
  let ve = 0;
  hop.refreshDecideAndRender = () => { ve += 1; };
  hop.Store.setColumns({ customer: [{ code: '@CUS_A', label: 'A' }, { code: '@CUS_B', label: 'B' }], activity: [{ code: '@ACT_A', label: 'GD' }] });
  hop.Store.setColumns({ activity: [{ code: '@ACT_B', label: 'GD2' }] });
  hop.refreshLabelsApply({ mode: 'labels', entity: 'customer', columns: [{ code: '@CUS_B', label: 'B mới' }] });
  hop.Store.columns.customer[0].owner = 'custom';
  check(so, 'lựa chọn mã cột cho Combo: mã là giá trị, nhãn hàng 2 là dòng mờ, lọc theo chủ; mã đã mất thì nhãn rỗng',
    [hop.columnsOptions('customer', ['custom']), hop.columnsLabel('customer', '@CUS_B'), hop.columnsLabel('customer', '@CUS_MAT')], [[{ value: '@CUS_A', label: '@CUS_A', meta: 'A' }], 'B mới', '']);
  const timMo = hop.popupFilter(hop.columnsOptions('customer'), 'b moi', 'search').items.map((o) => o.value);
  check(so, 'gõ theo nhãn hàng 2 (không dấu) vẫn ra mã cột: bộ lọc tìm cả dòng mờ', timMo, ['@CUS_B']);
  check(so, 'RAM: gói thực thể chỉ thay cột của thực thể đó; nạp nhãn chỉ thay nhãn đúng mã rồi vẽ lại màn đang mở',
    [hop.Store.columns.customer.map((c) => c.label), hop.Store.columns.activity.map((c) => c.code), ve], [['A', 'B mới'], ['@ACT_B'], 1]);
}

function chay(so) {
  section('Cột @ của sheet kho — nhãn hàng 2 về RAM, sửa hàng 1–2 đi đường sửa bản ghi');
  chayGas(so);
  chaySidebar(so);
}

module.exports = { chay };
