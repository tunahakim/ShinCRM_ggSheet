/**
 * Dải chữ trong bộ kiểm: không có DOM thật nên bộ vẽ của `statusStrip.html` không chạy; bộ kiểm đọc thẳng trạng thái nó chọn (`statusNoticeState`) qua một vỏ có `hidden`, `textContent` và nút đầu (khi thông báo có nút riêng, nút "Xem" luôn đứng cuối), giữ nguyên cách viết của các phép kiểm cũ về dòng báo.
 */
function daiDay(layHop) {
  const trang = () => (layHop() && layHop().statusNoticeState ? layHop().statusNoticeState() : null);
  const nutRieng = () => { const t = trang(); return t && t.buttons.length > 1 ? t.buttons[0] : null; };
  const tien = () => (layHop() && layHop().statusStripState ? layHop().statusStripState() : null);
  return {
    tienTrinh: { get hidden() { return !tien(); }, get textContent() { const t = tien(); return t ? t.text : ''; } },
    banner: { get hidden() { return !trang(); }, get textContent() { const t = trang(); return t ? t.text : ''; } },
    nut: { get hidden() { return !nutRieng(); }, get textContent() { const n = nutRieng(); return n ? n.label : ''; }, get 'data-action'() { const n = nutRieng(); return n ? n.action : undefined; } }
  };
}

/** Hai kho mà dải chữ đọc ngoài danh sách thông báo: giả rảnh. */
function khoRanh(hop) { hop.sidebarBusyTop = () => null; hop.pendingDeleteStatus = () => null; }

module.exports = { daiDay, khoRanh };
