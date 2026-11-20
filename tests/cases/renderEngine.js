/**
 * Ca kiểm của `client/ui/renderEngine.html` — nửa dựng chuỗi HTML của bộ máy vẽ. Tài liệu 04 Phần 5, 6, 9.
 *
 * Kiểm được offline vì engine cố ý tách hai nửa: nửa dựng chuỗi không chạm DOM, nửa gán thì chỉ có ba hàm. Bốn thứ đáng kiểm nhất, và cả bốn đều là loại hỏng-trong-im-lặng: ký tự đặc biệt trong tên công ty, `spatialConfig` khai rồi mà bố cục không đổi, `data-field` thiếu đường dẫn đầy đủ nên bộ thu thập lúc lưu bỏ sót ô, và luật chỉ-đọc bị dòng `UI_SCHEMA` mở khóa.
 */

const { taoHopCat } = require('../lib/load-gas');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { dungHop } = require('../lib/dung-hop');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');
const { khungGia } = require('../lib/khung-gia');

function chay(so) {
  section('renderEngine — thoát ký tự và spatialConfig thành style');

  let hop;
  try {
    hop = napTheoSidebar(['client/ram/screenState.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/screenBuild.html', 'client/ui/icons.html',
      'client/util/valueText.html', 'client/schema/schemaAccess.html', 'client/ui/renderEngine.html']);
    hop.Schema = hop.buildSchema(dungHop().hop.DATA_SCHEMA);
  } catch (err) {
    return ghiLoiNap(so, 'nạp renderEngine cùng bảng khai trường thật', err);
  }

  const kg = hop.renderSpatialStyle;
  // Lớp vỏ và bố cục lấy từ bảng đăng ký; giá trị của bảng kiểm ở uiBuilder.js, ở đây chỉ kiểm bộ vẽ dùng đúng bảng.
  const L = (ten) => hop.uiCatalogLayoutClasses(ten).join(' ');

  // Cửa ghi DOM so khớp: ba thứ phải được giữ nguyên qua lượt vẽ lại.
  const goiLai = hop.RENDER_MORPH_CALLBACKS;
  const nutMo = { hasAttribute: () => false, classList: { contains: () => false } };
  const oNgoaiKho = { hasAttribute: (ten) => ten === 'data-outside-store', classList: { contains: () => false } };
  const danhSach = { classList: { contains: (ten) => ten === 'shin-popup-list' } };
  check(so, 'so khớp DOM: danh sách thả xuống đang mở, aria-expanded và chữ gõ của ô ngoài kho không bị ghi đè',
    [goiLai.beforeNodeMorphed(danhSach), goiLai.beforeNodeMorphed(nutMo), goiLai.beforeAttributeUpdated('aria-expanded', nutMo), goiLai.beforeAttributeUpdated('value', oNgoaiKho), goiLai.beforeAttributeUpdated('value', nutMo), goiLai.beforeAttributeUpdated('placeholder', oNgoaiKho)],
    [false, true, false, false, true, true]);
  check(so, 'ô mật khẩu đang mở mang dấu ngoài kho, ô mật khẩu khóa và ô chữ thường thì không',
    [hop.renderNode(hop.Input({ id: 'p', inputType: 'password' }), {}), hop.renderNode(hop.Input({ id: 'p', inputType: 'password', disabled: true }), {}), hop.renderNode(hop.Input({ id: 't', inputType: 'text' }), {})].map((html) => html.indexOf('data-outside-store') >= 0),
    [true, false, false]);

  check(so, 'năm ký tự phá HTML đều bị thoát',
    hop.renderEscape('Cty "A" & <b>\'x\'</b>'), 'Cty &quot;A&quot; &amp; &lt;b&gt;&#39;x&#39;&lt;/b&gt;');

  check(so, 'thuộc tính rỗng thì không sinh ra, để `data-field=""` không lừa được bộ thu thập',
    [hop.renderAttr('data-field', ''), hop.renderAttr('data-field', null), hop.renderAttr('id', 'a"b')],
    ['', '', ' id="a&quot;b"']);

  check(so, 'khai rỗng thì không sinh style, vì mặc định đã nói một lần ở components.html', kg({}), '');
  check(so, 'width là số hiểu là px, là chuỗi thì giữ nguyên đơn vị',
    [kg({ width: 120 }), kg({ width: '70%' })],
    ['flex: 0 0 120px; max-width: 120px', 'flex: 0 0 70%; max-width: 70%']);
  check(so, 'width "auto" là chia đều phần dư nên không sinh style', kg({ width: 'auto' }), '');

  // Tài liệu 04 Phần 5 ghi đơn vị là px, còn card ghi chú của màn `view` khai trần bằng token `var(--shin-read-max-height)`
  // — nên cả ba dạng phải đi được, và dạng token phải đi qua **nguyên văn** chứ không bị dán thêm `px`.
  check(so, 'maxHeight nhận số, chuỗi px và cả token CSS, rồi sinh ra vùng cuộn được',
    [kg({ maxHeight: 160 }), kg({ maxHeight: '160px' }), kg({ maxHeight: 'var(--shin-read-max-height)' })],
    ['max-height: 160px; overflow-y: auto', 'max-height: 160px; overflow-y: auto',
      'max-height: var(--shin-read-max-height); overflow-y: auto']);

  check(so, 'overflow "scroll" là cuộn nội bộ nên không gắn dấu data-collapse, chỉ "collapse" mới gắn',
    [kg({ maxHeight: 'var(--shin-read-max-height)', overflow: 'scroll' }),
      hop.renderSpatialAttrs({ maxHeight: 'var(--shin-read-max-height)', overflow: 'scroll' }).indexOf('data-collapse') !== -1,
      hop.renderSpatialAttrs({ overflow: 'collapse', collapsedLines: 12 }).indexOf('data-collapse="12"') !== -1],
    ['max-height: var(--shin-read-max-height); overflow-y: auto', false, true]);

  check(so, 'autoExpand false ghim chiều cao đúng bằng maxHeight',
    kg({ autoExpand: false, maxHeight: 200 }), 'height: 200px; overflow-y: auto');
  checkThrows(so, 'autoExpand false mà không có maxHeight thì chặn, không lặng lẽ bỏ qua',
    () => kg({ autoExpand: false }), 'cần `maxHeight`');

  check(so, 'thu gọn có khai trần thì trần là maxHeight',
    kg({ maxHeight: '160px', overflow: 'collapse', collapsedLines: 3 }), 'overflow: hidden; max-height: 160px');
  check(so, 'thu gọn không khai trần thì trần tính theo số dòng, mặc định 3',
    [kg({ overflow: 'collapse' }), kg({ overflow: 'collapse', collapsedLines: 5 })],
    ['overflow: hidden; max-height: calc(3em * var(--shin-line-height))',
      'overflow: hidden; max-height: calc(5em * var(--shin-line-height))']);

  checkThrows(so, 'overflow giá trị lạ bị chặn', () => kg({ overflow: 'hidden' }), 'chỉ nhận "scroll" hoặc "collapse"');
  checkThrows(so, 'collapsedLines không phải số dòng dương bị chặn', () => kg({ overflow: 'collapse', collapsedLines: 0 }), 'lớn hơn 0');

  check(so, 'chỉ khối thu gọn mới mang dấu data-collapse cho phép đo',
    [hop.renderSpatialAttrs({ overflow: 'collapse', collapsedLines: 4 }).indexOf('data-collapse="4"') > 0,
      hop.renderSpatialAttrs({ maxHeight: 100 }).indexOf('data-collapse') === -1],
    [true, true]);

  section('renderEngine — cây Block thành chuỗi HTML');

  check(so, 'chữ thuần: một thẻ, một lớp theo vai, không style rác',
    hop.renderNode(hop.Text('Ghi chú "gấp"'), null), '<div class="' + L('Text') + '">Ghi chú &quot;gấp&quot;</div>');

  checkThrows(so, 'nút chữ không nhận align để tự đẩy sibling',
    () => hop.Button({ label: 'LƯU', action: 'saveForm', className: 'shin-primary', align: 'right' }), 'không có khóa "align"');
  check(so, 'nút chữ mang type="button" và chỉ giữ lớp presentation của action',
    hop.renderNode(hop.Button({ label: 'LƯU', action: 'saveForm', className: 'shin-primary' }), null),
    '<button type="button" class="shin-b shin-button shin-primary" data-action="saveForm"><span class="shin-btn-label">LƯU</span></button>');

  const nutIcon = hop.renderNode(hop.Icon({ icon: 'close', tooltip: 'Hủy', action: 'cancelForm' }), null);
  check(so, 'nút glyph: tooltip vào cả title lẫn aria-label, glyph nội tuyến ngay trong nút',
    [nutIcon.indexOf('title="Hủy" aria-label="Hủy"') > 0, nutIcon.indexOf('<svg class="shin-glyph"') > 0], [true, true]);
  checkThrows(so, 'tên glyph lạ thì nổ kèm danh sách tên đúng, chứ không vẽ nút trống',
    () => hop.renderNode(hop.Icon('bánh-xe'), null), 'Các tên hiện có');

  const toggleHtml = hop.renderNode(hop.StandaloneControl({ id: 'sync-switch', kind: 'toggle', pressed: true, className: 'is-on', ariaLabel: 'Bật lịch' }), null);
  check(so, 'công tắc StandaloneControl dùng lớp generic, không phụ thuộc Sync',
    [toggleHtml.indexOf('class="shin-toggle-control is-on"') > 0, toggleHtml.indexOf('shin-toggle-label') > 0, toggleHtml.indexOf('shin-sync-') === -1],
    [true, true, true]);

  hop.Prefs = { followSelection: true };
  const nutSetBat = hop.renderNode(hop.Icon({ icon: 'bolt', action: 'toggleFollowSelection', toggle: 'followSelection' }), null);
  hop.Prefs.followSelection = false;
  const nutSetTat = hop.renderNode(hop.Icon({ icon: 'bolt', action: 'toggleFollowSelection', toggle: 'followSelection' }), null);
  check(so, 'nút công tắc mang lớp riêng và aria-pressed đọc từ Prefs',
    [nutSetBat.indexOf('class="shin-b shin-icon shin-toggle"') > 0, nutSetBat.indexOf('aria-pressed="true"') > 0, nutSetTat.indexOf('aria-pressed="false"') > 0],
    [true, true, true]);

  // Mục menu **không** được nhồi vào thuộc tính HTML: nó ở lại sổ tra, tệp menu tra theo khóa.
  const nutMenu = hop.renderNode(hop.Icon({ id: 'nut-khac', icon: 'more', tooltip: 'Khác', menu: [{ label: 'Bám theo ô đang chọn', action: 'toggleFollowSelection', toggle: true }] }), null);
  check(so, 'Block có menu: thêm lớp, thêm khóa tra, thêm mũi nhọn — và mục menu không lọt vào HTML',
    [nutMenu.indexOf('class="shin-b shin-icon shin-has-menu"') > 0, nutMenu.indexOf('data-menu="nut-khac"') > 0,
      nutMenu.indexOf('shin-caret') > 0, nutMenu.indexOf('toggleFollowSelection') === -1,
      hop.RENDER_INDEX.menus['nut-khac'].length],
    [true, true, true, true, 1]);

  check(so, 'menu ở Block không có id thì engine tự sinh khóa',
    hop.renderNode(hop.Icon({ icon: 'more', menu: [{ label: 'A', action: 'a' }] }), null).indexOf('data-menu="shin-menu-') > 0, true);

  // Ca `{ label: "Đang xem", menu: [...] }` của card lịch sử: nút glyph vắng glyph vẫn hợp lệ.
  check(so, 'nút glyph không khai icon thì bày chữ, không nổ',
    hop.renderNode(hop.Icon({ label: 'Đang xem', menu: [{ label: 'A', action: 'a' }] }), null).indexOf('<span class="shin-btn-label">Đang xem</span>') > 0, true);

  checkThrows(so, 'vai lạ bị chặn ngay ở engine, không chỉ ở tệp dựng cây',
    () => hop.renderNode({ role: 'bảng' }, null), 'Block phải có `role` thuộc');

  // Bảng SLOTS chưa nạp phải nói đúng là thiếu bảng, vì đó là lỗi thiếu một dòng `include` chứ không phải lỗi gõ sai tên.
  checkThrows(so, 'gọi slot khi chưa có bảng SLOTS thì nói rõ thiếu bảng',
    () => hop.renderNode(hop.Card({ elements: 'activityList' }), null), 'bảng SLOTS chưa có');

  hop.SLOTS = {
    activityList: (ctx) => [hop.Text('Giao dịch của ' + ctx.entity)],
    infoBarContent: () => [hop.Text('KH-0007 · Công ty A')],
    hong: () => '<div>chuỗi HTML</div>'
  };

  check(so, 'elements là tên slot thì engine gọi hàm slot và vẽ node nó dựng',
    hop.renderNode(hop.Card({ elements: 'activityList' }), { entity: 'customer' }).indexOf('Giao dịch của customer') > 0, true);
  checkThrows(so, 'tên slot lạ bị chặn kèm danh sách tên đúng',
    () => hop.renderNode(hop.Card({ elements: 'activityLists' }), null), 'Các tên hiện có');
  checkThrows(so, 'slot trả về chuỗi HTML thì bị chặn — slot trả node, không trả HTML',
    () => hop.renderNode(hop.Card({ elements: 'hong' }), null), 'phải trả về mảng Block');

  check(so, 'card không tiêu đề và không hành động thì không sinh hàng tiêu đề rỗng',
    hop.renderNode(hop.Card({ elements: [hop.Text('x')] }), null).indexOf('shin-card-head') === -1, true);

  section('renderEngine — trường kiểu cũ (chỉ còn control readText của màn xem)');

  const ctx = {
    entity: 'customer',
    records: { customer: { id: 'KH-0007', companyName: 'Cty "Xanh" & Co', note: 'dòng 1\ndòng 2', recordStatus: 'active' } }
  };
  const o = (spec) => hop.renderNode(hop.Field(spec), ctx);

  // Một phép so nguyên chuỗi, vì ba luật cùng nằm trong nó: đường dẫn đầy đủ ở `data-field`, nhãn lấy từ bảng khai, `for` khớp `id`, và tên công ty có dấu ngoặc kép không phá được thuộc tính.
  check(so, 'trường khai cụt lấy entity của màn, `data-field` mang đủ đường dẫn, nhãn thoát ký tự',
    o({ field: 'companyName' }),
    '<div class="' + L('Field') + '"><div class="shin-field-head"><label class="shin-label" for="shin-f-customer-companyName">Tên công ty<span class="shin-label-req" aria-hidden="true"> *</span></label></div>'
    + '<div class="shin-readtext" id="shin-f-customer-companyName" data-field="customer.companyName" data-readonly="1">Cty &quot;Xanh&quot; &amp; Co</div></div>');

  check(so, 'nhãn khai ở UI_SCHEMA thắng nhãn ở bảng khai trường',
    o({ field: 'companyName', label: 'Tên KH' }).indexOf('>Tên KH<span') > 0, true);

  checkThrows(so, 'đường dẫn ba đoạn bị chặn', () => o({ field: 'a.b.c' }), 'phải là `tên trường` hoặc');
  checkThrows(so, 'khai cụt mà ngữ cảnh không có entity thì bị chặn',
    () => hop.renderNode(hop.Field({ field: 'companyName' }), { records: {} }), 'không có `entity`');
  checkThrows(so, 'tên trường gõ sai thì chính Schema nổ kèm gợi ý', () => o({ field: 'taxNo' }), 'taxNumber');

  // Card GHI CHÚ của màn xem thu gọn theo chiều cao thật của chữ, nên control này phải ra một khối cao theo nội dung chứ không ra ô nhập cao cố định.
  const doc = o({ field: 'note' });
  check(so, 'readText ra div chữ, tự mang dấu chỉ-đọc dù bản khai không đặt cờ',
    [doc.indexOf('<div class="shin-readtext"') > 0, doc.indexOf('data-readonly="1"') > 0,
      doc.indexOf('>dòng 1\ndòng 2</div>') > 0, doc.indexOf('<input') === -1],
    [true, true, true, true]);

  // Cả khối ghi chú là chỗ bấm, thay cho một cái bút chì 20 pixel ở góc.
  const ghiChu = o({ field: 'note', action: 'openNoteForm' });
  check(so, 'readText khai action thì cả khối chữ mang data-action, hàng nhãn không có nút riêng',
    [ghiChu.indexOf('data-action="openNoteForm"') > 0, ghiChu.indexOf('title="Sửa"') > 0, ghiChu.indexOf('<button') === -1, doc.indexOf('data-action') === -1],
    [true, true, true, true]);

  check(so, 'không có bản ghi thì khối chữ rỗng — không phải lỗi',
    hop.renderNode(hop.Field({ field: 'companyName' }), { entity: 'customer', records: {} }).indexOf('data-readonly="1"></div>') > 0, true);

  section('renderEngine — gán vào khung, chống nháy, và vẽ lại một vùng');

  const man = hop.screenBuild({
    entity: 'customer',
    infoBar: true,
    header: { start: [{ icon: 'close', tooltip: 'Đóng', action: 'closeSidebar' }], end: [] },
    body: [hop.Card({ id: 'the-lich-su', title: 'LỊCH SỬ LÀM VIỆC', elements: 'activityList' })],
    footer: [{ button: 'LƯU', action: 'saveForm' }]
  }, 'view');

  khungGia(hop);
  hop.renderScreen(man, { records: {} });
  const els = hop.document._els;
  check(so, 'bốn vùng nhận đúng phần của nó, và infoBar true thì vùng thông tin bày slot infoBarContent',
    [els['sidebar-header'].innerHTML.indexOf('data-action="closeSidebar"') > 0,
      els['sidebar-info'].innerHTML, els['sidebar-body'].innerHTML.indexOf('id="the-lich-su"') > 0,
      els['sidebar-footer'].innerHTML.indexOf('LƯU') > 0, els['sidebar-info'].hidden, els['sidebar-footer'].hidden],
    [true, '<div class="' + L('Text') + '">KH-0007 · Công ty A</div>', true, true, false, false]);

  hop.renderScreen(hop.screenBuild({ entity: 'customer', body: [hop.Text('x')] }, 'trơ'), {});
  check(so, 'màn không khai infoBar và không có vùng chân thì hai vùng đó bị ẩn hẳn',
    [els['sidebar-info'].hidden, els['sidebar-footer'].hidden, els['sidebar-info'].innerHTML], [true, true, '']);

  // Vẽ lại một vùng: thay ruột, giữ thẻ ngoài — nên hàng tiêu đề của card vẫn còn sau khi vẽ lại.
  hop.renderScreen(man, { records: {} });
  hop.SLOTS.activityList = () => [hop.Text('Đã làm mới')];
  hop.renderTarget('the-lich-su');
  check(so, 'renderTarget vẽ lại đúng một vùng theo id, và vẽ lại ruột chứ không vẽ lại chính thẻ',
    [els['the-lich-su'].innerHTML.indexOf('Đã làm mới') > 0,
      els['the-lich-su'].innerHTML.indexOf('shin-card-head') >= 0,
      els['the-lich-su'].innerHTML.indexOf('<section') === -1],
    [true, true, true]);

  checkThrows(so, 'vẽ lại một id không có trong màn thì nói rõ Block phải khai id',
    () => hop.renderTarget('khong-co-dau'), 'phải khai `id`');

  khungGia(hop);
  hop.renderScreen(man, { records: {} }); hop.document.getElementById('the-lich-su').remove();
  checkThrows(so, 'Block có trong sổ tra mà không có trên màn thì nói rõ sổ tra đã lệch',
    () => hop.renderTarget('the-lich-su'), 'sổ tra');

  // `[RÀNG BUỘC CỨNG]` tài liệu 04 Phần 6: dựng đủ trong RAM rồi mới gán. Vùng chân lỗi thì vùng đầu cũng không được gán.
  khungGia(hop);
  try {
    hop.renderScreen(hop.screenBuild({ entity: 'customer', header: { start: [{ icon: 'close' }], end: [] }, footer: [{ icon: 'bánh-xe' }] }, 'hỏng'), {});
  } catch (err) { /* lỗi này là điều đang kiểm */ }
  check(so, 'một vùng dựng lỗi thì không vùng nào bị gán, màn không có trạng thái nửa cũ nửa mới',
    [hop.document._els['sidebar-header'].innerHTML, hop.document._els['sidebar-body'].innerHTML], ['', '']);

  const comboHop = taoHopCat({
    Schema: { customer: { product: { source: '@CAT_SAN_PHAM' } } },
    Store: { categories: { '@CAT_SAN_PHAM': ['Sản phẩm A', 'Sản phẩm B', 'Sản phẩm C'] } }
  });
  napTheoSidebar(['client/util/textNormalize.html', 'client/ui/popupFilter.html', 'client/ui/popupSource.html'], comboHop);
  const nguon = comboHop.popupSourceOptions({ getAttribute: (name) => name === 'data-field' ? 'customer.product' : null, hasAttribute: () => false });
  const reopened = comboHop.popupFilter(nguon, 'Sản phẩm B', 'open');
  check(so, 'dropdown mở lại giá trị hợp lệ thì giữ đủ danh sách, đưa giá trị cũ lên đầu và sáng nó',
    [reopened.items.map((row) => row.value), reopened.markFirst],
    [['Sản phẩm B', 'Sản phẩm A', 'Sản phẩm C'], true]);
  const partial = comboHop.popupFilter(nguon, 'Sản', 'search');
  check(so, 'dropdown đang gõ tiền tố thì lọc đủ các dòng khớp và sáng dòng đầu để Tab hoặc Enter chọn',
    [partial.items.map((row) => row.value), partial.markFirst],
    [['Sản phẩm A', 'Sản phẩm B', 'Sản phẩm C'], true]);
  check(so, 'dropdown vừa mở ô rỗng hoặc lọc không ra dòng nào thì không sáng dòng nào',
    [comboHop.popupFilter(nguon, '', 'open').markFirst, comboHop.popupFilter(nguon, 'zzz', 'search').markFirst],
    [false, false]);
  const pickerHop = taoHopCat({
    storeSearchTokens: (q) => String(q).split(/\s+/).filter(Boolean),
    STORE_ACTIVE: 'active', STORE_DELETED: 'deleted',
    Store: { searchCustomers: () => [
      { companyName: 'Công ty A', id: 'CUS-1', province: 'HN' },
      { companyName: 'Công ty B', id: 'CUS-2', province: 'HCM' }
    ] }
  });
  napTheoSidebar(['client/util/textNormalize.html', 'client/ui/popupFilter.html', 'client/ui/popupSource.html'], pickerHop);
  const pickerResult = pickerHop.popupSourceCustomers('Công ty', '');
  check(so, 'Công ty mẹ dùng nguồn khách: dòng điền tên (không mở khách) và sáng khách đầu tiên',
    [pickerResult.items.map((row) => row.value), pickerResult.items.some((row) => row.action), pickerHop.popupFilterMarkFirst(pickerResult.items, 'công ty', 'search', false)],
    [['Công ty A', 'Công ty B'], false, true]);

  quetDuongGan(so);
}

