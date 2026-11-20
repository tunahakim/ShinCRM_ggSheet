/**
 * Ca kiểm cho `server/state/UserPrefs.js`: năm núm chọn nhớ ở `UserProperties`. Tài liệu 07 Phần 6.
 *
 * Hai chiều đối xử ngược nhau, và đó là điều chính được canh ở đây. **Chiều đọc không bao giờ ném lỗi** vì nó nằm trên đường nạp lõi — nó nổ là cả lượt mở sidebar nổ; giá trị lạ hay kho gãy hẳn đều về ngầm định. **Chiều ghi ném lỗi ngay** vì ở đó sai là do code gọi sai, không phải do dữ liệu cũ.
 *
 * Canh thêm một điều mà bộ kiểm dễ bỏ qua: ghi núm chọn **không được chạm** `DocumentProperties`. Hai kho là hai kho, và trộn chúng thì một cái bấm núm sẽ đè lên khóa trạng thái bẩn.
 */

const { dungHop } = require('../lib/dung-hop');
const { khoGay } = require('../lib/gas/kho-thuoc-tinh');
const { section, check, checkThrows } = require('../lib/assert');

function chay(so) {
  section('UserPrefs — năm núm chọn nhớ ở UserProperties');

  const moi = dungHop();

  check(so, 'năm núm, mỗi núm một khóa lưu riêng',
    Object.keys(moi.hop.USER_PREFS).map((n) => n + '→' + moi.hop.USER_PREFS[n].key),
    ['followSelection→prefFollowSelection', 'autoRenderView→prefAutoRenderView', 'activityView→prefActivityView', 'formSystemOpen→prefFormSystemOpen', 'formSyncOpen→prefFormSyncOpen']);

  check(so, 'tệp mới chưa ai bấm gì thì cả năm về ngầm định, không phải null',
    moi.hop.userPrefsRead(), { followSelection: true, autoRenderView: true, activityView: 'active', formSystemOpen: false, formSyncOpen: false });

  check(so, 'giá trị đã lưu đọc ra đúng kiểu, không phải chuỗi',
    dungHop({ userProps: { prefFollowSelection: 'false', prefAutoRenderView: 'true', prefActivityView: 'deleted' } }).hop.userPrefsRead(),
    { followSelection: false, autoRenderView: true, activityView: 'deleted', formSystemOpen: false, formSyncOpen: false });

  // Chiều đọc gặp rác: mọi ca đều về ngầm định, cả công tắc lẫn núm nhiều nấc.
  const rac = [
    ['chuỗi rỗng', '', true],
    ['chữ hoa TRUE', 'TRUE', true],
    ['số 1', '1', true],
    ['chữ lạ', 'bat', true],
    ['đúng chuỗi false mới là tắt', 'false', false]
  ];
  rac.forEach((ca) => {
    check(so, 'công tắc — ' + ca[0] + ' đọc ra ' + ca[2],
      dungHop({ userProps: { prefAutoRenderView: ca[1] } }).hop.userPrefsRead().autoRenderView, ca[2]);
  });

  check(so, 'nấc lạ của núm nhiều nấc về ngầm định active, không trả nguyên văn',
    dungHop({ userProps: { prefActivityView: 'archived' } }).hop.userPrefsRead().activityView, 'active');

  // Kho gãy hẳn: chiều an toàn là năm ngầm định, không phải ném lỗi giữa lượt nạp lõi.
  const gay = dungHop();
  gay.hop.PropertiesService = khoGay('Đọc thuộc tính người dùng thất bại');
  check(so, 'PropertiesService gãy hẳn thì trả năm ngầm định chứ không ném — đây là chiều an toàn',
    gay.hop.userPrefsRead(), { followSelection: true, autoRenderView: true, activityView: 'active', formSystemOpen: false, formSyncOpen: false });

  const motLan = dungHop({ userProps: { prefFollowSelection: 'false' } });
  motLan.hop.userPrefsRead();
  check(so, 'đọc cả năm núm bằng đúng một lệnh kho UserProperties', motLan.stubs._khoDem.userDoc, 1);

  // Chiều ghi.
  const ghi = dungHop();
  const ra = ghi.hop.userPrefsWrite('activityView', 'all');
  check(so, 'ghi xong trả về cả khối núm và trạng thái nạp lại, không trả riêng núm vừa ghi',
    [ra.ok, ra.prefs, Object.keys(ra.reload).sort()],
    [true, { followSelection: true, autoRenderView: true, activityView: 'all', formSystemOpen: false, formSyncOpen: false }, ['changedAt', 'floor', 'revision', 'viewsStaleRevision']]);

  check(so, 'giá trị vào kho UserProperties dưới dạng chuỗi', ghi.userProps.prefActivityView, 'all');
  check(so, 'ghi xong trả khối dựng từ lần đọc trước khi ghi, không đọc lại kho', ghi.stubs._khoDem.userDoc, 1);
  check(so, 'ghi núm chọn không chạm DocumentProperties — hai kho là hai kho',
    Object.keys(ghi.props).filter((k) => k.indexOf('pref') === 0), []);

  ghi.hop.userPrefsWrite('followSelection', false);
  check(so, 'công tắc tắt lưu thành chuỗi "false" và đọc lại ra false',
    [ghi.userProps.prefFollowSelection, ghi.hop.userPrefsRead().followSelection], ['false', false]);

  check(so, 'ghi núm này không làm đổi núm kia',
    ghi.hop.userPrefsRead(), { followSelection: false, autoRenderView: true, activityView: 'all', formSystemOpen: false, formSyncOpen: false });

  checkThrows(so, 'tên núm lạ thì ném lỗi và kể tên các núm hiện có',
    () => ghi.hop.userPrefsWrite('tuDungThem', true), 'followSelection, autoRenderView, activityView, formSystemOpen, formSyncOpen');
  checkThrows(so, 'công tắc không nhận chuỗi "false" — kiểu sai là code gọi sai',
    () => ghi.hop.userPrefsWrite('autoRenderView', 'false'), 'chỉ nhận `true` hoặc `false`');
  checkThrows(so, 'núm nhiều nấc không nhận nấc lạ, và câu lỗi kể ba nấc',
    () => ghi.hop.userPrefsWrite('activityView', 'archived'), 'all, active, deleted');

  check(so, 'lời gọi bị chặn không ghi gì vào kho',
    ghi.hop.userPrefsRead(), { followSelection: false, autoRenderView: true, activityView: 'all', formSystemOpen: false, formSyncOpen: false });

  // Phép nghiệm thu chạy trên Google: ghi thử rồi trả về giá trị ban đầu.
  const probe = dungHop({ userProps: { prefActivityView: 'active' } });
  const bao = probe.hop.probeUserPrefs();
  check(so, 'probeUserPrefs ghi thử một nấc khác rồi trả về nấc ban đầu',
    [bao.indexOf('(KHÔNG ĐẠT)'), probe.hop.userPrefsRead().activityView], [-1, 'active']);
}

module.exports = { chay };
