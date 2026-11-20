/**
 * Ca kiểm của `client/screen/formScreen.html` — ba màn form. Tài liệu 04 Phần 8, tài liệu 03 Phần 9.
 *
 * Những chỗ hỏng-trong-im-lặng đáng kiểm nhất: tiêu đề suy sai nên form sửa đề chữ "Thêm"; ô kế tục không có dấu nên người dùng tưởng mình vừa gõ giá trị đó; form giao dịch thiếu bản ghi khách nên khối ghi chú trống trơn; ô chỉ-đọc lọt vào bộ thu thập rồi ghi đè dữ liệu hệ thống; nhóm thu gọn đóng che mất ô đang lỗi; và đóng form lồng thì rơi thẳng về màn xem thay vì về form dưới.
 */

const { catRuotScript, docTep } = require('../lib/load-gas');
const { stripComments } = require('../lib/strip-comments');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');
const { dungKhungForm, goO } = require('../lib/khung-form');

/** Mọi node của một cây (kể cả `header`, `body`, `footer`) có thỏa `loc` hay không, theo thứ tự duyệt. */
function duyet(nodes, ra) {
  (Array.isArray(nodes) ? nodes : [nodes]).forEach((n) => {
    if (!n || typeof n !== 'object') { return; }
    ra.push(n);
    if (Array.isArray(n.elements)) { duyet(n.elements, ra); }
  });
  return ra;
}
/** Các ô chỉ xem của một cây: nhãn của `Field` và chữ trong ô khóa (`readonly`, không `bind`), theo thứ tự trên màn. */
const oXem = (cay) => mocCay(cay).filter((n) => n.role === 'field' && n.elements && n.elements[0] && n.elements[0].role === 'input' && n.elements[0].readonly === true).map((n) => ({ label: n.label, value: n.elements[0].value, bind: n.elements[0].bind }));
const mocCay = (man) => duyet([].concat(man.header, man.body, man.footer), []);

/** Ngữ cảnh dựng cây với bản ghi và thông tin đồng bộ tùy chọn. */
function ngCanh(hop, entity, records, them) {
  return Object.assign({ entity: entity, records: records, carried: null, errors: null, sync: null, prefs: { formSystemOpen: false, formSyncOpen: false } }, them || {});
}

const SYNC = {
  labels: { fbmId: 'FBM ID', fbmCustomerCode: 'Mã khách FBM', fbmHash: 'Dấu vân FBM', syncStatus: 'Tình trạng đồng bộ', syncedAt: 'Đồng bộ lúc' },
  types: { fbmId: 'TEXT', fbmCustomerCode: 'TEXT', fbmHash: 'TEXT', syncStatus: 'TEXT', syncedAt: 'DATE' }, values: { fbmId: 'F-77', fbmCustomerCode: 'ALT001', fbmHash: 'abc', syncStatus: 'Đã đồng bộ', syncedAt: '2026-11-01 10:00' }
};

