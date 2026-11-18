/**
 * Bộ chọn CSS của DOM giả: danh sách cách nhau dấu phẩy, mỗi bộ gồm các phần ghép bằng khoảng trắng hoặc `>`, mỗi phần là thẻ, #id, .lớp, [thuộc tính], [thuộc tính="giá trị"], :not(...). Bộ chọn không hiểu thì ném lỗi, không trả "không khớp" im lặng.
 */


const BO_NHO = new Map();
function tachCap(s, ky) {
  const ra = []; let sau = 0; let ngoac = 0; let nhay = '';
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (nhay) { if (c === nhay) { nhay = ''; } continue; }
    if (c === '"' || c === "'") { nhay = c; continue; }
    if (c === '[' || c === '(') { ngoac += 1; } else if (c === ']' || c === ')') { ngoac -= 1; } else if (c === ky && ngoac === 0) { ra.push(s.slice(sau, i)); sau = i + 1; }
  }
  ra.push(s.slice(sau));
  return ra;
}
/** Phần ruột từ vị trí `tu` tới dấu đóng `dong` cùng cấp, bỏ qua chữ trong nháy và ngoặc lồng. */
function ruotDong(s, tu, dong) {
  const mo = dong === ']' ? '[' : '(';
  let sau = 0; let nhay = '';
  for (let i = tu; i < s.length; i += 1) {
    const c = s[i];
    if (nhay) { if (c === nhay) { nhay = ''; } continue; }
    if (c === '"' || c === "'") { nhay = c; } else if (c === mo) { sau += 1; } else if (c === dong) { if (sau === 0) { return s.slice(tu, i); } sau -= 1; }
  }
  throw new Error('DOM giả không hiểu bộ chọn "' + s + '": thiếu dấu đóng ' + dong);
}
function phanTichPhan(s) {
  const phan = { tag: null, id: null, lop: [], attr: [], not: [] };
  let i = 0;
  const ten = () => { const m = /^[-\w\u00c0-\uffff]+/.exec(s.slice(i)); if (!m) { throw new Error('DOM giả không hiểu bộ chọn "' + s + '"'); } i += m[0].length; return m[0]; };
  if (/^[a-z*]/i.test(s)) { const t = s[0] === '*' ? (i += 1, '*') : ten(); if (t !== '*') { phan.tag = t.toUpperCase(); } }
  while (i < s.length) {
    const c = s[i];
    if (c === '#') { i += 1; phan.id = ten(); } else if (c === '.') { i += 1; phan.lop.push(ten()); } else if (c === '[') {
      const dong = ruotDong(s, i + 1, ']');
      const m = /^\s*([-\w:]+)\s*(?:([~^$*|]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]*)))?\s*$/.exec(dong);
      if (!m) { throw new Error('DOM giả không hiểu bộ chọn thuộc tính "[' + dong + ']"'); }
      phan.attr.push({ ten: m[1], toan: m[2] || null, giaTri: m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : m[5] });
      i += dong.length + 2;
    } else if (s.slice(i, i + 5) === ':not(') {
      const ruot = ruotDong(s, i + 5, ')');
      phan.not.push(phanTichBoChon(ruot));
      i += 5 + ruot.length + 1;
    } else { throw new Error('DOM giả không hiểu bộ chọn "' + s + '"'); }
  }
  return phan;
}
/** Tách một bộ chọn thành các phần và dấu nối `>`: chỉ tách ở khoảng trắng và `>` nằm ngoài nháy và ngoặc. */
function tachMoc(bo) {
  const ra = []; let cur = ''; let ngoac = 0; let nhay = '';
  const day = () => { if (cur) { ra.push(cur); cur = ''; } };
  for (const c of String(bo)) {
    if (nhay) { cur += c; if (c === nhay) { nhay = ''; } continue; }
    if (c === '"' || c === "'") { nhay = c; cur += c; continue; }
    if (c === '[' || c === '(') { ngoac += 1; } else if (c === ']' || c === ')') { ngoac -= 1; }
    if (ngoac === 0 && /\s/.test(c)) { day(); continue; }
    if (ngoac === 0 && c === '>') { day(); ra.push('>'); continue; }
    cur += c;
  }
  day();
  return ra;
}
function phanTichBoChon(sel) {
  const khoa = String(sel);
  if (BO_NHO.has(khoa)) { return BO_NHO.get(khoa); }
  const nhom = tachCap(khoa, ',').map((bo) => {
    const chuoi = [];
    const manh = tachMoc(bo);
    let noi = ' ';
    manh.forEach((m) => { if (m === '>') { noi = '>'; return; } chuoi.push({ noi: noi, phan: phanTichPhan(m) }); noi = ' '; });
    if (!chuoi.length) { throw new Error('DOM giả nhận bộ chọn rỗng'); }
    return chuoi;
  });
  BO_NHO.set(khoa, nhom);
  return nhom;
}
function khopPhan(el, p) {
  if (p.tag && el.tagName !== p.tag) { return false; }
  if (p.id !== null && el.id !== p.id) { return false; }
  if (p.lop.length) { const lop = el.className.split(/\s+/); if (!p.lop.every((l) => lop.indexOf(l) >= 0)) { return false; } }
  if (!p.attr.every((a) => {
    if (!el.hasAttribute(a.ten)) { return false; }
    const v = el.getAttribute(a.ten);
    if (!a.toan) { return true; }
    if (a.toan === '=') { return v === a.giaTri; }
    if (a.toan === '^=') { return v.startsWith(a.giaTri); }
    if (a.toan === '$=') { return v.endsWith(a.giaTri); }
    if (a.toan === '*=') { return v.indexOf(a.giaTri) >= 0; }
    if (a.toan === '~=') { return v.split(/\s+/).indexOf(a.giaTri) >= 0; }
    return v === a.giaTri || v.startsWith(a.giaTri + '-');
  })) { return false; }
  return p.not.every((nhom) => !khopNhom(el, nhom, null));
}
function khopChuoi(el, chuoi, k, goc) {
  if (!khopPhan(el, chuoi[k].phan)) { return false; }
  if (k === 0) { return true; }
  const noi = chuoi[k].noi;
  for (let cha = el.parentNode; cha && cha.nodeType === 1 && cha !== goc; cha = cha.parentNode) {
    if (khopChuoi(cha, chuoi, k - 1, goc)) { return true; }
    if (noi === '>') { return false; }
  }
  return false;
}
function khopNhom(el, nhom, goc) { return nhom.some((chuoi) => khopChuoi(el, chuoi, chuoi.length - 1, goc)); }

module.exports = { phanTichBoChon, khopNhom };
