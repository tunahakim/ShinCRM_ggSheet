/**
 * Bộ quét chữ cho các luật lớp 1 của phiên refactor UI (`2. Thiết kế đích.md` mục 5). Mỗi hàm nhận `{ tep, nguon }` (mọi tệp `client/` và nguồn của chúng) và trả `{ khóa: [vi phạm] }`, khóa là đường dẫn tệp (kèm loại khi một luật có nhiều loại), để so với danh sách ngoại lệ bằng `compareExceptions`.
 *
 * Các danh sách "lõi" dưới đây là chỗ DUY NHẤT được phép chạm thứ bị cấm; chặng 3 và 4 của phiên đổi chúng khi lõi vẽ và lõi bố cục có tệp mới, kèm lý do, chứ không thêm vào danh sách ngoại lệ.
 */

const { js, jsKhongChuoi, cssTepUi: css, demKhoi, quetVanUi: quet } = require('./ui-nguon');
const { lopCoLuat } = require('./lop-css');

const C = '1_ShinCRM_GAS/client/';
/** Ba tệp CSS được phép tồn tại trong `client/style/`. */
const CSS_CHO_PHEP = ['tokens', 'components', 'frame'].map((t) => C + 'style/' + t + '.html');
/** Nơi duy nhất được có số px. */
const TEP_TOKEN = C + 'style/tokens.html';
/** Bộ vẽ: nơi duy nhất được chạm `innerHTML`, `classList`, `.style` và ghi giá trị ô. */
const BO_VE = [C + 'ui/renderEngine.html', C + 'ui/renderControls.html', C + 'vendor/'];
/** Lõi UI: nơi duy nhất được tạo `className`, ánh xạ vai sang lớp, khai bố cục. Thư viện trong `client/vendor/` là một phần của bộ vẽ, chép nguyên văn nên không theo luật đặt tên của repo. */
const LOI_UI = ['uiCatalog', 'uiBuilder', 'uiComponents', 'uiClassMap', 'renderEngine', 'renderControls', 'screenBuild'].map((t) => C + 'ui/' + t + '.html').concat([C + 'vendor/']);
/** Tệp định nghĩa hạ tầng thông báo và dải chờ, được dùng hẹn giờ. */
const LOI_THONG_BAO = [C + 'ui/notices.html', C + 'ui/progress.html'];
/** Các từ tên màn không được nằm trong tên lớp CSS (tách theo dấu gạch ngang). */
const TU_TEN_MAN = ['sync', 'status', 'act', 'fbm', 'note', 'conflict', 'audit', 'issues', 'customer', 'activity'];
/** Tên hàm dựng của lõi và tên chuẩn của JavaScript; mọi tên PascalCase được gọi phải thuộc một trong hai. Bảng đăng ký danh mục ở chặng 4 thay danh sách đầu. */
/** Tên đã bỏ: màn không được gọi (luật `ten-bo`). Đứng trong danh sách tên dựng để một lần gọi chỉ bị đếm ở luật này, không đếm hai lần ở `ten-la`. */
const TEN_BO = ['Box', 'Empty', 'StandaloneField'];
/** Tên dựng màn được gọi: mọi dòng của bảng đăng ký `UI_CATALOG` (đọc thẳng từ nguồn, nên thêm component vào bảng là màn gọi được, không phải sửa thêm ở đây), hàm nền `Block`, và tên đã bỏ. */
const HAM_DUNG = ['Block'].concat(tenTrongBang(), TEN_BO);
const HAM_JS = ['String', 'Number', 'Boolean', 'Error', 'TypeError', 'RangeError', 'Date', 'Object', 'Array', 'Promise', 'RegExp', 'Symbol', 'Map', 'Set', 'Function', 'Proxy', 'Intl', 'Event', 'CustomEvent', 'MutationObserver'];

