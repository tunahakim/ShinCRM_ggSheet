/**
 * Luật cấu trúc kiểm trên cây Block (thiết kế đích mục 3.3 và mục 2): mỗi hàm nhận một kịch bản `{ khoa, nodes }` và trả danh sách vi phạm `{ line, text }`; `line` là 0 vì cây không có số dòng, `text` mô tả node.
 *
 * Nhận diện RowGroup và khung chứa theo cách builder hiện tại dựng chúng (lớp `shin-row-group`, vai `card`); khi chặng 4 đổi cách dựng thì đổi hai hàm nhận diện này, không đổi luật.
 */

const laRowGroup = (n) => n.role === 'box' && String(n.className || '').split(/\s+/).indexOf('shin-row-group') >= 0;
const laKhungChua = (n) => n.role === 'card';
const moTa = (n) => ({ line: 0, text: n.role + (n.id ? '#' + n.id : '') + (n.className ? '.' + String(n.className).split(/\s+/)[0] : '') });
const con = (n) => (Array.isArray(n.elements) ? n.elements : []);

/** Ô nhập: ô trường không chỉ đọc, control độc lập (ô nhập, công tắc, chọn, radio), ô đánh dấu. */
const laONhap = (n) => (n.role === 'field' && n.readonly !== true) || n.role === 'standaloneControl' || n.role === 'check';

const LUAT_CAY = {
  /** Con của RowGroup phải là Row. */
  rowGroupConLaRow: (kb) => kb.nodes.filter(laRowGroup).reduce((ra, g) => ra.concat(con(g).filter((c) => c.role !== 'row').map(moTa)), []),
  /** Row không chứa trực tiếp Row. */
  rowTrongRow: (kb) => kb.nodes.filter((n) => n.role === 'row').reduce((ra, r) => ra.concat(con(r).filter((c) => c.role === 'row').map(moTa)), []),
  /** Row không nằm thẳng trong khung chứa (Card). */
  rowTrongKhungChua: (kb) => kb.nodes.filter(laKhungChua).reduce((ra, k) => ra.concat(con(k).filter((c) => c.role === 'row').map(moTa)), []),
  /** Ô nhập phải khai `bind`. */
  oNhapThieuBind: (kb) => kb.nodes.filter((n) => laONhap(n) && !n.bind).map(moTa),
  /** Ô nhập phải có `id`. */
  oNhapThieuId: (kb) => kb.nodes.filter((n) => laONhap(n) && !n.id).map(moTa),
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

module.exports = { LUAT_CAY, quetCay, laRowGroup, laKhungChua, laONhap };
