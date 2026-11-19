/**
 * Luật cứng của lớp 1 phiên refactor UI: không có danh sách ngoại lệ, hiện đã sạch nên chỉ được giữ sạch. Cộng phép tự thử của bộ quét: mỗi bộ quét phải bắt được mẫu xấu và bỏ qua mẫu tốt, để một bộ quét hỏng không thành cái phanh giả lặng lẽ báo sạch.
 *
 * - `ten-la`: gọi tên PascalCase không phải hàm dựng của lõi hay chuẩn JavaScript.
 * - `id-trung`: `id` trùng trong một màn (trên cây Block hiện tại).
 * - khóa thông báo: mọi `noticeSet('khóa', …)` viết tay phải có trong `NOTICE_PRIORITY`.
 * - lớp bộ vẽ: mọi lớp bộ vẽ tự sinh khi vẽ các kịch bản cây (bỏ `className` màn truyền, nợ đó đếm ở `class-name`) có luật CSS trong client; lớp không luật là lớp chết hoặc gõ sai.
 * - builder từ chối `style` và khóa lạ ở mọi vai; `className` chỉ còn nhận ở component bảng đăng ký khai là tham số cũ (`legacyParams`), đếm theo bảng ở ngoại lệ `builder-nhan-class`, chặng 6 bỏ theo từng màn chuyển.
 */

const { section, check } = require('../lib/assert');
const { compareExceptions } = require('../lib/quet/ngoai-le');
const { nguonClient, moiTepClient, quetVanUi: quet, jsKhongChuoi, js, cssTepUi: css } = require('../lib/quet/ui-nguon');
const { LUAT, TEP_SO_DO, TEP_LOP_TAM } = require('../lib/quet/ui-luat');
const { LUAT_CAY, quetCay } = require('../lib/quet/ui-cay');
const { thuCay } = require('../lib/sidebar/cay-man');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const { gieoKho } = require('../lib/sidebar/kho-mau');
const { lopCoLuat } = require('../lib/quet/lop-css');
const NGOAI_LE = require('./uiChan/ngoaiLe');

const TIEN_TO = '1_ShinCRM_GAS/client/';

/** Khóa thông báo viết thẳng ở `noticeSet('…'` ngoài các tệp định nghĩa, và khóa có trong `NOTICE_PRIORITY`. */
function khoaThongBao(c, dung) {
  const la = [];
  const ra = quet(c.tep, c.nguon, js, /noticeSet\(\s*['"`][^'"`]+['"`]/);
  Object.keys(ra).forEach((t) => ra[t].forEach((v) => {
    const khoa = v.text.replace(/^noticeSet\(\s*['"`]/, '').replace(/['"`]$/, '');
    if (dung.indexOf(khoa) < 0 && khoa.indexOf('server:') !== 0) { la.push(t + ' ' + khoa); }
  }));
  return la;
}

/** Bản sao cây không còn `className` màn truyền, để chỉ còn lớp do bảng đăng ký và bộ vẽ sinh. */
const boLopMan = (n) => (Array.isArray(n) ? n.map(boLopMan) : Object.keys(n).reduce((o, k) => {
  if (k !== 'className') { o[k] = k === 'elements' && Array.isArray(n[k]) ? boLopMan(n[k]) : n[k]; }
  return o;
}, {}));