/**
 * Đếm mọi chỗ trong `client/` gán `innerHTML`, rồi đối chiếu với danh sách được phép.
 *
 * Vì sao phải quét mã nguồn thay vì gọi hàm: `[RÀNG BUỘC CỨNG]` tài liệu 04 Phần 6 nói `renderTarget` là cơ chế **duy nhất** để đổi nội dung màn hình. Đó là luật về chỗ *không* có code, mà không phép kiểm nào gọi hàm được để chứng minh một đường tắt không tồn tại — chỉ có đọc mã nguồn.
 *
 * Ba tệp trong danh sách, mỗi tệp một lý do đứng riêng, và cả ba đều không phải đường tắt: engine là chính chủ; hộp gợi ý tìm kiếm là đồ đạc cố định nằm ngoài bốn vùng, và ruột nó vẫn do `SLOTS.searchSuggestions` sinh Block rồi `renderNodes` đổi thành chuỗi, chứ không ai ghép HTML bằng tay; màn chặn vẽ **trước khi** engine có dữ liệu để chạy, nên nó không thể đi qua engine.
 *
 * Chốt cả con số cho `renderEngine.html`: ba lời gán — `renderScreen`, `renderTarget` và cổng thay toàn bộ con của một vùng động khi chuyển màn. Các đường này đều nằm trong renderer, không để module tự sửa DOM.
 */
