/**
 * Đọc và quét mã nguồn giao diện `1_ShinCRM_GAS/client` cho các test chặn lớp 1 của phiên refactor UI.
 *
 * Mỗi tệp client là HTML bọc `<script>` hoặc `<style>`. Quét chữ phải biết mình đang đọc JavaScript hay CSS, và không được bắt oan chú thích: phần ngoài khối cần đọc được thay bằng khoảng trắng, xuống dòng giữ nguyên, nên số dòng báo lỗi vẫn khớp tệp thật.
 */

const fs = require('fs');
const path = require('path');
const { lietTrong } = require('./liet-tep');
const { stripComments } = require('../strip-comments');

const GOC = path.join(__dirname, '..', '..', '..');
const CLIENT = '1_ShinCRM_GAS/client';

/** Đường dẫn (từ gốc repo) của mọi tệp `.html` trong `client/`. */
function tepClient() {
  return lietTrong(GOC, CLIENT, (ten) => ten.endsWith('.html'));
}

/** Mọi tệp trong `client/` kể cả không phải `.html`, để luật cứng "chỉ có .html" thấy tệp .css/.js lạ. */
function moiTepClient() { return lietTrong(GOC, CLIENT, () => true); }

function doc(tep) { return fs.readFileSync(path.join(GOC, tep), 'utf8').replace(/\r\n/g, '\n'); }

/** Chỉ giữ nội dung các khối `<tag>…</tag>`; chỗ khác thành khoảng trắng, xuống dòng giữ lại. */
function giuKhoi(nguon, the) {
  const mo = new RegExp('<' + the + String.raw`(?:\s[^>]*)?>([\s\S]*?)</` + the + '>', 'gi');
  const ra = nguon.replace(/[^\n]/g, ' ').split('');
  let khop;
  while ((khop = mo.exec(nguon)) !== null) {
    const dau = khop.index + khop[0].indexOf('>') + 1;
    for (let i = 0; i < khop[1].length; i += 1) { ra[dau + i] = nguon[dau + i]; }
  }
  return ra.join('');
}

function boChuThichCss(css) { return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')); }

/** Mã JavaScript của tệp, đã bỏ chú thích. */
function js(nguon) { return stripComments(giuKhoi(nguon, 'script')); }

/** CSS của tệp (nội dung các khối `<style>`), đã bỏ chú thích. */
function css(nguon) { return boChuThichCss(giuKhoi(nguon, 'style')); }

/** Mã JavaScript đã bỏ chú thích và xóa ruột chuỗi (giữ dấu nháy, xuống dòng): để luật quét tên hàm không bắt chữ nằm trong câu thông báo. */
function jsKhongChuoi(nguon) {
  const ma = js(nguon);
  let ra = '';
  let dau = '';
  for (let i = 0; i < ma.length; i += 1) {
    const ch = ma[i];
    if (!dau) {
      ra += ch;
      if (ch === '"' || ch === "'" || ch === '`') { dau = ch; }
    } else if (ch === '\\') { ra += '  '; i += 1; } else if (ch === dau) { ra += ch; dau = ''; } else { ra += ch === '\n' ? '\n' : ' '; }
  }
  return ra;
}

/** Số khối `<tag>` mở trong nguồn. */
function demKhoi(nguon, the) { return (nguon.match(new RegExp('<' + the + String.raw`(?:\s[^>]*)?>`, 'gi')) || []).length; }

/**
 * Quét `bieuThuc` (cờ `g`) trong văn bản đã chuẩn bị, gom theo tệp: `{ tệp: [{ line, text }] }`. `lay(tep, nguon)` trả văn bản cần quét; `boQua(tep)` loại tệp.
 */
function quet(danhSachTep, nguonTheoTep, lay, bieuThuc, boQua) {
  const ra = {};
  danhSachTep.forEach((tep) => {
    if (boQua && boQua(tep)) { return; }
    const van = lay(nguonTheoTep[tep]);
    const mo = new RegExp(bieuThuc.source, bieuThuc.flags.indexOf('g') >= 0 ? bieuThuc.flags : bieuThuc.flags + 'g');
    let khop;
    while ((khop = mo.exec(van)) !== null) {
      if (khop[0] === '') { mo.lastIndex += 1; continue; }
      (ra[tep] = ra[tep] || []).push({ line: van.slice(0, khop.index).split('\n').length, text: khop[0].slice(0, 60) });
    }
  });
  return ra;
}

/** Đổi `{ tệp: [vi phạm] }` thành `{ tệp: số }` để so với bảng ngoại lệ; `moi` thêm tiền tố vào khóa. */
function demTheoKhoa(ra, tienTo) {
  const kq = {};
  Object.keys(ra).forEach((tep) => { kq[(tienTo || '') + tep] = ra[tep].length; });
  return kq;
}

/** Nguồn mọi tệp client theo đường dẫn, đọc một lần. */
function nguonClient() {
  const tep = tepClient();
  const nguon = {};
  tep.forEach((t) => { nguon[t] = doc(t); });
  return { tep, nguon };
}

module.exports = { moiTepClient, CLIENT, dsTepUi: tepClient, docTepUi: doc, giuKhoi, js, jsKhongChuoi, cssTepUi: css, demKhoi, quetVanUi: quet, demTheoKhoa, nguonClient, boChuThichCss };
