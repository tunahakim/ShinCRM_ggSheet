/**
 * Ca kiểm của `client/ui/slots.html` — ba vùng nội dung tùy lúc chạy. Tài liệu 04 Phần 7.
 *
 * Slot trả về **cây Block**, không trả chuỗi HTML, nên kiểm được offline mà không cần DOM: mỗi phép kiểm dưới đây soi vào node chứ soi vào chữ đã vẽ. Trọng tâm là ba điều: dòng lịch sử giữ đúng thứ tự thời gian kể cả khi có bản ghi đã xóa mềm chen giữa, mỗi dòng mang đủ mã bản ghi để hành động biết bấm vào đâu, và **không dòng nào mang `field`** — `renderFieldValue` tra một bản ghi cho một thực thể nên một `Field` lặp xuống danh sách sẽ đọc sai bản ghi.
 */

const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { gieoKho, ctxCua } = require('../lib/sidebar/kho-mau');
const { moiNode } = require('../lib/sidebar/schema-node');
const { section, check, ghiLoiNap } = require('../lib/assert');

/** Chữ của mọi node có chữ, ghép lại theo thứ tự — dùng để đọc một dòng như người dùng thấy. */
function textsOf(nodes) {
  return moiNode(nodes, []).filter((n) => n.text).map((n) => n.text);
}

/** Dựng hộp cát client đã có Schema thật và kho đã nạp ba khách, ba giao dịch. */
function buildScene(level) {
  const hop = napTheoSidebar(['client/util/textNormalize.html', 'client/schema/schemaAccess.html', 'client/ram/store.html', 'client/ram/columns.html',
    'client/ram/prefs.html', 'client/util/valueText.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/slots.html']);

  return gieoKho(hop, level);
}

