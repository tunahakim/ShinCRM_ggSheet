/**
 * Ca kiểm cho kênh Sidebar của cổng cài đặt (`server/settings/SettingsScreen.js`): khai tĩnh cho màn Cài đặt, đọc, lưu một gói, đặt về mặc định.
 *
 * Chỗ hỏng âm thầm được kiểm kỹ: màn không được mời trường mà bộ kiểm sẽ từ chối (một luật chặn cho cả hai), chữ kiểu cột và sắp xếp phải được đọc ở GAS chứ không ở Sidebar, khóa hỏng của một phần không làm hỏng cả màn, và lưu không được báo "đã thấy bản mới" thay Sidebar.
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

function checkSpec(so, hop) {
  const spec = hop.settingsScreenSpec();
  check(so, 'màn chỉ hiện các phần khai screen: true', spec.sections.map((s) => s.name), ['core_ops', 'core_data', 'defaults_sidebar']);
  check(so, 'khai tĩnh đi được qua JSON (kênh SIDEBAR_SERVER_DATA)', JSON.parse(JSON.stringify(spec)), spec);
  check(so, 'khai tĩnh có trong bảng nhà cung cấp dữ liệu Sidebar', typeof hop.SIDEBAR_SERVER_DATA_PROVIDERS.settings, 'function');
  const ops = spec.sections[0].fields.map((f) => [f.name, f.kind]);
  check(so, 'trường của phần Vận hành theo thứ tự khai', ops, [['LOG_TRACE', 'select'], ['CELL_BUDGET', 'number'], ['USER_NAME', 'text']]);
  const trace = spec.sections[0].fields[0];
  check(so, 'ô chọn mang lựa chọn và nhãn lấy từ bảng khai', [trace.options.indexOf('all') >= 0, trace.label, trace.hint.length > 0], [true, 'Ghi log chi tiết', true]);

  // Một luật chặn cho cả bộ kiểm lẫn danh sách mời: trường nào được mời thì lý do chặn rỗng, ngược lại thì có lý do.
  const allowed = spec.sections[2].fields[0].allowed;
  const field = hop.coreSettingsSections()[2].fields.values;
  const mismatched = [];
  Object.keys(hop.DATA_SCHEMA).forEach((entity) => Object.keys(hop.DATA_SCHEMA[entity]).forEach((name) => {
    const invited = (allowed[entity] || []).indexOf(name) >= 0;
    const reason = hop.settingsDefaultsBlockReason(hop.DATA_SCHEMA[entity][name], name, field.entities ? field.entities[entity] || [] : null);
    if (invited !== (reason === '')) { mismatched.push(entity + '.' + name); }
  }));
  check(so, 'trường được mời đúng bằng trường bộ kiểm không chặn', mismatched, []);
  check(so, 'trường duy nhất (mã số thuế) không được mời: ngầm định cho mọi bản ghi mới là tạo trùng', [allowed.customer.indexOf('taxNumber'), hop.DATA_SCHEMA.customer.taxNumber.unique === true], [-1, true]);
  check(so, 'trường máy điền, ngày và có ngầm định tính toán không được mời; trường chọn tự do được mời',
    [allowed.customer.indexOf('id'), allowed.customer.indexOf('bidClosingDate'), allowed.customer.indexOf('recordStatus'), allowed.customer.indexOf('verifyStatus') >= 0, allowed.customer.indexOf('fbmSyncPermission') >= 0, allowed.activity.indexOf('fbmSyncPermission') >= 0],
    [-1, -1, -1, true, true, true]);
}

function checkRead(so) {
  const box = buildBox({ core_ops: { LOG_TRACE: 'core', CELL_BUDGET: 600000 }, core_data: { columnTypes: { '@CUS_RIENG': 'NUMBER' }, sort: [{ col: '@CUS_MA_KH', level: 'desc' }] } });
  const read = box.hop.sidebarSettingsRead();
  check(so, 'đọc trả giá trị đang lưu ở dạng ô nhập: số thành chuỗi, kiểu cột và sắp xếp thành chữ nhiều dòng',
    [read.ok, read.values.core_ops, read.values.core_data, read.corrupt],
    [true, { LOG_TRACE: 'core', CELL_BUDGET: '600000', USER_NAME: '' }, { columnTypes: '@CUS_RIENG = NUMBER', sort: '@CUS_MA_KH desc' }, {}]);
  check(so, 'phần chưa lưu đọc ra ngầm định trống', read.values.defaults_sidebar, { values: {} });

  // Khóa hỏng của một phần: cả màn vẫn đọc được các phần khác và phần hỏng có lời báo; đặt về mặc định chữa được.
  const broken = buildBox();
  broken.props['SETTINGS:core_ops'] = '{"LOG_TRACE":';
  const readBroken = broken.hop.sidebarSettingsRead();
  check(so, 'khóa hỏng chỉ làm hỏng phần đó, không làm hỏng cả màn',
    [Object.keys(readBroken.corrupt), Object.keys(readBroken.values)], [['core_ops'], ['core_data', 'defaults_sidebar']]);
  check(so, 'khóa hỏng được ghi vào Log kèm tên phần', docLog(broken, { noi: '|' }).filter((row) => row.indexOf('sidebarSettingsRead') >= 0 && row.indexOf('core_ops') >= 0).length, 1);
  const reset = broken.hop.sidebarSettingsReset('core_ops');
  check(so, 'đặt về mặc định xóa khóa hỏng và trả giá trị chưa đặt',
    [reset.ok, reset.section, reset.values.LOG_TRACE, broken.props['SETTINGS:core_ops']], [true, 'core_ops', 'off', undefined]);
  check(so, 'sau khi đặt lại, đọc không còn phần hỏng', Object.keys(broken.hop.sidebarSettingsRead().corrupt), []);
  checkThrows(so, 'đặt lại một phần không hiện trên màn thì ném', () => broken.hop.sidebarSettingsReset('khong_co'), 'khong_co');
}

function checkSave(so) {
  const box = buildBox();
  const hop = box.hop;
  const saved = hop.sidebarSettingsSave({
    core_ops: { CELL_BUDGET: '600.000', USER_NAME: ' Lan ' },
    core_data: { columnTypes: '@CUS_RIENG = number\n@ACT_RIENG: TEXT', sort: '@CUS_MA_KH desc\n@ACT_NGAY asc' },
    defaults_sidebar: { values: { customer: { verifyStatus: 'Đã xác thực', note: '' } } }
  });
  check(so, 'lưu gói chữ: chữ kiểu cột và sắp xếp được GAS đọc, giá trị trả về ở dạng ô nhập',
    [saved.ok, saved.values.core_ops.CELL_BUDGET, saved.values.core_ops.USER_NAME, saved.values.core_data, saved.values.defaults_sidebar],
    [true, '600000', 'Lan', { columnTypes: '@CUS_RIENG = NUMBER\n@ACT_RIENG = TEXT', sort: '@CUS_MA_KH desc\n@ACT_NGAY asc' }, { values: { customer: { verifyStatus: 'Đã xác thực' } } }]);
  check(so, 'lưu không trả reload: Sidebar chưa áp cấu hình mới nên tín hiệu nạp lại phải tới qua lời hỏi nạp lại', 'reload' in saved, false);
  check(so, 'đọc lại ra đúng giá trị vừa lưu', hop.sidebarSettingsRead().values.core_data.sort, '@CUS_MA_KH desc\n@ACT_NGAY asc');

  const before = box.props['SETTINGS:core_data'];
  const badText = hop.sidebarSettingsSave({ core_data: { columnTypes: 'sai dong\n@CUS_RIENG = NUMBER\n@CUS_RIENG = TEXT', sort: '@CUS_MA_KH' } });
  check(so, 'chữ sai dòng thì báo lỗi theo trường và không ghi gì',
    [badText.ok, badText.problems.map((p) => p.field).sort(), box.props['SETTINGS:core_data'] === before], [false, ['columnTypes', 'sort'], true]);

  const badDefault = hop.sidebarSettingsSave({ defaults_sidebar: { values: { customer: { verifyStatus: 'Không có', id: 'KH1' }, activity: { fbmSyncPermission: 'Cho phép' } } } });
  check(so, 'ngầm định sai trả lỗi từng ô để màn tô đúng ô',
    [badDefault.ok, badDefault.problems[0].section, badDefault.problems[0].field, badDefault.problems[0].cells.map((c) => c.entity + '.' + c.field).sort()], [false, 'defaults_sidebar', 'values', ['customer.id', 'customer.verifyStatus']]);

  checkThrows(so, 'phần không hiện trên màn thì Sidebar không lưu được', () => hop.sidebarSettingsSave({ khong_co: { a: 1 } }), 'khong_co');
}

function run(so) {
  section('Kênh Sidebar của cổng cài đặt');
  let box;
  try { box = buildBox(); } catch (err) { return ghiLoiNap(so, 'nạp kênh Sidebar của cổng cài đặt', err); }
  checkSpec(so, box.hop);
  checkRead(so);
  checkSave(so);
  return so;
}

module.exports = { chay: run };
