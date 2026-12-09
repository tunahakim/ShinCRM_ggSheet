/**
 * Ca kiểm cho kênh Sidebar của cổng cài đặt (`server/settings/SettingsScreen.js`): cây trang và khai tĩnh cho màn Cài đặt, đọc kèm tóm tắt, lưu một gói, đặt về mặc định.
 *
 * Chỗ hỏng âm thầm được kiểm kỹ: cây trang sai phải ném lúc dựng khung chứ không để Sidebar vẽ lệch; màn không được mời trường mà bộ kiểm sẽ từ chối (một luật chặn cho cả hai); dòng kiểu cột và sắp xếp phải được đọc ở GAS chứ không ở Sidebar; khóa hỏng của một phần không làm hỏng cả màn; lưu không được báo "đã thấy bản mới" thay Sidebar.
 */

const { dungHop, ghiO } = require('../lib/dung-hop');
const { docLog } = require('../lib/gas/doc-log');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');

/** Hộp có Category mang hai giá trị Xác thực và các phần cài đặt đã lưu `stored`. */
function buildBox(stored) {
  const box = dungHop({ sheets: ['Category', 'Log'], caiDat: stored });
  const first = box.hop.SHEET_LAYOUT.Category.firstDataRow;
  ['Đã xác thực', 'Chưa xác thực'].forEach((value, i) => ghiO(box, 'Category', first + i, '@CAT_XAC_THUC', value));
  return box;
}

function checkTree(so, hop) {
  const spec = hop.settingsScreenSpec();
  const pages = {};
  spec.pages.forEach((p) => { pages[p.name] = p; });
  check(so, 'cây trang: gốc liệt kê con theo thứ tự order, trang Ngầm định là danh mục, mỗi trang sửa giữ đúng phần của nó',
    [spec.root, pages.home.children, pages.defaults.children, pages.defaults.sections, pages.system.sections, pages.view.sections, pages.columns.sections, pages.defaults_sidebar.sections],
    ['home', ['system', 'view', 'columns', 'defaults'], ['defaults_sidebar'], [], ['core_ops'], ['core_data'], ['core_columns'], ['defaults_sidebar']]);
  check(so, 'khai tĩnh đi được qua JSON (kênh SIDEBAR_SERVER_DATA)', JSON.parse(JSON.stringify(spec)), spec);

  // Cây sai: thêm trang qua đúng cửa module đăng ký, rồi gỡ để các ca sau sạch.
  const broken = [
    ['trang cha không có thì ném', [{ name: 'x', parent: 'khong_co', label: 'X', opens: 'a' }], 'khong_co'],
    ['trang rỗng (không con, không phần, không trỏ) thì ném', [{ name: 'x', parent: 'home', label: 'X' }], 'rỗng'],
    ['trùng tên trang thì ném', [{ name: 'system', parent: 'home', label: 'X', opens: 'a' }], 'system'],
    ['trang trỏ mà có trang con thì ném', [{ name: 'x', parent: 'home', label: 'X', opens: 'a' }, { name: 'y', parent: 'x', label: 'Y', opens: 'b' }], 'Trang trỏ'],
    ['trang vừa có con vừa có phần thì ném', [{ name: 'y', parent: 'system', label: 'Y', opens: 'b' }], 'vừa có trang con']
  ];
  broken.forEach(([label, pagesAdded, word]) => {
    hop.SETTINGS_PAGE_PROVIDERS.test = () => pagesAdded;
    checkThrows(so, label, () => hop.settingsScreenSpec(), word);
    delete hop.SETTINGS_PAGE_PROVIDERS.test;
  });
}