/** Lớp bộ vẽ sinh trên mọi node của mọi kịch bản mà không có luật CSS nào trong client (`thieu`: `{ lớp: [kịch bản] }`) và số lớp đã thấy (`thay`, để bộ quét hỏng không lặng lẽ báo sạch). Node mang tên slot bỏ qua vì cây slot đã là kịch bản riêng. */
function lopVeThieuCss(c) {
  const coLuat = lopCss(c);
  const hop = gieoKho(napTheoSidebar(['client/util/textNormalize.html', 'client/schema/schemaAccess.html', 'client/ram/store.html', 'client/ram/prefs.html', 'client/util/valueText.html',
    'client/schema/fieldLogic.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/screenBuild.html', 'client/ui/icons.html', 'client/ui/renderEngine.html']));
  const thieu = {}, thay = new Set();
  thuCay().forEach((kb) => kb.nodes.filter((n) => typeof n.elements !== 'string').forEach((n) => {
    const html = hop.renderNode(boLopMan(n), { entity: kb.entity, records: { customer: hop.Store.getCustomer('CUS-000001') } });
    (html.match(/class="[^"]*"/g) || []).forEach((a) => a.slice(7, -1).split(/\s+/).filter((l) => l && thay.add(l) && !coLuat.has(l)).forEach((l) => {
      thieu[l] = thieu[l] || [];
      if (thieu[l].indexOf(kb.khoa) < 0) { thieu[l].push(kb.khoa); }
    }));
  }));
  return { thieu, thay: thay.size };
}

/** Mọi lớp có luật CSS trong client. */
function lopCss(c) {
  const coLuat = new Set();
  c.tep.forEach((t) => lopCoLuat(css(c.nguon[t])).forEach((l) => coLuat.add(l)));
  return coLuat;
}

/** Tệp lớp tạm (`TEP_LOP_TAM`) dựng lớp bằng DOM nên bộ vẽ không thấy: mọi chuỗi lớp `shin-…`/`is-…` trong tệp phải có luật CSS. */
function lopTamThieuCss(c) {
  const coLuat = lopCss(c), thieu = [], thay = new Set();
  TEP_LOP_TAM.forEach((t) => (c.nguon[t].match(/['"](?:shin|is)-[\w-]+(?:\s+(?:shin|is)-[\w-]+)*['"]/g) || []).forEach((chuoi) => chuoi.slice(1, -1).split(/\s+/).forEach((l) => {
    thay.add(l);
    if (!coLuat.has(l) && thieu.indexOf(t + ' .' + l) < 0) { thieu.push(t + ' .' + l); }
  })));
  return { thieu, thay: thay.size };
}

