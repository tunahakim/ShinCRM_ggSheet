/**
 * Hai luật khung dùng chung của form, chặn từ gốc để màn không tự vá từng chỗ:
 * một, căn lề của header màn (nút sát phải) và thanh nút đáy (căn giữa) là mặc định khai một lần ở CSS của chính thành phần đó; tệp màn và bản khai màn không được khai căn lề;
 * hai, mọi ô chọn (`Combo` gõ để lọc, `Choice` chỉ bấm) dùng chung một khung ô và một mũi tên ▾; không có luật mũi tên hay khung riêng cho từng loại.
 */

const { docTep } = require('../lib/load-gas');
const { section, check } = require('../lib/assert');

/** Ruột CSS của một tệp style, đã bỏ chú thích. */
const css = (tep) => docTep(tep).replace(/\/\*[\s\S]*?\*\//g, ' ');

/** Các luật (bộ chọn, thân) của một đoạn CSS phẳng. */
function luat(chuoi) {
  const ra = [];
  const mo = /([^{}]+)\{([^{}]*)\}/g;
  let k;
  while ((k = mo.exec(chuoi)) !== null) { ra.push({ chon: k[1].trim().replace(/\s+/g, ' '), than: k[2].trim() }); }
  return ra;
}

const TEP_MAN = ['client/screen/formScreen.html', 'client/screen/viewScreen.html', 'client/schema/screens/customerForm.html', 'client/schema/screens/activityForm.html', 'client/schema/screens/noteForm.html', 'client/schema/screens/formHeader.html', 'client/schema/screens/view.html'];
const TU_CAN_LE = /alignX|alignY|shin-l-x-|justify|text-align|margin-left|margin-right|margin:\s*0\s+auto|shin-footer-bar|shin-header-group/;

function chay(so) {
  section('uiKhungChung — căn lề header và thanh đáy là mặc định của thành phần');
  const frame = luat(css('client/style/frame.html'));
  const thanDe = (chon) => (frame.filter((r) => r.chon === chon)[0] || { than: '' }).than;
  check(so, 'nhóm cuối của header đẩy sát phải, thanh nút đáy căn giữa: khai một lần ở CSS khung',
    [/margin-left:\s*auto/.test(thanDe('.shin-header-group-end')), /justify-content:\s*center/.test(thanDe('.shin-footer-bar'))], [true, true]);
  check(so, 'tệp màn và bản khai màn không khai căn lề hay gọi thẳng lớp header/đáy',
    TEP_MAN.filter((t) => TU_CAN_LE.test(docTep(t).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*$/gm, ''))), []);

  section('uiKhungChung — một khung ô cho mọi ô chọn');
  const comp = luat(css('client/style/components.html'));
  const chon = comp.map((r) => r.chon).join(' | ');
  const khung = comp.filter((r) => /(^|, )\.shin-input(,|$)/.test(r.chon) && /\.shin-choice-trigger/.test(r.chon) && /border:/.test(r.than));
  check(so, 'viền, nền, chữ của ô nhập và nút Choice khai chung một luật', khung.length, 1);
  const muiTen = comp.filter((r) => /content:\s*'▾'/.test(r.than));
  check(so, 'đúng một luật vẽ mũi tên ▾, phục vụ cả Combo và Choice',
    [muiTen.length, muiTen[0] && /\.shin-combo::after/.test(muiTen[0].chon), muiTen[0] && /\.shin-choice::after/.test(muiTen[0].chon)], [1, true, true]);
  check(so, 'không còn lớp mũi tên riêng (`shin-choice-caret`, `shin-combo-standalone::after`) trong CSS và bộ vẽ',
    [/shin-choice-caret|shin-combo-standalone::after/.test(chon), /shin-choice-caret/.test(docTep('client/ui/renderEngine.html'))], [false, false]);
}

module.exports = { chay };