function checkSpec(so, hop) {
  const spec = hop.settingsScreenSpec();
  check(so, 'màn chỉ hiện các phần có trang', spec.sections.map((s) => [s.name, s.page]), [['core_ops', 'system'], ['core_data', 'view'], ['core_columns', 'columns'], ['defaults_sidebar', 'defaults_sidebar']]);
  check(so, 'khai tĩnh có trong bảng nhà cung cấp dữ liệu Sidebar', typeof hop.SIDEBAR_SERVER_DATA_PROVIDERS.settings, 'function');
  const ops = spec.sections[0].fields;
  check(so, 'trường của phần Hệ thống theo thứ tự khai, hai trường kỹ thuật ở khu Nâng cao', ops.map((f) => [f.name, f.kind, f.advanced]), [['USER_NAME', 'text', false], ['LOG_TRACE', 'select', true], ['CELL_BUDGET', 'number', true]]);
  const trace = ops[1];
  check(so, 'ô chọn mang đúng mã của biến code, không có bảng tên tự viết', [trace.options[0], trace.options.some((o) => o.value === 'core,sidebar')], [{ value: 'off', label: 'off' }, true]);
  check(so, 'ô số mang chữ mờ mặc định', /mặc định/.test(ops[2].placeholder), true);
  const data = spec.sections[1].fields;
  const columns = spec.sections[2].fields;
  check(so, 'kiểu cột: mỗi sheet kho một trường nhãn là tên sheet, mang thực thể, lựa chọn kiểu và mẫu dòng mới',
    [columns.map((f) => [f.name, f.label, f.entity]), columns[0].types.map((t) => t.value), columns[0].newRow], [[['customer', 'Customer', 'customer'], ['activity', 'Activity', 'activity']], ['TEXT', 'NUMBER', 'DATE', 'SELECT'], { col: '', type: 'TEXT' }]);
  check(so, 'sắp xếp: tên sheet từ ENTITY_SHEETS, chiều là khóa của SORT_LEVELS, mẫu dòng mới mang sheet đầu',
    [data[0].sheets, data[0].levels, data[0].newRow], [[{ value: 'customer', label: 'Customer' }, { value: 'activity', label: 'Activity' }], [{ value: 'asc', label: 'asc' }, { value: 'desc', label: 'desc' }], { sheet: 'customer', col: '', level: 'asc' }]);

  // Một luật chặn cho cả bộ kiểm lẫn danh sách mời: trường nào được mời thì lý do chặn rỗng, ngược lại thì có lý do.
  const defaults = spec.sections[3].fields[0];
  const allowed = defaults.allowed;
  check(so, 'ngầm định mang tên sheet từ ENTITY_SHEETS', defaults.entities, [{ value: 'customer', label: 'Customer' }, { value: 'activity', label: 'Activity' }]);
    const mismatched = [];
  Object.keys(hop.DATA_SCHEMA).forEach((entity) => Object.keys(hop.DATA_SCHEMA[entity]).forEach((name) => {
    const invited = (allowed[entity] || []).indexOf(name) >= 0;
    const reason = hop.settingsDefaultsBlockReason(hop.DATA_SCHEMA[entity][name], name);
    if (invited !== (reason === '')) { mismatched.push(entity + '.' + name); }
  }));
  check(so, 'trường được mời đúng bằng trường bộ kiểm không chặn', mismatched, []);
  check(so, 'trường duy nhất (mã số thuế) không được mời: ngầm định cho mọi bản ghi mới là tạo trùng', [allowed.customer.indexOf('taxNumber'), hop.DATA_SCHEMA.customer.taxNumber.unique === true], [-1, true]);
  check(so, 'trường máy điền và có ngầm định tính toán không được mời; trường ngày, trường chọn tự do và trường FBM mang được mời (mọi kênh cùng danh sách)',
    [allowed.customer.indexOf('id'), allowed.customer.indexOf('recordStatus'), allowed.activity.indexOf('createdAt'), allowed.customer.indexOf('bidClosingDate') >= 0, allowed.activity.indexOf('workDate') >= 0, allowed.customer.indexOf('verifyStatus') >= 0, allowed.customer.indexOf('companyName') >= 0],
    [-1, -1, -1, true, true, true, true]);
  check(so, 'màn nhận loại dùng được theo thực thể và mốc ngày theo độ chi tiết', [defaults.kinds, defaults.dateTokens], [{ customer: ['fixed'], activity: ['fixed', 'recent'] }, { today: 'day', now: 'minute' }]);
}