/** Tên các dòng của `UI_CATALOG`: mỗi dòng bảng bắt đầu bằng hai dấu cách, tên PascalCase rồi `: {`. */
function tenTrongBang() {
  const nguon = require('fs').readFileSync(require('path').join(__dirname, '../../..', C, 'ui/uiCatalog.html'), 'utf8');
  const bang = nguon.slice(nguon.indexOf('var UI_CATALOG = {'));
  const ten = (bang.slice(0, bang.indexOf('\n};')).match(/^ {2}[A-Z]\w+(?=: \{)/gm) || []).map((t) => t.trim());
  if (!ten.length) { throw new Error('Không đọc được dòng nào của UI_CATALOG trong uiCatalog.html; bộ quét tên không biết tên nào hợp lệ.'); }
  return ten;
}

/** Phần tử kết thúc bằng `/` là cả một thư mục (thư viện chép vào `client/vendor/` là một phần của bộ vẽ). */
const khopTep = (ds) => (tep) => ds.some((d) => (d.endsWith('/') ? tep.startsWith(d) : d === tep));
const quetJs = (c, bt, boQua) => quet(c.tep, c.nguon, js, bt, boQua);
/** Quét mã đã xóa ruột chuỗi, cho luật về tên hàm và lời gọi (chữ trong câu thông báo không tính). */
const quetMa = (c, bt, boQua) => quet(c.tep, c.nguon, jsKhongChuoi, bt, boQua);
const quetCss = (c, bt, boQua) => quet(c.tep, c.nguon, css, bt, boQua);

/** Gộp nhiều kết quả quét vào một bảng, khóa thêm loại ở đầu (`loại␣tệp`). */
function gop(cacLoai) {
  const ra = {};
  Object.keys(cacLoai).forEach((loai) => Object.keys(cacLoai[loai]).forEach((tep) => { ra[loai + ' ' + tep] = cacLoai[loai][tep]; }));
  return ra;
}

/** Bỏ vi phạm không qua được `giu`; tệp hết vi phạm thì bỏ khỏi bảng. */
function loc(ra, giu) {
  Object.keys(ra).forEach((t) => {
    ra[t] = ra[t].filter(giu);
    if (!ra[t].length) { delete ra[t]; }
  });
  return ra;
}

/** Gộp nhiều kết quả quét cùng khóa tệp vào một bảng (mỗi tệp một danh sách, sắp theo dòng). */
function gopTep(...cacBang) {
  const ra = {};
  cacBang.forEach((b) => Object.keys(b).forEach((t) => { ra[t] = (ra[t] || []).concat(b[t]); }));
  Object.keys(ra).forEach((t) => ra[t].sort((a, b) => a.line - b.line));
  return ra;
}

const LUAT = {
  /** Tệp CSS trong `client/style/` ngoài ba tệp được phép: mỗi tệp tính một vi phạm. */
  cssTep(c) {
    const ra = {};
    c.tep.filter((t) => t.indexOf(C + 'style/') === 0 && CSS_CHO_PHEP.indexOf(t) < 0).forEach((t) => { ra[t] = [{ line: 1, text: 'tệp CSS ngoài tokens/components/frame' }]; });
    return ra;
  },
  /** Khối `<style>` nằm ngoài `client/style/`: mỗi khối là một vi phạm. */
  styleRai(c) {
    const ra = {};
    c.tep.filter((t) => t.indexOf(C + 'style/') !== 0).forEach((t) => {
      const n = demKhoi(c.nguon[t], 'style');
      if (n) { ra[t] = Array.from({ length: n }, () => ({ line: 1, text: '<style>' })); }
    });
    return ra;
  },
  /** Số px ngoài `tokens.html`, trong cả CSS lẫn JavaScript. */
  px(c) {
    const bt = /-?\d*\.?\d+px\b/;
    return gop({ css: quetCss(c, bt, khopTep([TEP_TOKEN])), js: quetJs(c, bt, khopTep([TEP_TOKEN])) });
  },
  /** `margin` khác 0 trong CSS: khai báo `margin`, `margin-top`... có giá trị không phải toàn số 0. */
  margin(c) {
    const ra = quetCss(c, /margin(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?\s*:\s*[^;}]+/);
    return loc(ra, (v) => !/:\s*(?:0(?:px)?\s*)+$/.test(v.text.replace(/!important/, '').trim()));
  },
  /** Tên lớp chứa tên màn, tính ở mọi nơi nhắc `shin-…` (CSS lẫn chuỗi JavaScript). */
  lopTenMan(c) {
    const ra = {};
    const coTen = (ten) => ten.replace(/^shin-/, '').split('-').some((tu) => TU_TEN_MAN.indexOf(tu) >= 0);
    const kqJs = loc(quet(c.tep, c.nguon, js, /shin-[a-z0-9-]+/), (v) => coTen(v.text));
    Object.keys(kqJs).forEach((t) => { ra['js ' + t] = kqJs[t]; });
    c.tep.forEach((t) => {
      const xau = lopCoLuat(css(c.nguon[t])).filter(coTen);
      if (!xau.length) { return; }
      const mo = new RegExp(String.raw`\.(?:${xau.map((x) => x.replace(/-/g, String.raw`\-`)).join('|')})(?![\w-])`, 'g');
      const kq = quet([t], c.nguon, css, mo);
      if (kq[t]) { ra['css ' + t] = kq[t]; }
    });
    return ra;
  },
  /** `innerHTML`, `classList`, `.style` ngoài bộ vẽ; mỗi loại đếm riêng theo tệp. */
  domCham(c) {
    const boQua = khopTep(BO_VE);
    return gop({
      innerHTML: quetMa(c, /\b(?:innerHTML|outerHTML)\b|insertAdjacentHTML/, boQua),
      classList: gopTep(quetMa(c, /\.classList\b/, boQua), quetJs(c, /\[\s*['"]classList['"]\s*\]/, boQua)),
      style: gopTep(quetJs(c, /\.style\b|setAttribute\(\s*['"]style['"]|\.cssText\b|\[\s*['"]style['"]\s*\]/, boQua), quetJs(c, /(?<![.\w$])style\s*=\s*["'\\]/, boQua))
    });
  },
  /** Ghi giá trị hoặc trạng thái chọn của ô thẳng vào DOM ngoài bộ vẽ. */
  giaTriO(c) {
    const boQua = khopTep(BO_VE);
    return gopTep(
      quetMa(c, /\.(?:value|checked)\s*(?:\*\*|<<|>>>?|\?\?|\|\||&&|[-+*/%&|^])?=(?!=)/, boQua),
      quetJs(c, /setAttribute\(\s*['"](?:value|checked)['"]/, boQua),
      quetMa(c, /Object\.assign\([^;]*?\b(?:value|checked)\s*:/, boQua)
    );
  },
  /** Hàm tạo `className`: mọi `className`, `*Class`, `classes`, `uiClassJoin` ngoài lõi UI. */
  classNameNgoai(c) {
    const boQua = khopTep(LOI_UI);
    return gopTep(quetMa(c, /\b\w*(?:[Cc]lass(?:es|Name)?|ClassJoin)\b/, boQua), quetJs(c, /setAttribute\(\s*['"]class['"]|\[\s*['"](?:className|classList)['"]\s*\]/, boQua));
  },
  /** Hàm layout riêng của module: khóa `layout` ngoài lõi UI. */
  layoutRieng(c) { return quetMa(c,/\blayout\b/, khopTep(LOI_UI)); },
  /** Thông báo hẹn giờ tắt viết tay: nút bận không chặn (`block: false`) dùng làm thông báo, ngoài lõi thông báo. */
  hanGioThongBao(c) { return quetMa(c,/sidebarBusyBegin\([^;]*block\s*:\s*false/, khopTep(LOI_THONG_BAO)); },
  /** Tạo thẻ `<style>`/`<link>` bằng mã, hoặc nhúng `<link rel=stylesheet>` ở thân HTML: cửa sau thứ tư của CSS (lỗi cứng). Phần `<link>` quét cả nguồn vì nằm ngoài `<script>`. */
  taoStyle(c) {
    return gopTep(
      quetJs(c, /createElement(?:NS)?\([^)]*['"](?:style|link)['"]/i),
      quet(c.tep, c.nguon, (n) => n, /<link\b[^>]*rel\s*=\s*["']?stylesheet/i)
    );
  },
  /** Tên PascalCase được gọi mà không phải hàm dựng của lõi hay chuẩn JavaScript (lỗi cứng, không có ngoại lệ). */
  tenLa(c) {
    return loc(quetMa(c, /(?<![\w.\\$])[A-Z][A-Za-z0-9]+\s*\(/, khopTep(LOI_UI)), (v) => {
      const ten = v.text.replace(/\s*\($/, '');
      return HAM_DUNG.indexOf(ten) < 0 && HAM_JS.indexOf(ten) < 0;
    });
  },
  /** Gọi tên đã chốt bỏ ở danh mục đích (mục 4): `Box` thành Block mang `id`, `Empty` bỏ, `StandaloneField` gộp vào `Field`. */
  tenBo(c) { return quetMa(c, new RegExp('(?<![\\w.$])(?:' + TEN_BO.join('|') + ')\\s*\\('), khopTep(LOI_UI)); }
};

module.exports = { LUAT, CSS_CHO_PHEP, TEP_TOKEN, BO_VE, LOI_UI, LOI_THONG_BAO, TU_TEN_MAN, HAM_DUNG, HAM_JS, TEN_BO };
