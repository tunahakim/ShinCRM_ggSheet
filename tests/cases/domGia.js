/** DOM giả đủ giống trình duyệt để thư viện so khớp của bộ vẽ chạy trong Node: test bộ vẽ chỉ đáng tin khi nền này đúng. */

const { taoHopCat } = require('../lib/load-gas');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { domGia } = require('../lib/dom-gia');
const { section, check, checkThrows, ghiLoiNap } = require('../lib/assert');

function chay(so) {
  section('DOM giả — cây nút, giá trị sống và thư viện so khớp');

  const dom = domGia();
  const doc = dom.document;
  const vung = doc.createElement('div'); dom.root.appendChild(vung);
  vung.innerHTML = '<p class="a b" data-x="1 &amp; 2">Chào <b>bạn</b></p><input id="o" value="cũ"><textarea id="t">dòng</textarea>';
  check(so, 'phân tích rồi in lại HTML giữ thứ tự thuộc tính, thực thể và nút chữ; textarea lấy ruột làm giá trị',
    [vung.innerHTML, vung.firstChild.childNodes.length, doc.getElementById('t').value],
    ['<p class="a b" data-x="1 &amp; 2">Chào <b>bạn</b></p><input id="o" value="cũ"><textarea id="t">dòng</textarea>', 2, 'dòng']);

  const o = doc.getElementById('o');
  o.value = 'đang gõ';
  o.setAttribute('value', 'khác');
  check(so, 'đã gõ vào ô thì đổi thuộc tính value không đổi chữ trong ô, như trình duyệt', o.value, 'đang gõ');

  check(so, 'bộ chọn hiểu thẻ, lớp, thuộc tính có nháy chứa dấu đóng, :not, con trực tiếp',
    [vung.querySelectorAll('p.a[data-x="1 & 2"] > b').length, vung.querySelectorAll('[data-x="]"]').length, vung.querySelectorAll('p:not(.c)').length],
    [1, 0, 1]);
  checkThrows(so, 'bộ chọn không hiểu thì ném lỗi, không trả rỗng im lặng', () => vung.querySelectorAll('p:first-child'), 'không hiểu bộ chọn');

  let hop;
  try {
    hop = napTheoSidebar(['client/vendor/idiomorph.html'], taoHopCat({ document: doc, window: dom.window }));
  } catch (err) { return ghiLoiNap(so, 'nạp idiomorph trên DOM giả', err); }

  vung.innerHTML = '<div id="the"><h3>Tiêu đề</h3><input id="ten" value="An"></div>';
  const the = doc.getElementById('the');
  const ten = doc.getElementById('ten');
  ten.focus(); ten.value = 'An Bình'; ten.setSelectionRange(2, 5);
  const moi = doc.createRange().createContextualFragment('<div id="the" class="moi"><h3>Tiêu đề mới</h3><input id="ten" value="An"><p>thêm</p></div>');
  hop.Idiomorph.morph(vung, moi, { morphStyle: 'innerHTML', ignoreActiveValue: true });
  check(so, 'idiomorph chạy trên DOM giả: giữ nguyên nút có id, cập nhật chữ và lớp, thêm nút mới, ô đang có con trỏ giữ chữ và vùng bôi đen',
    [doc.getElementById('the') === the, doc.getElementById('ten') === ten, the.className, the.querySelector('h3').textContent, the.querySelectorAll('p').length,
      ten.value, ten.selectionStart, ten.selectionEnd, doc.activeElement === ten],
    [true, true, 'moi', 'Tiêu đề mới', 1, 'An Bình', 2, 5, true]);
}

module.exports = { chay };
