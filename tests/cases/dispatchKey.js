/**
 * Kiểm bộ phát click với hành động tự giữ khóa của nó (lưu form, lệnh FBM): lỗi của chuỗi nối đuôi sau khi khóa nhả phải tới `errorReport`, không rơi vào im lặng.
 */
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { domGia } = require('../lib/dom-gia');
const { taoHopCat } = require('../lib/load-gas');
const { section, check, ghiLoiNap } = require('../lib/assert');

async function chay(so) {
  section('Bộ phát click — hành động tự giữ khóa vẫn báo lỗi chuỗi nối đuôi');
  const dom = domGia(), loi = [], goi = [];
  let hop;
  try { hop = napTheoSidebar(['client/ui/progress.html', 'client/ui/dispatch.html'], taoHopCat({ document: dom.document, window: {} })); } catch (err) { return ghiLoiNap(so, 'nạp dispatch', err); }
  hop.errorReport = (err) => { loi.push(err.message); };
  const dongBo = () => new Promise((xong) => setTimeout(xong, 0));

  // Hành động giống saveFlowSubmit: giữ khóa cho lượt gửi, rồi nối popup sau khi khóa đã nhả; popup ném lỗi.
  hop.ACTIONS = {
    luu: () => {
      const gui = new Promise((xong) => goi.push(xong));
      hop.sidebarBusyKeyHold('luu', gui);
      return gui.then(() => { throw new Error('popup hỏng'); });
    }
  };
  hop.dispatchRunNow('luu', {}, null);
  const lanHai = hop.dispatchRunNow('luu', {}, null);
  check(so, 'bấm lần hai khi còn giữ khóa không chạy hành động lần hai', [goi.length, typeof lanHai.then], [1, 'function']);
  goi[0](); await dongBo(); await dongBo();
  check(so, 'lỗi của chuỗi popup sau khi khóa nhả tới errorReport đúng một lần', loi, ['popup hỏng']);
  check(so, 'xong thì khóa được nhả', hop.sidebarBusyKeyHeld('luu'), false);

  // Hành động không tự giữ khóa: bộ phát click giữ như cũ.
  loi.length = 0; let xongNgoai;
  hop.ACTIONS = { thuong: () => new Promise((xong) => { xongNgoai = xong; }) };
  hop.dispatchRunNow('thuong', {}, null);
  check(so, 'hành động không tự giữ khóa thì bộ phát click giữ khóa', hop.sidebarBusyKeyHeld('thuong'), true);
  xongNgoai(); await dongBo();
  check(so, 'nhả khóa khi xong', hop.sidebarBusyKeyHeld('thuong'), false);
}

module.exports = { chay };