function checkRead(so) {
  const box = buildBox({ core_ops: { LOG_TRACE: 'core', CELL_BUDGET: 600000, USER_NAME: 'Lan' }, core_data: { sort: [{ col: '@CUS_MA_KH', level: 'desc' }] }, core_columns: { customer: { '@CUS_RIENG': 'NUMBER' } }, defaults_sidebar: { items: { customer: { verifyStatus: { kind: 'fixed', value: 'Đã xác thực' } } } } });
  const read = box.hop.sidebarSettingsRead();
  check(so, 'đọc trả giá trị ở dạng màn sửa: số thành chuỗi, kiểu cột và sắp xếp thành danh sách dòng',
    [read.ok, read.values.core_ops, read.values.core_data, read.values.core_columns, read.corrupt],
    [true, { USER_NAME: 'Lan', LOG_TRACE: 'core', CELL_BUDGET: '600000' }, { sort: [{ sheet: 'customer', col: '@CUS_MA_KH', level: 'desc' }] }, { customer: [{ col: '@CUS_RIENG', type: 'NUMBER' }], activity: [] }, {}]);
  check(so, 'đọc trả tóm tắt từng phần do kiểu khai, lựa chọn hiện mã, ngầm định đếm theo sheet',
    [read.summaries.core_ops, read.summaries.core_data, read.summaries.core_columns, read.summaries.defaults_sidebar],
    ['Tên người dùng: Lan · Ghi log chi tiết: core · Trần số ô của tệp: 600000', 'Sắp xếp chung: 1 cấp', 'Customer: 1 cột', 'Customer: 1']);
  const empty = buildBox().hop.sidebarSettingsRead();
  check(so, 'phần chưa lưu: ngầm định là giá trị khởi đầu của kênh, tóm tắt không có gì thừa', [Object.keys(empty.values.defaults_sidebar.items.activity), empty.summaries.defaults_sidebar, empty.summaries.core_data], [['workDate', 'product', 'priority', 'dueAt'], 'Activity: 4', '']);

  // Khóa hỏng của một phần: cả màn vẫn đọc được các phần khác và phần hỏng có lời báo; đặt về mặc định chữa được.
  const broken = buildBox();
  broken.props['SETTINGS:core_ops'] = '{"LOG_TRACE":';
  const readBroken = broken.hop.sidebarSettingsRead();
  check(so, 'khóa hỏng chỉ làm hỏng phần đó, không làm hỏng cả màn',
    [Object.keys(readBroken.corrupt), Object.keys(readBroken.values)], [['core_ops'], ['core_data', 'core_columns', 'defaults_sidebar']]);
  check(so, 'khóa hỏng được ghi vào Log kèm tên phần', docLog(broken, { noi: '|' }).filter((row) => row.indexOf('sidebarSettingsRead') >= 0 && row.indexOf('core_ops') >= 0).length, 1);
  const reset = broken.hop.sidebarSettingsReset('core_ops');
  check(so, 'đặt về mặc định xóa khóa hỏng và trả giá trị chưa đặt kèm tóm tắt',
    [reset.ok, reset.section, reset.values.LOG_TRACE, reset.summary, broken.props['SETTINGS:core_ops']], [true, 'core_ops', 'off', '', undefined]);
  check(so, 'sau khi đặt lại, đọc không còn phần hỏng', Object.keys(broken.hop.sidebarSettingsRead().corrupt), []);
  checkThrows(so, 'đặt lại một phần không hiện trên màn thì ném', () => broken.hop.sidebarSettingsReset('khong_co'), 'khong_co');
}

