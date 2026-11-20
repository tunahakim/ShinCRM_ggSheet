/**
 * Ca kiểm của `client/ram/screenState.html` — ba thứ làm nên trạng thái giao diện. Tài liệu 04 Phần 8.
 *
 * Trọng tâm là ngăn xếp form, vì nó là chỗ duy nhất có thể lệch: `screen` là một trường thật chứ không suy ra từ đỉnh ngăn xếp, nên push và pop phải giữ hai bên khớp nhau. Kiểm luôn cái bẫy `window.screen` — nếu ai đó đổi `ScreenState.screen` thành một biến toàn cục rời thì phép kiểm này đỏ.
 */

const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');

function chay(so) {
  section('screenState — ba thứ của trạng thái và ngăn xếp form');

  let hop;
  try {
    hop = napTheoSidebar(['client/ram/screenState.html']);
  } catch (err) {
    return ghiLoiNap(so, 'nạp screenState', err);
  }

  check(so, 'trạng thái trắng: không khách, màn view, ngăn xếp rỗng',
    [hop.ScreenState.currentCustomerId, hop.ScreenState.screen, hop.ScreenState.formStack.length], ['', 'view', 0]);

  check(so, 'sáu màn đúng như tài liệu khai', hop.SCREEN_NAMES, ['view', 'customerForm', 'activityForm', 'noteForm', 'sync', 'settings']);

  // Bẫy `window.screen`: giữ trong một object thì gán mới ăn. Đây là lý do tệp không dùng ba biến rời.
  hop.ScreenState.screen = 'customerForm';
  check(so, 'gán màn vào object thì ăn thật, không bị getter của trình duyệt chặn',
    hop.ScreenState.screen,
    'customerForm');
  hop.screenStateReset();

  check(so, 'đổi khách trả về mã đã chuẩn hóa thành chuỗi', hop.screenStateSetCustomer(17), '17');
  check(so, 'null và undefined thành chuỗi rỗng chứ không thành chữ "null"',
    [hop.screenStateSetCustomer(null), hop.screenStateSetCustomer(undefined)], ['', '']);

  // Ngăn xếp: mở hai form lồng nhau rồi đóng dần, kiểm `screen` bám theo đỉnh ở từng bước.
  hop.screenStateReset();
  hop.screenStateSetCustomer('CUS-000004');
  const dinh1 = hop.screenStateOpenForm('activityForm', 'activity', { id: 'ACT-000009' });
  check(so, 'mở form: đỉnh mang màn, thực thể, bản ghi gốc và bản nháp rỗng',
    [dinh1.screen, dinh1.entity, dinh1.record.id, Object.keys(dinh1.draft).length], ['activityForm', 'activity', 'ACT-000009', 0]);
  check(so, 'mở form thì trường screen bám theo đỉnh', hop.ScreenState.screen, 'activityForm');

  hop.screenStateDraftSet('activity.content', 'đang gõ dở');
  hop.screenStateOpenForm('noteForm', 'customer', { note: 'ghi chú cũ' });
  check(so, 'form lồng: ngăn xếp hai tầng, màn là tầng trên',
    [hop.ScreenState.formStack.length, hop.ScreenState.screen],
    [2, 'noteForm']);

  const conLai = hop.screenStateCloseForm();
  check(so, 'đóng form lồng thì đỉnh mới là form cần vẽ lại, mang theo bản nháp của chính nó',
    [conLai.screen, conLai.draft['activity.content'], hop.ScreenState.screen], ['activityForm', 'đang gõ dở', 'activityForm']);

  check(so, 'đóng form cuối trả về null và về màn view', hop.screenStateCloseForm(), null);
  check(so, 'đóng hết thì màn là view', hop.ScreenState.screen, 'view');

  check(so, 'đổi khách KHÔNG dọn ngăn xếp form — cấm hay cho phép là việc của hành động',
    (() => { hop.screenStateOpenForm('noteForm', 'customer', {}); hop.screenStateSetCustomer('CUS-000002'); return hop.ScreenState.formStack.length; })(), 1);

  check(so, 'goView bỏ hết form đang mở', [hop.screenStateGoView(), hop.ScreenState.formStack.length], ['view', 0]);

  // Bản nháp đè lên bản ghi gốc, không sửa bản gốc.
  hop.screenStateOpenForm('customerForm', 'customer', { id: 'CUS-000001', companyName: 'Tên cũ', phone: '0900' });
  hop.screenStateDraftSet('customer.companyName', 'Tên mới');
  hop.screenStateDraftSet('activity.note', 'phạm vi khác');
  const de = hop.screenStateFormRecord();
  check(so, 'dữ liệu vẽ form: bản nháp đè lên bản ghi gốc, trường không gõ thì giữ nguyên, đường của phạm vi khác không lọt vào bản ghi thực thể',
    [de.companyName, de.phone, de.id, de.note], ['Tên mới', '0900', 'CUS-000001', undefined]);
  check(so, 'bản ghi gốc không bị bản nháp làm bẩn', hop.screenStateTop().record.companyName, 'Tên cũ');
  check(so, 'bản nháp một phạm vi chỉ gồm trường người dùng đã chạm', hop.screenStateDraftScope(hop.screenStateTop(), 'customer'), { companyName: 'Tên mới' });

  // Lỗi ô nằm trong kho: gõ lại vào ô thì ô đó hết lỗi và báo cho bên gọi biết cần vẽ lại.
  hop.screenStateErrorsSet({ 'customer.phone': 'Thiếu số', 'customer.email': 'Sai' });
  check(so, 'gõ vào ô đang lỗi: trả true (cần vẽ lại), lỗi của ô đó mất, lỗi ô khác còn; gõ ô không lỗi trả false',
    [hop.screenStateDraftSet('customer.phone', '0911'), Object.keys(hop.screenStateTop().errors), hop.screenStateDraftSet('customer.phone', '0912')],
    [true, ['customer.email'], false]);
  hop.screenStateDraftDrop(['phone']);
  check(so, 'bỏ bản nháp theo tên trường: ô đó về bản gốc, ô khác giữ chữ đang gõ',
    [hop.screenStateFormRecord().phone, hop.screenStateFormRecord().companyName], ['0900', 'Tên mới']);
  hop.screenStateDraftDrop([]);
  check(so, 'bỏ hết bản nháp của thực thể form; đường của phạm vi khác không bị đụng',
    Object.keys(hop.screenStateTop().draft), ['activity.note']);

  hop.screenStateGoView();
  check(so, 'không có form nào mở thì không có dữ liệu form để vẽ',
    [hop.screenStateFormRecord(), hop.screenStateFormCarried()], [null, null]);

  // Thẻ đang sửa của khung FBM: bỏ bản gốc thì bản nháp và lỗi cùng phạm vi đi theo, phạm vi khác còn nguyên.
  hop.screenStateOpenSync();
  hop.screenStateRecordSet('extension', { pollMinutes: 5 });
  hop.screenStateRecordSet('background', { enabled: true });
  hop.screenStateDraftSet('fbm.extension.pollMinutes', '9');
  hop.screenStateDraftSet('fbm.background.enabled', false);
  hop.screenStateErrorsSet({ 'fbm.extension.pollMinutes': 'Sai' });
  hop.screenStateRecordDrop('extension', 'fbm.extension');
  check(so, 'bỏ bản gốc của một thẻ: bản gốc, bản nháp và lỗi của thẻ đó mất, thẻ khác giữ nguyên',
    [Object.keys(hop.screenStateTop().record), Object.keys(hop.screenStateTop().draft), Object.keys(hop.screenStateTop().errors)], [['background'], ['fbm.background.enabled'], []]);
  hop.screenStateGoView();
  checkThrows(so, 'bỏ bản gốc khi không có khung nào mở thì nói rõ, không im lặng',
    () => hop.screenStateRecordDrop('extension', 'fbm.extension'), 'Không có form nào đang mở');

  // Hai cửa mở form khác nhau ở hai thứ: cờ thêm-mới và danh sách ô kế tục. Cờ phải là một trường riêng vì bản ghi mới đã mang mã xem trước, nên `record.id` không phân biệt được thêm với sửa.
  hop.screenStateOpenFormNew('activityForm', 'activity', { id: 'ACT-000035', priority: 'Cao' }, ['priority']);
  check(so, 'mở form thêm mới: cờ themMoi bật và danh sách ô kế tục vào ngăn xếp để sống qua form lồng',
    [hop.screenStateTop().themMoi, hop.screenStateFormCarried()], [true, ['priority']]);

  hop.screenStateOpenForm('noteForm', 'customer', { note: 'x' });
  check(so, 'mở form sửa: cờ themMoi tắt và không có ô kế tục nào',
    [hop.screenStateTop().themMoi, hop.screenStateFormCarried()], [false, []]);
  check(so, 'đóng form lồng thì cờ và danh sách kế tục của form dưới còn nguyên',
    [hop.screenStateCloseForm().themMoi, hop.screenStateFormCarried()], [true, ['priority']]);
  hop.screenStateGoView();

  checkThrows(so, 'mở màn không có tên trong danh sách màn thì nói rõ các màn là gì',
    () => hop.screenStateOpenForm('khachForm', 'customer', {}), 'Các màn: view, customerForm, activityForm, noteForm, sync');
  checkThrows(so, 'view không đẩy vào ngăn xếp được, và câu lỗi chỉ đúng hàm phải gọi',
    () => hop.screenStateOpenForm('view', 'customer', {}), 'screenStateGoView');
  checkThrows(so, 'mở form mà thiếu thực thể thì chặn — thực thể quyết định form ghi vào sheet nào',
    () => hop.screenStateOpenForm('noteForm', '', {}), 'thiếu tên thực thể');
  checkThrows(so, 'ghi chữ gõ khi không có form nào mở thì chặn, không để chữ rơi vào khoảng không',
    () => hop.screenStateDraftSet('customer.note', 'x'), 'Không có form nào đang mở để ghi chữ');
  checkThrows(so, 'đóng form khi không có form nào mở thì chặn và nói màn hiện tại',
    () => hop.screenStateCloseForm(), 'Không có form nào đang mở để đóng');

  // Màn đồng bộ là một khung trên đỉnh ngăn xếp: mở đè form đang gõ dở, đóng thì form đó lên lại cùng chữ đã gõ; không có cờ riêng nào để lệch.
  hop.screenStateOpenForm('activityForm', 'activity', { id: 'GD1', content: 'gốc' });
  hop.screenStateDraftSet('activity.content', 'đang gõ dở');
  const khungSync = hop.screenStateOpenSync();
  check(so, 'mở màn đồng bộ đè lên form đang gõ: đỉnh là khung sync với kho riêng, form vẫn nằm dưới',
    [hop.screenStateIsSync(), hop.ScreenState.screen, khungSync.entity, khungSync.draft, hop.ScreenState.formStack.length],
    [true, 'sync', 'fbm', {}, 2]);
  check(so, 'mở màn đồng bộ lần nữa trả lại khung cũ, không chồng hai khung', [hop.screenStateOpenSync() === khungSync, hop.ScreenState.formStack.length], [true, 2]);
  const duoi = hop.screenStateCloseSync();
  check(so, 'đóng màn đồng bộ thì form bên dưới lên đỉnh cùng chữ đang gõ dở',
    [hop.screenStateIsSync(), hop.ScreenState.screen, duoi.screen, hop.screenStateFormRecord().content], [false, 'activityForm', 'activityForm', 'đang gõ dở']);
  checkThrows(so, 'đóng màn đồng bộ khi đỉnh là form thì chặn, không bỏ nhầm form đang gõ',
    () => hop.screenStateCloseSync(), 'Màn đồng bộ không ở đỉnh');
  checkThrows(so, 'màn đồng bộ chỉ mở qua cửa riêng của nó', () => hop.screenStateOpenForm('sync', 'customer', {}), 'screenStateOpenSync');
  hop.screenStateGoView();
  hop.screenStateOpenSync();
  check(so, 'đóng màn đồng bộ mở từ màn xem thì về màn xem', [hop.screenStateCloseSync(), hop.ScreenState.screen], [null, 'view']);
}

module.exports = { chay };
