/**
 * Luật cấu trúc kiểm trên cây Block (thiết kế đích mục 3.3 và mục 2): mỗi hàm nhận một kịch bản `{ khoa, nodes }` và trả danh sách vi phạm `{ line, text }`; `line` là 0 vì cây không có số dòng, `text` mô tả node.
 *
 * Năm luật cấu trúc lấy từ validator lõi `uiTreeViolations` (`client/ui/uiCatalog.html`), nhận diện RowGroup, khung chứa, ô nhập theo bảng đăng ký; test không tự viết lại luật. Riêng `idTrung` là luật của bộ quét vì cần so nội dung giữa các node.
 */

const { napTheoSidebar } = require('../sidebar/nap-sidebar');

let loi = null;
/** Validator lõi, nạp một lần. */
const viPham = (nodes) => { loi = loi || napTheoSidebar(['client/ui/uiCatalog.html']); return loi.uiTreeViolations(nodes); };
const moTa = (n) => ({ line: 0, text: (n.component || n.role) + (n.id ? '#' + n.id : '') + (n.className ? '.' + String(n.className).split(/\s+/)[0] : '') });
const con = (n) => (Array.isArray(n.elements) ? n.elements : []);
const tuLoi = (ten) => (kb) => viPham(kb.nodes)[ten].map(moTa);

const LUAT_CAY = {
  /** Con của RowGroup phải là Row. */
  rowGroupNonRowChild: tuLoi('rowGroupNonRowChild'),
  /** Row không chứa trực tiếp Row. */
  rowInRow: tuLoi('rowInRow'),
  /** Row không nằm thẳng trong khung chứa (Card). */
  rowInContainer: tuLoi('rowInContainer'),
  /** Ô nhập phải khai `bind`. */
  inputMissingBind: tuLoi('inputMissingBind'),
  /** Ô nhập phải có `id`. */
  inputMissingId: tuLoi('inputMissingId'),
  /** `id` không trùng trong một màn. Hai node giống hệt nhau (cùng vai, lớp, chữ, con) là một khối dựng hai lần rồi bỏ một (màn FBM dựng khối bọc rồi chỉ lấy ruột), không tính là trùng; chỉ tính trùng khi nội dung khác nhau. */
  idTrung: (kb) => {
    const dau = (n) => JSON.stringify([n.role, n.className, n.text, n.label, con(n).map((c) => [c.role, c.id, c.text])]);
    const theoId = {};
    kb.nodes.forEach((n) => { if (n.id) { (theoId[n.id] = theoId[n.id] || []).push(dau(n)); } });
    return Object.keys(theoId).filter((id) => new Set(theoId[id]).size > 1).map((id) => ({ line: 0, text: 'id ' + id + ' x' + theoId[id].length }));
  }
};

/** Chạy một luật trên mọi kịch bản, gom thành `{ khóa kịch bản: [vi phạm] }` (bỏ kịch bản sạch). */
function quetCay(thuCay, ten) {
  const ra = {};
  thuCay.forEach((kb) => { const v = LUAT_CAY[ten](kb); if (v.length) { ra[kb.khoa] = v; } });
  return ra;
}

module.exports = { LUAT_CAY, quetCay };
