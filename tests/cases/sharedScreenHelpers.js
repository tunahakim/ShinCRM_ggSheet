/**
 * Hai hàm dùng chung của màn và phép chặn người viết lại chúng tại chỗ dùng: cuộn tới một khối (`dispatchScroll`) và chọn ba trạng thái đang nạp / rỗng / có dữ liệu (`slotByState`).
 *
 * Chỗ hỏng âm thầm: danh sách chưa về mà hiện "chưa có gì" (đang nạp phải thắng rỗng); một màn tự gọi `scrollIntoView` hay tự dựng chữ trạng thái rồi hai màn cùng việc chạy lệch nhau. Phép quét ở cuối giữ cho chỉ còn đúng một chỗ làm mỗi việc.
 */

const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { domGia } = require('../lib/dom-gia');
const { taoHopCat, docTep } = require('../lib/load-gas');
const { lietTrong } = require('../lib/quet/liet-tep');
const { GAS_DIR } = require('../lib/load-gas');
const { section, check, ghiLoiNap } = require('../lib/assert');

/** Tệp client được phép dựng chữ trạng thái (`tone: 'empty'`) và gọi `scrollIntoView`, kèm số lần. Mục ngoại lệ chỉ được co. */
const EMPTY_TONE_ALLOWED = { 'client/sync/fbmSyncAuditScreen.html': 1, 'client/ui/slots.html': 1 };
const SCROLL_ALLOWED = { 'client/ui/dispatch.html': 1, 'client/ui/popupList.html': 1 };

function count(files, pattern) {
  const found = {};
  files.forEach((file) => {
    const raw = docTep(file);
    if (!/<script/i.test(raw)) { return; }
    const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const n = (code.match(pattern) || []).length;
    if (n) { found[file] = n; }
  });
  return found;
}

function run(so) {
  section('Hàm dùng chung của màn: cuộn tới khối, chọn ba trạng thái');
  const dom = domGia();
  let hop;
  try {
    hop = napTheoSidebar(['client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/slots.html', 'client/ui/dispatch.html'], taoHopCat({ document: dom.document, window: {} }));
  } catch (err) { return ghiLoiNap(so, 'nạp slots và dispatch', err); }

  const spec = (over) => Object.assign({ loading: false, loadingText: 'Đang nạp', items: [1, 2], emptyText: 'Trống', build: (items) => ['d' + items.length] }, over);
  const texts = (blocks) => blocks.map((b) => b.text);
  check(so, 'có dữ liệu: gọi build với dữ liệu', hop.slotByState(spec()), ['d2']);
  check(so, 'rỗng: chữ rỗng, không gọi build', texts(hop.slotByState(spec({ items: [], build: () => { throw new Error('không được gọi'); } }))), ['Trống']);
  check(so, 'đang nạp thắng rỗng: danh sách chưa về không hiện là "trống"', texts(hop.slotByState(spec({ loading: true, items: [] }))), ['Đang nạp']);
  check(so, 'đang nạp thắng cả khi đã có dữ liệu cũ', texts(hop.slotByState(spec({ loading: true }))), ['Đang nạp']);
  check(so, 'wrap bọc chữ trạng thái, không bọc dữ liệu', [hop.slotByState(spec({ items: [], wrap: (b) => ['w:' + b[0].text] })), hop.slotByState(spec({ wrap: () => ['sai'] }))], [['w:Trống'], ['d2']]);

  const scrolled = [];
  dom.document.getElementById = (id) => (id === 'co-khoi' ? { scrollIntoView: (opt) => scrolled.push(opt.block) } : null);
  check(so, 'cuộn tới khối có trên màn: đầu khối chạm đầu vùng cuộn', [hop.dispatchScroll('co-khoi') !== null, scrolled], [true, ['start']]);
  check(so, 'khối không có trên màn hay không có id: bỏ qua và trả null', [hop.dispatchScroll('khong-co'), hop.dispatchScroll('')], [null, null]);

  // Chặn viết lại tại chỗ dùng.
  const files = lietTrong(GAS_DIR, 'client', (name) => name.endsWith('.html')).map((file) => 'client/' + file.replace(/^client\//, ''));
  check(so, 'chữ trạng thái (`tone: \'empty\'`) chỉ dựng ở `slotEmpty` và một chỗ FBM chờ dọn', count(files, /tone:\s*'empty'/g), EMPTY_TONE_ALLOWED);
  check(so, '`scrollIntoView` chỉ ở `dispatchScroll` và phép cuộn theo phím của popup', count(files, /scrollIntoView\(/g), SCROLL_ALLOWED);
  return so;
}

module.exports = { chay: run };