function chay(so) {
  section('slots — ba vùng nội dung tùy lúc chạy');

  let hop;
  try {
    hop = buildScene();
  } catch (err) {
    return ghiLoiNap(so, 'nạp slots cùng kho và bộ dựng Block', err);
  }

  check(so, 'đúng ba slot như tài liệu 04 Phần 7 khai (dòng gợi ý khách do PopupList dựng)',
    Object.keys(hop.SLOTS).sort(), ['activityList', 'infoBarContent', 'noteContent']);

  check(so, 'cả ba slot đều trả về mảng Block, không trả chuỗi HTML',
    Object.keys(hop.SLOTS).map((ten) => Array.isArray(hop.SLOTS[ten](ctxCua(hop, 'CUS-000001', { search: [] })))),
    [true, true, true]);

  const emptyText = hop.SLOTS.activityList(ctxCua(hop, ''))[0];
  check(so, 'trạng thái rỗng của slot là Text tone empty của bảng đăng ký, không tự đặt lớp', [emptyText.component, emptyText.tone], ['Text', 'empty']);

  // Ba dòng chữ rỗng nói ba chuyện khác nhau.
  check(so, 'chưa chọn khách thì nói chưa chọn khách',
    textsOf(hop.SLOTS.activityList(ctxCua(hop, ''))), ['Chưa chọn khách hàng nào.']);

  const loadingScene = buildScene();
  loadingScene.Store.activityState = loadingScene.STORE_LOADING;
  check(so, 'đang nạp lịch sử thì nói đang nạp, không nói khách chưa có giao dịch',
    textsOf(loadingScene.SLOTS.activityList(ctxCua(loadingScene, 'CUS-000001'))), ['Đang nạp lịch sử làm việc…']);

  check(so, 'khách không có giao dịch nào thì nói chưa có giao dịch',
    textsOf(hop.SLOTS.activityList(ctxCua(hop, 'CUS-000002'))), ['Khách này chưa có giao dịch nào.']);

  const deletedScene = buildScene('deleted');
  check(so, 'nấc "chỉ đã xóa" mà khách không có bản ghi đã xóa thì nói riêng chuyện đó',
    textsOf(deletedScene.SLOTS.activityList(ctxCua(deletedScene, 'CUS-000002'))), ['Khách này không có giao dịch nào đã xóa.']);

  // Ba nấc lọc, trên cùng một khách có ba giao dịch mà một đã xóa mềm. Mã dòng đọc ở nút đầu tiên của dòng — nay là thùng rác, vì bút sửa đã dời ra ngoài cùng.
  const rowPicks = (h) => {
    const rows = h.SLOTS.activityList(ctxCua(h, 'CUS-000001'));
    return rows.filter((n) => n.role === 'box').map((row) => moiNode([row], []).filter((n) => n.role === 'icon')[0].pick);
  };

  check(so, 'nấc "chỉ còn dùng" bỏ bản ghi đã xóa mềm', rowPicks(hop), ['ACT-000002', 'ACT-000001']);
  check(so, 'nấc "chỉ đã xóa" chỉ còn bản ghi đã xóa mềm', rowPicks(buildScene('deleted')), ['ACT-000003']);
  check(so, 'nấc "tất cả" giữ bản ghi đã xóa ở đúng chỗ của nó theo thời gian, không dồn xuống cuối',
    rowPicks(buildScene('all')), ['ACT-000002', 'ACT-000003', 'ACT-000001']);

  const allRows = buildScene('all').SLOTS.activityList(ctxCua(buildScene('all'), 'CUS-000001'));

  // Chủ dự án bỏ việc xóa hàng loạt ngày 06/09/2026: ô đánh dấu ăn chỗ ở mọi dòng để phục vụ một việc hiếm.
  check(so, 'danh sách không còn ô đánh dấu nào và không còn nút xóa hàng loạt — mỗi dòng tự có thùng rác của nó',
    [moiNode(allRows, []).filter((n) => n.role === 'check').length, allRows.filter((n) => n.role === 'button').length],
    [0, 0]);


  // Mỗi dòng là một ListItem của danh mục: không node nào mang lớp riêng, và cây không có Row trong Row (lý do dòng này từng nằm trong danh sách ngoại lệ `loi:view:slot-khach`).
  check(so, 'dòng lịch sử là một ListItem của danh mục, không node nào trong cây mang lớp riêng',
    [allRows[0].component, moiNode([allRows[0]], []).filter((n) => n.className).length], ['ListItem', 0]);
  check(so, 'không Row nào nằm trong Row nào trong dòng lịch sử',
    moiNode([allRows[0]], []).filter((n) => n.role === 'row').filter((n) => (n.elements || []).some((c) => c && c.role === 'row')).length, 0);

  // Chủ dự án bỏ cột tiền khỏi dòng lịch sử ngày 06/09/2026: một dòng lịch sử là để nhớ đã nói gì với khách, tiền thì tra ở form.
  check(so, 'dòng đầy đủ: ngày kiểu Việt, sản phẩm, chip loại việc, nội dung, rồi người nhập liệu',
    textsOf([allRows[0]]), ['03/09/2026', 'Thép hộp', 'Chốt đơn', 'Khách đồng ý giá', 'Người nhập: —']);
  check(so, 'không dòng nào vẽ giá trị hợp đồng nữa, dù bản ghi vẫn có số tiền',
    textsOf(allRows).filter((t) => t.indexOf('1.200.000') !== -1), []);
  check(so, 'giao dịch chưa ghi sản phẩm thì không sinh chữ sản phẩm',
    textsOf([allRows[2]]).filter(Boolean), ['01/09/2026', 'Gọi điện', 'Chào hàng lần đầu', 'Người nhập: —']);

  // Chủ dự án chốt trần mười tới mười lăm dòng cho mỗi giao dịch ngày 06/09/2026. Không có trần thì một giao dịch dài đẩy cả danh sách xuống dưới màn hình.
  check(so, 'nội dung mỗi giao dịch có trần chiều cao nên giao dịch dài tự sinh nút "Xem thêm" của riêng nó',
    (() => { const t = moiNode([allRows[1]], []).filter((n) => n.text === 'Gửi bản chào\nkèm chiết khấu')[0]; return [t.spatialConfig.overflow, t.spatialConfig.collapsedLines]; })(),
    ['collapse', 12]);

  check(so, 'dòng đã xóa mềm mang tông mờ và chip "Đã xóa"; dòng còn dùng thì không',
    [allRows[1].tone, textsOf([allRows[1]]).indexOf('Đã xóa') > 0, allRows[0].tone, textsOf([allRows[0]]).indexOf('Đã xóa')], ['muted', true, 'normal', -1]);

  // Chủ dự án chốt ngày 06/09/2026: bút sửa ra ngoài cùng. Sửa là việc làm mười lần thì xóa mới một lần, nên cái hay bấm phải gần mép nhất.
  check(so, 'thùng rác đứng trước bút sửa; cả hai mang mã giao dịch của chính dòng đó và biến thể màu của danh mục',
    (() => { const icons = moiNode([allRows[0]], []).filter((n) => n.role === 'icon'); return icons.map((n) => [n.icon, n.action, n.pick, n.variant].join('|')); })(),
    ['trash|deleteActivity|ACT-000002|danger', 'pencil|openActivityForm|ACT-000002|primary']);

  check(so, 'không dòng nào mang field — bộ thu thập lúc lưu không bao giờ thấy danh sách này',
    moiNode(allRows, []).filter((n) => n.field).length, 0);

  // Nhãn đồng bộ GAS đã quyết, slot chỉ vẽ: có nhãn thì thành chip ở hàng cuối, chưa về thì hàng cuối chỉ có người nhập.
  const labeledRows = hop.SLOTS.activityList(ctxCua(hop, 'CUS-000001', { sync: { customer: null, activities: { 'ACT-000002': { text: 'Xung đột', tone: 'warning' } } } }));
  check(so, 'giao dịch có nhãn đồng bộ thì hàng cuối có chip nhãn đứng trước người nhập; giao dịch không có nhãn thì không',
    [textsOf([labeledRows[0]]).slice(-2), textsOf([labeledRows[1]]).slice(-1)], [['Xung đột', 'Người nhập: —'], ['Người nhập: —']]);

  // Khối thông tin chung: bốn hàng Row (tên | mã + MST | người liên hệ + điện thoại | mã FBM + nhãn).
  check(so, 'chưa chọn khách thì khối thông tin chung cũng nói chưa chọn khách',
    textsOf(hop.SLOTS.infoBarContent(ctxCua(hop, ''))), ['Chưa chọn khách hàng nào.']);

  check(so, 'khối thông tin chung: tên công ty, rồi mã khách với mã số thuế, rồi người liên hệ với điện thoại',
    textsOf(hop.SLOTS.infoBarContent(ctxCua(hop, 'CUS-000001'))),
    ['Công ty Thép Hòa Phát', 'CUS-000001', '0900123456', 'Anh Tuấn', '0912345678']);

  check(so, 'mọi hàng của khối thông tin là Row, ô là Text/Badge của danh mục, không lớp riêng',
    [hop.SLOTS.infoBarContent(ctxCua(hop, 'CUS-000001')).every((n) => n.role === 'row'),
      moiNode(hop.SLOTS.infoBarContent(ctxCua(hop, 'CUS-000001')), []).filter((n) => n.className).length], [true, 0]);

  const syncRead = { customer: { fbmCustomerCode: 'ALT001', label: { text: 'Đã đồng bộ', tone: 'ok' } }, activities: {} };
  check(so, 'có kết quả đọc đồng bộ thì thêm hàng mã khách FBM với nhãn đồng bộ',
    textsOf(hop.SLOTS.infoBarContent(ctxCua(hop, 'CUS-000001', { sync: syncRead }))).slice(-2), ['ALT001', 'Đã đồng bộ']);

  check(so, 'khách đã xóa mềm thì khối thông tin chung có chip "Đã xóa"',
    textsOf(hop.SLOTS.infoBarContent(ctxCua(hop, 'CUS-000002'))),
    ['Thép Việt Đức', 'Đã xóa', 'CUS-000002', '0900999888', '0987654321']);

  // Rỗng cả hai ô thì bỏ hẳn hàng: một hàng trắng vẫn ăn chiều cao của khối, mà khối này ghim trên đầu mọi màn.
  check(so, 'hàng nào rỗng mọi ô thì không sinh ra — khách chưa có người liên hệ và điện thoại chỉ còn hai hàng',
    [hop.SLOTS.infoBarContent(ctxCua(hop, 'CUS-000003')).length,
      textsOf(hop.SLOTS.infoBarContent(ctxCua(hop, 'CUS-000003')))],
    [2, ['(chưa có tên)', 'CUS-000003']]);

  check(so, 'khối thông tin chung cũng không mang field nào',
    moiNode(hop.SLOTS.infoBarContent(ctxCua(hop, 'CUS-000001')), []).filter((n) => n.field).length, 0);

  // Ghi chú: cả khối là một Text bấm được để mở form ghi chú.
  const noteBlocks = hop.SLOTS.noteContent(ctxCua(hop, 'CUS-000001', {}));
  check(so, 'chưa có ghi chú thì khối chữ rỗng mờ, vẫn bấm được để mở form ghi chú',
    [noteBlocks.length, noteBlocks[0].text, noteBlocks[0].tone, noteBlocks[0].action], [1, '(chưa có)', 'empty', 'openNoteForm']);
  const noteScene = buildScene();
  noteScene.Store.upsertRecord('customer', { id: 'CUS-000009', companyName: 'X', note: 'Nợ cũ 5 triệu', recordStatus: 'active' });
  const noteText = noteScene.SLOTS.noteContent(ctxCua(noteScene, 'CUS-000009', {}))[0];
  check(so, 'có ghi chú thì hiện đúng chữ với tông cảnh báo, không có field nào để bộ thu thập đọc',
    [noteText.text, noteText.tone, noteText.field], ['Nợ cũ 5 triệu', 'error', undefined]);
}

module.exports = { chay };