async function chay(so) {
  section('formScreen — tiêu đề suy từ bản ghi và cây Block dựng từ bản khai');

  let hop;
  try {
    hop = dungKhungForm();
  } catch (err) {
    return ghiLoiNap(so, 'nạp formScreen cùng bộ máy vẽ, bảng khai bố cục và bảng ngầm định thật', err);
  }

  const tieuDe = hop.UI_SCHEMA.customerForm.title;
  check(so, 'đang thêm ra "Thêm", đang sửa ra "Sửa" — tài liệu 04 Phần 8',
    [hop.screenFormTitle(tieuDe, true), hop.screenFormTitle(tieuDe, false)],
    ['Thêm Khách Hàng', 'Sửa Khách Hàng']);

  check(so, 'tiêu đề khai bằng chuỗi trần thì dùng nguyên, vì màn ghi chú luôn là sửa',
    hop.screenFormTitle(hop.UI_SCHEMA.noteForm.title, true), 'Ghi Chú Khách Hàng');

  checkThrows(so, 'khai thiếu một nửa của cặp add/edit thì hét lên chứ không vẽ ra tiêu đề `undefined`',
    () => hop.screenFormTitle({ add: 'Thêm' }, true), 'add');

  const khach = hop.Store.getCustomer('CUS-000001');
  const cayKhach = hop.screenFormTree(hop.UI_SCHEMA.customerForm, ngCanh(hop, 'customer', { customer: khach }), 'Sửa Khách Hàng');
  const [dau, cuoi] = cayKhach.header;
  check(so, 'header là hai nhóm: nhóm đầu giữ tiêu đề, nhóm cuối giữ hai nút Hủy, Lưu; nút có id theo hành động và chỉ nút Lưu là nút nhấn',
    [cayKhach.header.length, dau.className, dau.elements[0].text, cuoi.className, cuoi.elements.map((n) => [n.icon, n.tooltip, n.action, n.id, n.variant])],
    [2, hop.uiLayoutClass('headerGroupStart'), 'Sửa Khách Hàng', hop.uiLayoutClass('headerGroupEnd'), [['close', 'Hủy', 'cancelForm', 'header-cancelForm', 'normal'], ['check', 'Lưu', 'saveForm', 'header-saveForm', 'primary']]]);

  check(so, 'footer là một thanh đáy chung chứa nút chữ nhấn; thân là ba Card (thân, Trường hệ thống, Đồng bộ FBM)',
    [cayKhach.footer[0].className, cayKhach.footer[0].elements[0].label, cayKhach.footer[0].elements[0].variant, cayKhach.body.map((c) => c.role)],
    [hop.uiLayoutClass('footerBar'), 'LƯU DỮ LIỆU', 'primary', ['card', 'card', 'card']]);

  const nhapDuoc = mocCay(cayKhach).filter((n) => n.bind).map((n) => n.bind);
  check(so, 'chỉ ô nhập được mang `bind`: mã khách, ngày nhập liệu và tình trạng bản ghi là chỉ-đọc nên không có ô gắn kho',
    [nhapDuoc.indexOf('customer.id'), nhapDuoc.indexOf('customer.createdAt'), nhapDuoc.indexOf('customer.recordStatus'), nhapDuoc.indexOf('customer.companyName') >= 0, nhapDuoc.indexOf('customer.fbmSyncPermission')],
    [-1, -1, -1, true, -1]);

  check(so, 'bộ thu thập lúc lưu lấy đúng tập ô nhập được của thân form, không có trường chỉ-đọc và không có cột đồng bộ',
    hop.screenFormFields(hop.UI_SCHEMA.customerForm),
    ['companyName', 'taxNumber', 'contactPerson', 'phone', 'product', 'customerGroup', 'note', 'email', 'website', 'address', 'province', 'parentCompanyName', 'searchAliases', 'bidClosingDate', 'verifyStatus', 'leadSource', 'fbmSyncPermission']);

  check(so, 'nhóm thu gọn đóng thì không vẽ phần ruột: chỉ còn một hàng tiêu đề nhóm với một nút bấm',
    [cayKhach.body[1].elements[0].elements.length, cayKhach.body[2].elements[0].elements.length, mocCay({ header: [], body: [cayKhach.body[1]], footer: [] }).filter((n) => n.action === 'toggleFormGroup').map((n) => [n.pick, n.icon])],
    [1, 1, [['formSystemOpen', 'chevron']]]);

  const treMo = ngCanh(hop, 'customer', { customer: khach }, { prefs: { formSystemOpen: true, formSyncOpen: true }, sync: SYNC });
  const cayMo = hop.screenFormTree(hop.UI_SCHEMA.customerForm, treMo, 'Sửa Khách Hàng');
  const xemMo = oXem(cayMo), giaTriMo = xemMo.map((o) => o.value), nhanMo = xemMo.map((o) => o.label);
  check(so, 'nhóm mở: Trường hệ thống hiện mã, ngày nhập liệu, tình trạng; Đồng bộ FBM hiện các cột đồng bộ, FBM ID và dấu vân, đều là ô chỉ xem cùng khung với ô nhập',
    [nhanMo.indexOf('Mã khách FBM') >= 0, giaTriMo.indexOf('Đang dùng') >= 0, giaTriMo.indexOf('ALT001') >= 0, giaTriMo.indexOf('F-77') >= 0, giaTriMo.indexOf('abc') >= 0, xemMo.every((o) => !o.bind)],
    [true, true, true, true, true, true]);
  check(so, 'FBM ID và dấu vân đứng cuối nhóm Đồng bộ FBM, sau các cột đồng bộ, không còn dạng chữ mờ riêng',
    [giaTriMo.indexOf('F-77') > giaTriMo.indexOf('ALT001'), giaTriMo.indexOf('abc') > giaTriMo.indexOf('F-77'), mocCay(cayMo).filter((n) => n.role === 'text' && /^FBM ID: /.test(n.text)).length], [true, true, 0]);
  check(so, '"Cho phép đồng bộ FBM" là ô sửa được trong nhóm Đồng bộ FBM, còn cột đồng bộ không có ô nhập nào',
    [mocCay({ header: [], body: [cayMo.body[2]], footer: [] }).filter((n) => n.bind).map((n) => n.bind)], [['customer.fbmSyncPermission']]);

  const cayChuaCoSync = hop.screenFormTree(hop.UI_SCHEMA.customerForm, ngCanh(hop, 'customer', { customer: khach }, { prefs: { formSystemOpen: true, formSyncOpen: true } }), 'Thêm Khách Hàng');
  check(so, 'chưa có thông tin đồng bộ (form thêm, hoặc chưa đọc xong) thì bỏ hẳn ô đồng bộ, không vẽ ô rỗng như thể chưa đồng bộ',
    mocCay(cayChuaCoSync).filter((n) => n.text !== undefined).map((n) => n.text).filter((t) => /FBM/.test(t)), []);

  const cayLoi = hop.screenFormTree(hop.UI_SCHEMA.customerForm, ngCanh(hop, 'customer', { customer: khach }, { errors: { 'customer.fbmSyncPermission': 'Chọn một giá trị.' } }), 'Sửa Khách Hàng');
  check(so, 'nhóm thu gọn có ô đang lỗi thì tự mở dù núm Prefs đang đóng, để lỗi không nằm sau một dòng đã đóng',
    [mocCay({ header: [], body: [cayLoi.body[2]], footer: [] }).filter((n) => n.bind).map((n) => n.bind), mocCay({ header: [], body: [cayLoi.body[1]], footer: [] }).filter((n) => n.bind).length],
    [['customer.fbmSyncPermission'], 0]);

  const nutNhom = (cay) => mocCay(cay).filter((n) => n.action === 'toggleFormGroup');
  check(so, 'nhóm bị ép mở vì có ô lỗi thì nút tiêu đề tắt và có chú thích, không đổi núm; nhóm không lỗi thì nút bấm được',
    [nutNhom(cayLoi).map((n) => [n.disabled, !!n.tooltip]), nutNhom(cayLoi).length],
    [[[false, false], [true, true]], 2]);
  const ngayDongBo = oXem(hop.screenFormTree(hop.UI_SCHEMA.customerForm, ngCanh(hop, 'customer', { customer: khach }, { prefs: { formSystemOpen: true, formSyncOpen: true }, sync: SYNC }), 'Sửa Khách Hàng')).map((o) => o.value);
  check(so, 'ô đồng bộ đi qua cùng hàm chữ với ô hiển thị: Đồng bộ lúc theo nếp người Việt, tình trạng bản ghi theo `optionLabels` của trường',
    [ngayDongBo.indexOf(hop.valueTextDate(SYNC.values.syncedAt)) >= 0 && hop.valueTextDate(SYNC.values.syncedAt) !== SYNC.values.syncedAt, ngayDongBo.indexOf('Đang dùng') >= 0], [true, true]);
  const nhapTone = (record, carried) => hop.screenFormTree(hop.UI_SCHEMA.activityForm, ngCanh(hop, 'activity', { activity: record, customer: khach }, { carried: carried }), 'Thêm Giao Dịch');
  const toneCua = (cay, bind) => mocCay(cay).filter((n) => n.bind === bind).map((n) => n.tone)[0];
  const cayKeTuc = nhapTone({ id: 'ACT-1', customerId: 'CUS-000001' }, ['priority']);
  check(so, 'ô nằm trong danh sách kế tục có tông `carried`, ô khác thì `normal`',
    [toneCua(cayKeTuc, 'activity.priority'), toneCua(cayKeTuc, 'activity.workDate')], ['carried', 'normal']);
  const cayKeTucNote = nhapTone({ id: 'ACT-1', customerId: 'CUS-000001' }, ['note']);
  check(so, 'danh sách kế tục là tên trường của thực thể màn: `customer.note` trên form giao dịch không ăn dấu dù tên trùng',
    mocCay(cayKeTucNote).filter((n) => n.tone === 'carried').length, 0);

  const ghiChu = mocCay(cayKeTuc).filter((n) => n.action === 'openNoteForm');
  check(so, 'ghi chú khách trên form giao dịch là khối có cây bút mở form ghi chú, không phải ô nhập',
    [ghiChu.length, ghiChu[0].icon, mocCay(cayKeTuc).filter((n) => n.bind === 'customer.note').length], [1, 'pencil', 0]);

  const cayGiaoDich = hop.screenFormTree(hop.UI_SCHEMA.activityForm, ngCanh(hop, 'activity', { activity: { id: 'ACT-1', customerId: 'CUS-000001' }, customer: khach }, { prefs: { formSystemOpen: true, formSyncOpen: true }, sync: SYNC }), 'Sửa Giao Dịch');
  const nhanGd = oXem(cayGiaoDich).map((o) => o.label);
  check(so, 'form giao dịch: mã khách nằm trong Trường hệ thống, "Người tạo trên FBM" nằm trong Đồng bộ FBM, đều là ô chỉ xem',
    [nhanGd.indexOf('Mã khách') >= 0, nhanGd.indexOf('Người tạo trên FBM') >= 0, mocCay(cayGiaoDich).filter((n) => n.bind === 'activity.customerId' || n.bind === 'activity.enteredBy').length], [true, true, 0]);

  // Lỗi khai bản khai: chặn ở bộ dựng chứ không vẽ ra màn sai.
  const decl = (rows, entity) => ({ entity: entity || 'customer', header: hop.UI_FORM_HEADER, body: [{ rows: rows }], footer: [] });
  const dung = (d) => hop.screenFormTree(d, ngCanh(hop, d.entity, { customer: khach, activity: {} }), 'x');
  checkThrows(so, 'ô khai khóa lạ thì bị chặn', () => dung(decl([[{ field: 'note', mau: 'do' }]])), 'khóa `mau`');
  checkThrows(so, 'ô khai hình thức (lớp, kiểu dáng) thì bị chặn', () => dung(decl([[{ field: 'note', className: 'x' }]])), 'presentation');
  checkThrows(so, 'ô nhập được của thực thể khác thì bị chặn, vì một lượt lưu chỉ ghi một thực thể', () => dung(decl([['customer.phone']], 'activity')), 'thực thể khác');
  const hangTron = oXem(dung(decl([['companyName', 'id']])));
  check(so, 'hàng trộn ô nhập với ô chỉ xem là hợp lệ: cùng một khung, chỉ ô nhập mang `bind`', [hangTron.length, hangTron[0].bind], [1, null]);
  checkThrows(so, 'hàng trộn ô ghi chú với ô khác thì bị chặn', () => dung(decl([['workDate', { field: 'customer.note', readonly: true, action: 'openNoteForm' }]], 'activity')), 'trộn ô ghi chú');
  checkThrows(so, '`fold` ngoài danh sách núm nhóm của form thì bị chặn', () => dung({ entity: 'customer', header: hop.UI_FORM_HEADER, body: [{ group: 'X', fold: 'followSelection', rows: [['id']] }], footer: [] }), 'núm nhóm');
  checkThrows(so, 'ô đồng bộ gọi tên trường không có trong thông tin đồng bộ thì bị chặn', () => hop.screenFormTree({ entity: 'customer', header: hop.UI_FORM_HEADER, body: [{ rows: [[{ sync: 'khongCo' }]] }], footer: [] }, ngCanh(hop, 'customer', { customer: khach }, { sync: SYNC }), 'x'), 'khongCo');

  section('formScreen — form sửa khách: bốn vùng, cây bút và ô nhập đầu tiên');

  const els = hop.document._els;
  const lenh = [];
  hop.fbmSyncCommand = (ten, payload) => { lenh.push([ten, payload.entity, payload.id]); return Promise.resolve({ ok: true, found: true, labels: SYNC.labels, types: SYNC.types, values: SYNC.values }); };
  const raSua = hop.screenFormOpen('customerForm', hop.Store.getCustomer('CUS-000001'));

  check(so, 'form sửa khách: tiêu đề "Sửa", ô tên khách đổ sẵn giá trị, chân màn có nút lưu, khối thông tin chung ẩn vì form đã hiện khách',
    [els['sidebar-header'].innerHTML.indexOf('Sửa Khách Hàng') > 0,
      els['sidebar-body'].innerHTML.indexOf('Công ty Thép Hòa Phát') > 0,
      els['sidebar-footer'].innerHTML.indexOf('LƯU DỮ LIỆU') > 0,
      els['sidebar-info'].hidden, els['sidebar-footer'].hidden],
    [true, true, true, true, false]);

  const headerHtml = els['sidebar-header'].innerHTML;
  const nhomCuoi = headerHtml.slice(headerHtml.indexOf('shin-title'));
  const netVe = (ten) => /d="([^"]+)"/.exec(hop.ICON_PATHS[ten])[1];
  check(so, 'đi từ màn xem sang form sửa, header chỉ còn tiêu đề, dấu ✕ (Hủy) rồi dấu ✓ (Lưu), không còn nét vẽ bút của nút Sửa',
    [headerHtml.indexOf('Sửa Khách Hàng') < headerHtml.indexOf('data-action="cancelForm"'),
      headerHtml.indexOf('data-action="cancelForm"') < headerHtml.indexOf('data-action="saveForm"'),
      nhomCuoi.indexOf(netVe('close')) > 0, nhomCuoi.indexOf(netVe('check')) > 0, nhomCuoi.indexOf(netVe('pencil')) < 0],
    [true, true, true, true, true]);

  check(so, 'nút header có id theo hành động, để bộ so khớp không tái dùng nút Sửa của màn xem làm nút Hủy',
    [headerHtml.indexOf('id="header-cancelForm"') > 0, headerHtml.indexOf('id="header-saveForm"') > 0], [true, true]);

  check(so, 'ô nhập đầu tiên bỏ qua trường mà DATA_SCHEMA khóa: con trỏ về tên khách',
    raSua.focusId, 'shin-f-customer-companyName');

  check(so, 'mã khách không có ô nhập trong DOM: nó là chữ hiển thị, không mang data-field nên bộ thu thập không thể đọc nó',
    [els['sidebar-body'].innerHTML.indexOf('data-field="customer.id"'), els['sidebar-body'].innerHTML.indexOf('data-field="customer.companyName"') > 0], [-1, true]);

  check(so, 'nhóm Trường hệ thống và Đồng bộ FBM mặc định đóng: thân chỉ có tiêu đề nhóm, không có chữ của phần ruột',
    [els['sidebar-body'].innerHTML.indexOf('Trường hệ thống') > 0, els['sidebar-body'].innerHTML.indexOf('Đồng bộ FBM') > 0, els['sidebar-body'].innerHTML.indexOf('Ngày nhập liệu'), els['sidebar-body'].innerHTML.indexOf('data-action="toggleFormGroup"') > 0],
    [true, true, -1, true]);

  check(so, 'mở form sửa khách thì gọi GAS đọc cột đồng bộ đúng một lần, theo mã bản ghi', lenh, [['record_sync_info', 'customer', 'CUS-000001']]);
  await Promise.resolve(); await Promise.resolve();
  check(so, 'câu trả lời về thì form được vẽ lại với thông tin đồng bộ trong kho của chính khung đó',
    [hop.screenStateTop().ui.syncInfo.values.fbmCustomerCode], ['ALT001']);

  hop.prefsSet('formSyncOpen', true);
  hop.screenFormRender();
  check(so, 'núm Prefs mở nhóm thì phần ruột hiện: cột đồng bộ đổ từ thông tin GAS thành ô chỉ xem',
    [els['sidebar-body'].innerHTML.indexOf('value="ALT001"') > 0, els['sidebar-body'].innerHTML.indexOf('value="F-77"') > 0, els['sidebar-body'].innerHTML.indexOf('data-field="customer.fbmSyncPermission"') > 0], [true, true, true]);
  hop.prefsReset();

  hop.screenStateGoView();
  lenh.length = 0;
  hop.screenFormOpenNew('customerForm');
  check(so, 'form thêm khách không gọi GAS đọc cột đồng bộ: chưa có dòng nào để đọc', lenh, []);

  hop.screenStateGoView();
  lenh.length = 0;
  hop.screenFormOpen('noteForm', hop.Store.getCustomer('CUS-000001'));
  check(so, 'form ghi chú không có ô đồng bộ nên cũng không gọi GAS', lenh, []);

  section('formScreen — thông tin đồng bộ về muộn hoặc lỗi');

  hop.screenStateGoView();
  let giaiPhong;
  hop.fbmSyncCommand = () => new Promise((resolve) => { giaiPhong = resolve; });
  hop.screenFormOpen('customerForm', hop.Store.getCustomer('CUS-000001'));
  const khungSua = hop.screenStateTop();
  hop.screenFormOpen('noteForm', hop.Store.getCustomer('CUS-000001'));
  giaiPhong({ ok: true, found: true, labels: SYNC.labels, types: SYNC.types, values: SYNC.values });
  await Promise.resolve(); await Promise.resolve();
  check(so, 'câu trả lời về khi form khác đã phủ lên thì chỉ ghi vào khung của nó, không vẽ đè màn đang hiện',
    [khungSua.ui.syncInfo.values.fbmId, hop.screenStateTop().screen, hop.document._els['sidebar-header'].innerHTML.indexOf('Ghi Chú Khách Hàng') > 0], ['F-77', 'noteForm', true]);

  hop.screenStateGoView();
  const loi = [];
  hop.errorReport = (err, tuyChon) => { loi.push([err.message, tuyChon.key]); return Promise.resolve(); };
  hop.fbmSyncCommand = () => Promise.reject(new Error('GAS hỏng'));
  hop.screenFormOpen('customerForm', hop.Store.getCustomer('CUS-000001'));
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  check(so, 'đọc cột đồng bộ lỗi thì đi qua errorReport, không nuốt lặng lẽ và không vẽ ô đồng bộ giả', [loi, hop.screenStateTop().ui.syncInfo], [[['GAS hỏng', 'formSyncInfo']], undefined]);
  hop.errorReport = (err) => { throw err; };

  section('formScreen — form giao dịch: bản ghi khách đi kèm và dấu ô kế tục');

  hop.screenStateGoView();
  hop.fbmSyncCommand = () => Promise.resolve({ ok: true, found: true, labels: { fbmId: 'FBM ID', fbmCustomerCode: 'Mã khách FBM', fbmHash: 'Dấu vân FBM', syncStatus: 'Tình trạng đồng bộ', syncedAt: 'Đồng bộ lúc' }, types: { fbmId: 'TEXT', fbmCustomerCode: 'TEXT', fbmHash: 'TEXT', syncStatus: 'TEXT', syncedAt: 'DATE' }, values: { fbmId: 'F1', fbmCustomerCode: 'ALT001', fbmHash: 'h', syncStatus: 'Đã đồng bộ', syncedAt: '2026-11-01 10:00' } });
  const raMoi = hop.screenFormOpenNew('activityForm', { customerId: 'CUS-000001' });
  const top = hop.screenStateTop();

  check(so, 'thêm giao dịch: hai trường kế tục nhận giá trị của lần làm việc gần nhất và được ghi vào danh sách kế tục',
    [top.record.priority, top.record.dueAt, top.carried.slice().sort(), hop.screenStateFormCarried().length],
    ['Cao', '2026-09-10 09:00', ['dueAt', 'priority'], 2]);

  check(so, 'engine đánh dấu đúng hai ô kế tục bằng lớp riêng, việc đánh dấu là của danh mục chứ không của tệp màn',
    [/class="[^"]*is-carried[^"]*"[^>]*data-field="activity.priority"|data-field="activity.priority"[^>]*class="[^"]*is-carried/.test(els['sidebar-body'].innerHTML),
      /data-field="activity.workDate"[^>]*class="[^"]*is-carried/.test(els['sidebar-body'].innerHTML)],
    [true, false]);

  check(so, 'form giao dịch được cấp thêm bản ghi khách: khối ghi chú đổ đúng ghi chú của khách, và khối thông tin chung hiện tên khách',
    [els['sidebar-body'].innerHTML.indexOf('Khách quen, gọi buổi sáng') > 0,
      els['sidebar-info'].innerHTML.indexOf('Công ty Thép Hòa Phát') > 0,
      els['sidebar-info'].hidden],
    [true, true, false]);

  check(so, 'mã giao dịch chỉ là mã xem trước từ bộ đếm, và tiêu đề vẫn là "Thêm" dù mã đã có chữ — đọc `record.id` để suy tiêu đề là sai ở đúng chỗ này',
    [top.record.id, raMoi.focusId, els['sidebar-header'].innerHTML.indexOf('Thêm Giao Dịch') > 0],
    ['ACT-000035', 'shin-f-activity-workDate', true]);

  section('formScreen — mở lồng rồi đóng từng lớp');

  goO(hop, 'activity.content', 'Đang gõ dở');
  hop.screenFormOpen('noteForm', hop.Store.getCustomer('CUS-000001'));

  check(so, 'form ghi chú mở lồng lên form giao dịch: ngăn xếp hai lớp, ô ghi chú là textarea cao',
    [hop.ScreenState.formStack.length, hop.ScreenState.screen,
      els['sidebar-header'].innerHTML.indexOf('Ghi Chú Khách Hàng') > 0,
      /<textarea[^>]*is-tall/.test(els['sidebar-body'].innerHTML)],
    [2, 'noteForm', true, true]);

  const veGiaoDich = hop.screenFormClose();
  check(so, 'đóng form lồng thì về form dưới cùng bản nháp của chính nó, không rơi thẳng về màn xem',
    [hop.ScreenState.screen, els['sidebar-header'].innerHTML.indexOf('Thêm Giao Dịch') > 0,
      els['sidebar-body'].innerHTML.indexOf('Đang gõ dở') > 0, veGiaoDich.focusId],
    ['activityForm', true, true, 'shin-f-activity-workDate']);

  hop.screenFormClose();
  check(so, 'đóng lớp cuối thì về màn xem: ngăn xếp rỗng, thân màn lại là hai card của màn xem',
    [hop.ScreenState.formStack.length, hop.ScreenState.screen,
      els['sidebar-body'].innerHTML.indexOf('LỊCH SỬ LÀM VIỆC') > 0],
    [0, 'view', true]);

  checkThrows(so, 'đang ở màn xem mà gọi vẽ form thì hét lên, vì không có form nào để vẽ',
    () => hop.screenFormRender(), 'Không có form nào');

  checkThrows(so, 'tên màn không có trong UI_SCHEMA thì hét ngay kèm ba tên đúng',
    () => hop.screenFormOpen('customerFrm', {}), 'customerForm');

  check(so, 'tệp màn không tự chạm DOM và không tự gọi máy chủ — mọi đường vẽ đi qua engine, `[RÀNG BUỘC CỨNG]` tài liệu 04 Phần 6',
    /google\.script|document\./.test(stripComments(catRuotScript(docTep('client/screen/formScreen.html'), 'formScreen'))), false);

  check(so, 'tệp màn không chứa tên lớp CSS hay khối style: hình thức do bảng danh mục quyết',
    [/shin-[a-z]/.test(stripComments(catRuotScript(docTep('client/screen/formScreen.html'), 'formScreen'))), /<style/.test(docTep('client/screen/formScreen.html'))], [false, false]);
}

module.exports = { chay };
