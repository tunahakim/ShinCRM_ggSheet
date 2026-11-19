/**
 * Kho trạng thái của khung form (thiết kế đích refactor UI mục 2): chữ gõ đi qua bộ nghe chung vào `draft` của khung, vẽ lại và lưu đều đọc kho, lỗi ô nằm trong kho. Chỗ hỏng âm thầm đáng kiểm nhất: chữ đang gõ mất khi form vẽ lại, chữ máy điền không vào kho nên không được lưu, và dòng tóm tắt khách đổi theo dòng đang chọn trên Sheet (lỗi 4).
 */

const { dungKhungForm, goO } = require('../lib/khung-form');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');

function chay(so) {
  let hop;
  try {
    hop = dungKhungForm();
  } catch (err) {
    return ghiLoiNap(so, 'nạp form cùng kho trạng thái và bộ nghe chung', err);
  }

  section('formScreen — chữ đang gõ nằm trong kho của khung, vẽ lại không mất');
  {
    const khach = hop.Store.getCustomer('CUS-000001');

    hop.screenFormOpen('noteForm', khach);
    goO(hop, 'customer.note', 'Ghi chú sidebar 1');
    // Sheet đổi cùng khách (làm mới theo mã), Category đổi hay nạp trọn ở `bootstrap` đều vẽ lại form bằng chính hàm này.
    hop.screenFormRender();
    hop.screenFormRender();
    check(so, 'gõ rồi form bị vẽ lại: bộ nghe chung đã ghi chữ vào kho, vẽ lại ra đúng chữ đó, mốc kiểm xung đột vẫn là giá trị lúc mở',
      [hop.screenStateTop().draft['customer.note'], hop.document.querySelector('[data-field="customer.note"]').value, hop.screenStateTop().record.note],
      ['Ghi chú sidebar 1', 'Ghi chú sidebar 1', 'Khách quen, gọi buổi sáng']);
    hop.screenFormClose();

    hop.screenFormOpenNew('activityForm', { customerId: 'CUS-000001' });
    goO(hop, 'activity.content', 'Giao dịch đang gõ');
    hop.screenFormOpen('noteForm', khach);
    goO(hop, 'customer.note', 'Ghi chú lồng đang gõ');
    hop.screenFormClose();
    check(so, 'đóng form lồng: form dưới vẽ lại đúng bản nháp của chính nó, không mang chữ của form lồng vừa đóng',
      [hop.screenStateTop().draft, hop.document.querySelector('[data-field="activity.content"]').value],
      [{ 'activity.content': 'Giao dịch đang gõ' }, 'Giao dịch đang gõ']);

    // Lỗi 4: dòng tóm tắt khách ở đầu form giao dịch mất sau khi gõ vài ô, vì nó vẽ từ khách đang chọn trên Sheet chứ không từ khách của khung form.
    goO(hop, 'activity.taskType', 'Gửi báo giá');
    goO(hop, 'activity.priority', 'Thấp');
    hop.Store.upsertRecord('customer', { id: 'CUS-000002', companyName: 'Công ty Khác', recordStatus: 'active' });
    hop.screenStateSetCustomer('CUS-000002');
    hop.screenFormRender();
    const giuaChung = hop.document._els['sidebar-info'].textContent;
    hop.screenStateSetSelectionMiss({ kind: 'empty' });
    hop.screenFormRender();
    check(so, 'gõ nhiều ô rồi chọn dòng khách khác (hoặc dòng trống) trên Sheet, form vẽ lại: dòng tóm tắt vẫn là khách của giao dịch đang nhập, chữ gõ còn nguyên',
      [giuaChung.indexOf('Công ty Thép Hòa Phát') >= 0, hop.document._els['sidebar-info'].textContent.indexOf('Công ty Thép Hòa Phát') >= 0,
        hop.document._els['sidebar-info'].hidden, hop.document.querySelector('[data-field="activity.content"]').value],
      [true, true, false, 'Giao dịch đang gõ']);
    hop.screenStateSetCustomer('CUS-000001');

    // Mở màn đồng bộ FBM đè form đang gõ rồi đóng (đúng hai bước `syncPanelToggle`/`syncScreenClose` làm với ngăn xếp và gốc khung): form lên lại cùng chữ, gốc khung hết lớp giấu dải.
    hop.screenStateOpenSync();
    hop.renderShellPaint();
    const giauKhiMo = hop.document._els['sidebar-root'].getAttribute('class');
    hop.screenStateCloseSync();
    hop.screenTopRender();
    check(so, 'mở rồi đóng màn đồng bộ khi form đang gõ dở: form vẽ lại còn nguyên chữ, gốc khung giấu dải lúc mở và bỏ giấu lúc đóng',
      [giauKhiMo.indexOf('shin-shell-solo') >= 0, hop.document._els['sidebar-root'].getAttribute('class'), hop.ScreenState.screen, hop.document.querySelector('[data-field="activity.content"]').value],
      [true, '', 'activityForm', 'Giao dịch đang gõ']);
    hop.screenFormClose();

    hop.screenFormOpen('noteForm', khach);
    check(so, 'mở lại đúng bản ghi vừa đóng là một khung mới: không mang bản nháp của khung cũ',
      hop.screenStateTop().draft,
      {});
    hop.screenFormClose();
  }

  section('formScreen — tập trường lượt lưu gửi lên suy từ bản khai, không quét DOM');
  hop.screenFormOpenNew('activityForm', { customerId: 'CUS-000001' });
  const truong = hop.screenFormTopFields();
  check(so, 'chỉ trường nhập được của thực thể form, theo thứ tự trên màn: không có ô chỉ đọc `customer.note`, ô đầu là ô đặt con trỏ',
    [truong.indexOf('content') >= 0, truong.indexOf('note'), truong[0]], [true, -1, 'workDate']);
  goO(hop, 'activity.content', 'Gọi lại');
  check(so, 'giá trị gửi lên: ô đã gõ lấy chữ trong kho, ô chưa chạm lấy bản gốc nguyên kiểu (cửa ghi nhận cả số và chữ)',
    hop.formCollectRecord(hop.screenStateTop(), ['content', 'priority', 'customerId']), { content: 'Gọi lại', priority: 'Cao', customerId: 'CUS-000001' });

  hop.screenStateErrorsSet({ 'activity.content': 'Thiếu nội dung' });
  hop.screenFormRender();
  const oLoi = hop.document.querySelector('[data-field="activity.content"]');
  const toTruoc = oLoi.classList.contains('shin-input-error');
  goO(hop, 'activity.content', 'Gọi lại lần hai');
  check(so, 'lỗi ô nằm trong kho, bộ vẽ tô đỏ; gõ lại vào ô thì bộ nghe chung xóa lỗi và vẽ lại, ô vẫn là ô cũ',
    [toTruoc, oLoi.classList.contains('shin-input-error'), hop.screenStateTop().errors, hop.document.querySelector('[data-field="activity.content"]') === oLoi],
    [true, false, {}, true]);
  checkThrows(so, 'bản khai có ô nhập được của thực thể khác thì hét lên: một lượt lưu chỉ ghi một thực thể',
    () => hop.screenFormFields(hop.screenBuild({ entity: 'activity', body: [hop.Field({ field: 'customer.phone' })] }, 'thu')), 'thực thể khác');
  hop.screenFormClose();

  hop.screenFormOpen('customerForm', hop.Store.getCustomer('CUS-000001'));
  hop.inputsFill('customer.phone', '0909 111 222');
  check(so, 'máy điền ô (dán khối nhiều dòng) cũng đi qua bộ nghe chung: chữ vào kho, không chỉ nằm trên màn hình',
    hop.screenStateTop().draft['customer.phone'], '0909 111 222');
  hop.screenFormClose();

}

module.exports = { chay };