function quetDuongGan(so) {
  section('renderEngine — chỉ ba tệp được gán innerHTML, không ai mở đường tắt vào DOM');

  const { liet } = require('../lib/quet/liet-tep');
  const { docTep, catRuotScript } = require('../lib/load-gas');
  const { stripComments } = require('../lib/strip-comments');

  const dem = {};
  const docMa = (tep) => {
    const raw = docTep(tep);
    // Tệp trong `client/style/` chỉ có thẻ `<style>` nên `catRuotScript` từ chối nó. Quét thẳng nội dung thô của những tệp đó thay vì bỏ qua: bỏ qua thì một thẻ `<script>` lạc vào tệp style là một chỗ mù, mà CSS thật thì không bao giờ chứa chữ `innerHTML`.
    return raw.indexOf('<script') === -1 ? raw : stripComments(catRuotScript(raw, tep));
  };

  liet('client', '.html').forEach((tep) => {
    const khop = docMa(tep).match(/\.innerHTML\s*=[^=]/g);
    if (khop) { dem[tep] = khop.length; }
  });

  const thay = Object.keys(dem).sort().map((tep) => tep + ':' + dem[tep]);
  check(so, 'renderer ghi DOM bằng so khớp, không gán innerHTML ở bất kỳ tệp nào ngoài bộ vẽ',
    thay,
    []);

  // Mở form không giữ gì: bản ghi chỉ bị giữ trong sổ bận lúc đồng bộ đẩy, và lần lưu gặp bận thì mở popup (saveFlow).
  check(so, 'form không còn khóa đồng bộ lúc mở hay nhãn khóa',
    ['client/ui/inputs.html', 'client/screen/formScreen.html', 'client/save/saveFlow.html'].filter((tep) => /shin-sync-lock-notice|screenFormSync(Un)?Lock|ApplySyncLock|fbmSyncEdit(Begin|End)/.test(docTep(tep))),
    []);

  // Hai luật đi kèm của cùng điều khoản: không ai được đặt giá trị, ẩn hiện hay đổi lớp CSS của một phần tử từ bên ngoài bộ máy. Quét ba tệp `screen/` vì đó là chỗ dễ ngứa tay nhất — một màn muốn tự sửa một chữ trên chính nó.
  const tepMan = liet('client/screen', '.html').filter((t) => t.indexOf('statusScreen') === -1);
  const chamDom = tepMan.filter((tep) => /\.(innerHTML|textContent|className|hidden)\s*=[^=]|classList|getElementById/.test(docMa(tep)));
  check(so, 'tệp màn hình không tự chạm DOM — mọi thay đổi đi qua bản khai rồi qua engine', chamDom, []);
}

module.exports = { chay };