function chayMauQuet(so) {
  const nguon = '<script>\n/* Box( chú thích */\nvar a = "Sheet (";\nBox({});\nfoo.Bar(1);\nvar x = obj.className;\n</script>\n<style>\n.shin-sync-x { margin: 4px; width: 10px; }\n</style>';
  const c = { tep: [TIEN_TO + 'x.html'], nguon: { [TIEN_TO + 'x.html']: nguon } };
  check(so, 'bộ quét tên bỏ: bắt Box( thật, bỏ chữ trong chú thích và chuỗi', (LUAT.tenBo(c)[c.tep[0]] || []).map((v) => v.line), [4]);
  check(so, 'bộ quét tên lạ: không bắt tên có chấm trước hay chữ trong chuỗi', Object.keys(LUAT.tenLa(c)), []);
  check(so, 'bộ quét className: bắt .className ngoài lõi UI', (LUAT.classNameNgoai(c)[c.tep[0]] || []).length, 1);
  check(so, 'bộ quét px: bắt số px trong CSS ngoài tokens', Object.keys(LUAT.px(c)), ['css ' + c.tep[0]]);
  check(so, 'bộ quét margin: bắt margin khác 0', (LUAT.margin(c)['' + c.tep[0]] || []).length, 1);
  check(so, 'bộ quét lớp theo tên màn: bắt shin-sync-x trong CSS', Object.keys(LUAT.lopTenMan(c)), ['css ' + c.tep[0]]);
  check(so, 'bộ quét tệp CSS: tệp ngoài ba tệp phép trong style/ là vi phạm', Object.keys(LUAT.cssTep({ tep: [TIEN_TO + 'style/slots.html', TIEN_TO + 'style/tokens.html'], nguon: {} })), [TIEN_TO + 'style/slots.html']);
  check(so, 'bộ quét <style> rải: đếm khối ngoài style/', (LUAT.styleRai(c)[c.tep[0]] || []).length, 1);
  const mau = (js2, css2) => { const t = TIEN_TO + 'y.html'; return { tep: [t], nguon: { [t]: '<SCRIPT>\n' + js2 + '\n</SCRIPT>\n<STYLE>\n' + (css2 || '') + '\n</STYLE>' }, t }; };
  const co = (c2, luat) => Object.values(LUAT[luat](c2)).reduce((n, v) => n + v.length, 0);
  check(so, 'bộ quét: <STYLE> viết hoa vẫn đếm là khối style rải', (LUAT.styleRai(mau('x;', 'a{}'))[TIEN_TO + 'y.html'] || []).length, 1);
  check(so, 'taoStyle bắt createElement style/link và link stylesheet', [co(mau("document.createElement('style');"), 'taoStyle'), co(mau('document.createElement("link");'), 'taoStyle'), co({ tep: ['z'], nguon: { z: '<link rel="stylesheet" href="a">' }, t: 'z' }, 'taoStyle')], [1, 1, 1]);
  check(so, 'domCham bắt style="..." trong chuỗi HTML và ["classList"]', [Object.keys(LUAT.domCham(mau("var h = '<p style=\"color:red\">';"))), Object.keys(LUAT.domCham(mau("el['classList'].add(x);")))], [['style ' + TIEN_TO + 'y.html'], ['classList ' + TIEN_TO + 'y.html']]);
  const soDo = { tep: [TEP_SO_DO[0]], nguon: { [TEP_SO_DO[0]]: '<script>\nb.style.top = 1;\nb.style.maxHeight = 2;\nb.classList.add(x);\n</script>' } };
  check(so, 'domCham ở tệp số đo: bỏ qua gán top/left/width/height, vẫn bắt thuộc tính .style khác; classList ở tệp lớp tạm không đếm',
    [(LUAT.domCham(soDo)['style ' + TEP_SO_DO[0]] || []).map((v) => v.line), TEP_LOP_TAM.indexOf(TEP_SO_DO[0]) >= 0 ? (LUAT.domCham(soDo)['classList ' + TEP_SO_DO[0]] || []).length : 0], [[3], 0]);
  check(so, 'classNameNgoai bắt setAttribute class và el["className"]', [co(mau("el.setAttribute('class', a);"), 'classNameNgoai'), co(mau("el['className'] = a;"), 'classNameNgoai')], [1, 1]);
  check(so, 'giaTriO bắt +=, setAttribute value, Object.assign value; bỏ ==, >=', [co(mau('el.value += a;'), 'giaTriO'), co(mau("el.setAttribute('value', a);"), 'giaTriO'), co(mau('Object.assign(el, { value: a });'), 'giaTriO'), co(mau('if (el.value == a || el.value >= 3) {}'), 'giaTriO')], [1, 1, 1, 0]);
  check(so, 'lopTenMan bắt .sync-x trong CSS dù không có tiền tố shin-', co(mau('x;', '.sync-x { color: red; }'), 'lopTenMan'), 1);
  check(so, 'khóa thông báo: bắt khóa lạ trong nháy kép và nháy ngược', khoaThongBao(mau('noticeSet("la1", 1); noticeSet(`la2`, 2); noticeSet(\'dung\', 3);'), ['dung']), [TIEN_TO + 'y.html la1', TIEN_TO + 'y.html la2']);
  const henGio = mau('var tat = sidebarBusyBegin(m, { block: true });\nfunction dong() {\n  if (a) { b(); }\n  tat();\n}\nsetTimeout(dong, 5);\nsetTimeout(function () { noticeSet(k, null); }, 5);\nsidebarBusyRun(m, function () { return new Promise(function (r) { setTimeout(r, 5); }); }, { block: true });\nsetTimeout(khac, 5);');
  check(so, 'hanGioThongBao bắt hẹn giờ gọi hàm tắt, hẹn giờ gọi noticeSet, sidebarBusyRun bọc hẹn giờ; bỏ hẹn giờ không chạm thông báo',
    (LUAT.hanGioThongBao(henGio)[henGio.t] || []).map((v) => v.line), [7, 8, 9]);
  check(so, 'jsKhongChuoi xóa ruột chuỗi, giữ số dòng', jsKhongChuoi('<script>var a = "Box(";\nb;</script>').split('\n').length, 2);
  check(so, 'css() bỏ chú thích CSS', css('<style>/* margin: 4px */ a{}</style>').indexOf('margin'), -1);
  const cayMau = { khoa: 'm', nodes: [{ role: 'box', component: 'RowGroup', elements: [{ role: 'text' }] }, { role: 'field', readonly: false }, { role: 'box', id: 'a', className: 'x' }, { role: 'box', id: 'a', className: 'y' }] };
  check(so, 'luật cây: RowGroup con không phải Row, ô nhập thiếu bind và id, id trùng đều bị bắt', [LUAT_CAY.rowGroupNonRowChild(cayMau).length, LUAT_CAY.inputMissingBind(cayMau).length, LUAT_CAY.inputMissingId(cayMau).length, LUAT_CAY.idTrung(cayMau).length], [1, 1, 1, 1]);
}