function checkSave(so) {
  const box = buildBox();
  const hop = box.hop;
  const saved = hop.sidebarSettingsSave({
    core_ops: { CELL_BUDGET: '600.000', USER_NAME: ' Lan ' },
    core_data: { sort: [{ col: '@CUS_MA_KH', level: 'desc' }, { col: '@ACT_NGAY_LAM_VIEC', level: 'asc' }] },
    core_columns: { customer: [{ col: '@CUS_RIENG', type: 'number' }], activity: [{ col: '@ACT_RIENG', type: 'TEXT' }] },
    defaults_sidebar: { items: { customer: { verifyStatus: { kind: 'fixed', value: 'Đã xác thực' } } } }
  });
  check(so, 'lưu gói dòng: dòng kiểu cột và sắp xếp được GAS đọc, giá trị trả về ở dạng màn sửa kèm tóm tắt',
    [saved.ok, saved.values.core_ops.CELL_BUDGET, saved.values.core_ops.USER_NAME, saved.values.core_data, saved.values.core_columns, saved.values.defaults_sidebar, saved.summaries.core_columns],
    [true, '600000', 'Lan', { sort: [{ sheet: 'customer', col: '@CUS_MA_KH', level: 'desc' }, { sheet: 'activity', col: '@ACT_NGAY_LAM_VIEC', level: 'asc' }] }, { customer: [{ col: '@CUS_RIENG', type: 'NUMBER' }], activity: [{ col: '@ACT_RIENG', type: 'TEXT' }] }, { items: { customer: { verifyStatus: { kind: 'fixed', value: 'Đã xác thực' } } } }, 'Customer: 1 cột · Activity: 1 cột']);
  check(so, 'lưu không trả reload: Sidebar chưa áp cấu hình mới nên tín hiệu nạp lại phải tới qua lời hỏi nạp lại', 'reload' in saved, false);
  check(so, 'đọc lại ra đúng giá trị vừa lưu', hop.sidebarSettingsRead().values.core_data.sort.map((r) => r.col), ['@CUS_MA_KH', '@ACT_NGAY_LAM_VIEC']);

  const before = [box.props['SETTINGS:core_data'], box.props['SETTINGS:core_columns']];
  const badRows = hop.sidebarSettingsSave({ core_data: { sort: [{ col: '', level: 'asc' }] }, core_columns: { customer: [{ col: '', type: 'TEXT' }, { col: '@CUS_RIENG', type: 'NUMBER' }, { col: '@CUS_RIENG', type: 'TEXT' }] } });
  check(so, 'dòng thiếu cột hoặc lặp cột thì báo lỗi theo trường và không ghi gì',
    [badRows.ok, badRows.problems.map((p) => p.field).sort(), [box.props['SETTINGS:core_data'], box.props['SETTINGS:core_columns']]], [false, ['customer', 'sort'], before]);

  const badDefault = hop.sidebarSettingsSave({ defaults_sidebar: { items: { customer: { verifyStatus: { kind: 'fixed', value: 'Không có' }, id: { kind: 'fixed', value: 'KH1' } }, activity: { fbmSyncPermission: { kind: 'fixed', value: 'Cho phép' } } } } });
  check(so, 'ngầm định sai trả lỗi từng ô để màn tô đúng ô',
    [badDefault.ok, badDefault.problems[0].section, badDefault.problems[0].field, badDefault.problems[0].cells.map((c) => c.entity + '.' + c.field).sort()], [false, 'defaults_sidebar', 'items', ['customer.id', 'customer.verifyStatus']]);

  checkThrows(so, 'phần không hiện trên màn thì Sidebar không lưu được', () => hop.sidebarSettingsSave({ khong_co: { a: 1 } }), 'khong_co');
}

function run(so) {
  section('Kênh Sidebar của cổng cài đặt');
  let box;
  try { box = buildBox(); } catch (err) { return ghiLoiNap(so, 'nạp kênh Sidebar của cổng cài đặt', err); }
  checkTree(so, box.hop);
  checkSpec(so, box.hop);
  checkRead(so);
  checkSave(so);
  return so;
}

module.exports = { chay: run };
