/**
 * Khung hành trình người dùng trên Sidebar Đồng bộ FBM: dựng Sidebar thật, gắn listener thật (`fbmSyncInstall`), giả lời GAS cho công tắc tổng và công tắc nền, rồi bấm, đổi ô qua đúng listener của tài liệu như người dùng. Status GAS dựng bằng bộ dựng thật (`status-gas.js`).
 */

const { taoSidebarDongBo } = require('./bo-dong-bo');
const { statusGas } = require('../fbm/status-gas');

/** Chờ một vòng hẹn giờ để Promise của listener chạy xong. */
function choVong() { return new Promise((resolve) => setTimeout(resolve, 0)); }

/** Bấm qua bộ phát click của khung (`sidebar-root`), như trình duyệt nổi bọt cú bấm lên gốc. */
function bamNut(dom, target) {
  const listener = dom.root.listeners.click;
  if (!listener) throw new Error('Sidebar chưa gắn bộ phát click.');
  listener({ target, preventDefault() {} });
}

/** Đổi ô: sự kiện `change` nổi bọt từ ô qua bộ nghe chung ở gốc lên listener của tài liệu, như trình duyệt. */
function doiChon(dom, target) {
  if (!dom.document.listeners.change) throw new Error('Sidebar chưa đăng ký listener change.');
  target.dispatchEvent({ type: 'change' });
}

/** Gõ chữ vào ô: đặt giá trị rồi cho sự kiện `input` nổi bọt như trình duyệt. */
function goChu(target, value) {
  target.value = value;
  target.dispatchEvent({ type: 'input' });
}

/** Status GAS lúc rảnh, vá thêm phần đọc khác (`enabled`, `backgroundEnabled`...). */
function statusNghi(them) { return statusGas({ phase: 'idle' }, them); }

/**
 * Sidebar đã gắn listener và có status GAS rảnh; ca kiểm tự đặt `active`, `statusReady` như lúc người dùng đang đứng. `calls` ghi mọi lời gọi GAS; công tắc tổng và công tắc nền đổi giá trị GAS giữ, lệnh khác trả `ok` kèm status rảnh.
 */
function taoHanhTrinh() {
  const { hop, dom, content } = taoSidebarDongBo();
  const calls = [];
  let enabled = true, backgroundEnabled = true;
  hop.callServer = () => Promise.reject(new Error('Sidebar gọi thẳng callServer, phải đi qua fbmSyncCommand'));
  hop.fbmSyncCommand = (name, payload) => {
    calls.push({ name, payload: payload || {} });
    if (name === 'status') return Promise.resolve(statusNghi({ enabled, backgroundEnabled }));
    if (name === 'set_master') { enabled = !!payload && payload.enabled === true; return Promise.resolve({ ok: true, enabled, status: statusNghi({ enabled, backgroundEnabled }) }); }
    return Promise.resolve({ ok: true, settings: {}, status: statusNghi() });
  };
  hop.fbmSyncInstall();
  hop.FBM_SYNC_CLIENT.lastStatus = statusNghi();
  return { hop, dom, content, calls };
}

/** Nút giả mang lệnh đúng dạng bộ vẽ sinh: `data-action`, kèm `data-pick`/`data-value` khi có. */
function nutLenh(dom, action, pick, value) {
  const nut = dom.document.createElement('button');
  nut.setAttribute('data-action', action);
  if (pick !== undefined) nut.setAttribute('data-pick', pick);
  if (value !== undefined) nut.setAttribute('data-value', String(value));
  return nut;
}

module.exports = { taoHanhTrinh, bamNut, nutLenh, doiChon, goChu, choVong, statusNghi };