async function chay(so) {
  section('UI chặn lớp 1: luật cứng và tự thử bộ quét');
  const c = nguonClient();
  check(so, 'ten-la: không gọi tên PascalCase ngoài danh sách', Object.keys(LUAT.tenLa(c)), []);
  check(so, 'id-trung: không id trùng trong một màn', Object.keys(quetCay(thuCay(), 'idTrung')), []);
  const hop = napTheoSidebar(['client/ui/uiClassMap.html', 'client/ui/uiCatalog.html', 'client/ui/uiBuilder.html', 'client/ui/notices.html']);
  check(so, 'khóa thông báo viết tay đều có trong NOTICE_PRIORITY', khoaThongBao(c, Object.keys(hop.NOTICE_PRIORITY)), []);
  check(so, 'taoStyle: không tạo <style>/<link> bằng mã, không nhúng link stylesheet', Object.keys(LUAT.taoStyle(c)), []);
  check(so, 'client/ chỉ có tệp .html (tệp .css/.js lạ sẽ không được quét)', moiTepClient().filter((t) => !t.endsWith('.html')), []);
  const vai = Object.keys(hop.BLOCK_KEYS_BY_ROLE);
  const nhan = (khoa) => vai.filter((r) => { try { hop.Block({ [khoa]: 'x' }, r); return true; } catch (e) { return false; } });
  check(so, 'builder từ chối khóa style và khóa lạ ở mọi vai', [nhan('style'), nhan('khoaLa')], [[], []]);
  const cu = Object.keys(hop.UI_CATALOG).filter((ten) => (hop.UI_CATALOG[ten].legacyParams || []).indexOf('className') >= 0);
  const loi = compareExceptions('builder-nhan-class', (cu.length ? { 'ui/uiCatalog.html': cu } : {}), NGOAI_LE['builder-nhan-class']);
  check(so, 'builder-nhan-class: số component của bảng đăng ký còn khai className là tham số cũ khớp danh sách ngoại lệ', loi, []);
  check(so, 'component không khai className là tham số cũ thì builder từ chối className', Object.keys(hop.UI_CATALOG).filter((ten) => cu.indexOf(ten) < 0 && (() => { try { hop.uiBlock(ten, { className: 'x' }); return true; } catch (e) { return false; } })()), []);
  const lopVe = lopVeThieuCss(c);
  check(so, 'lớp bộ vẽ: mọi lớp bộ vẽ tự sinh trên các kịch bản cây có luật CSS', lopVe.thieu, {});
  check(so, 'lớp bộ vẽ: bộ quét thấy lớp thật trên các kịch bản (quá 30 lớp khác nhau)', lopVe.thay > 30, true);
  const lopTam = lopTamThieuCss(c);
  check(so, 'lớp tạm: mọi lớp tệp lớp tạm tự dựng bằng DOM có luật CSS', lopTam.thieu, []);
  check(so, 'lớp tạm: bộ quét thấy lớp thật trong tệp lớp tạm (quá 5 lớp)', lopTam.thay > 5, true);
  chayMauQuet(so);
}

module.exports = { chay };
