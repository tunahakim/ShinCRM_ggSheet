/**
 * Luật cứng của lớp 1 phiên refactor UI: không có danh sách ngoại lệ, hiện đã sạch nên chỉ được giữ sạch. Cộng phép tự thử của bộ quét: mỗi bộ quét phải bắt được mẫu xấu và bỏ qua mẫu tốt, để một bộ quét hỏng không thành cái phanh giả lặng lẽ báo sạch.
 *
 * - `ten-la`: gọi tên PascalCase không phải hàm dựng của lõi hay chuẩn JavaScript.
 * - `id-trung`: `id` trùng trong một màn (trên cây Block hiện tại).
 * - khóa thông báo: mọi `noticeSet('khóa', …)` viết tay phải có trong `NOTICE_PRIORITY`.
 * - builder từ chối `style` và khóa lạ ở mọi vai; `className` hiện còn được nhận (ngoại lệ ở `uiChan/ngoaiLe.js`, bịt ở chặng 4).
 */

const { section, check } = require('../lib/assert');
const { compareExceptions } = require('../lib/quet/ngoai-le');
const { nguonClient, quetVanUi: quet, jsKhongChuoi, js, cssTepUi: css } = require('../lib/quet/ui-nguon');
const { LUAT } = require('../lib/quet/ui-luat');
const { LUAT_CAY, quetCay } = require('../lib/quet/ui-cay');
const { thuCay } = require('../lib/sidebar/cay-man');
const { napTheoSidebar } = require('../lib/sidebar/nap-sidebar');
const NGOAI_LE = require('./uiChan/ngoaiLe');

const TIEN_TO = '1_ShinCRM_GAS/client/';

/** Khóa thông báo viết thẳng ở `noticeSet('…'` ngoài các tệp định nghĩa, và khóa có trong `NOTICE_PRIORITY`. */
function khoaThongBao(c, hop) {
  const dung = Object.keys(hop.NOTICE_PRIORITY);
  const la = [];
  const ra = quet(c.tep, c.nguon, js, /noticeSet\(\s*'[^']+'/);
  Object.keys(ra).forEach((t) => ra[t].forEach((v) => {
    const khoa = v.text.replace(/^noticeSet\(\s*'/, '').replace(/'$/, '');
    if (dung.indexOf(khoa) < 0 && khoa.indexOf('server:') !== 0) { la.push(t + ' ' + khoa); }
  }));
  return la;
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
  check(so, 'jsKhongChuoi xóa ruột chuỗi, giữ số dòng', jsKhongChuoi('<script>var a = "Box(";\nb;</script>').split('\n').length, 2);
  check(so, 'css() bỏ chú thích CSS', css('<style>/* margin: 4px */ a{}</style>').indexOf('margin'), -1);
  const cayMau = { khoa: 'm', nodes: [{ role: 'box', className: 'shin-row-group', elements: [{ role: 'text' }] }, { role: 'field', readonly: false }, { role: 'box', id: 'a', className: 'x' }, { role: 'box', id: 'a', className: 'y' }] };
  check(so, 'luật cây: RowGroup con không phải Row, ô nhập thiếu bind và id, id trùng đều bị bắt', [LUAT_CAY.rowGroupConLaRow(cayMau).length, LUAT_CAY.oNhapThieuBind(cayMau).length, LUAT_CAY.oNhapThieuId(cayMau).length, LUAT_CAY.idTrung(cayMau).length], [1, 1, 1, 1]);
}

async function chay(so) {
  section('UI chặn lớp 1: luật cứng và tự thử bộ quét');
  const c = nguonClient();
  check(so, 'ten-la: không gọi tên PascalCase ngoài danh sách', Object.keys(LUAT.tenLa(c)), []);
  check(so, 'id-trung: không id trùng trong một màn', Object.keys(quetCay(thuCay(), 'idTrung')), []);
  const hop = napTheoSidebar(['client/ui/uiClassMap.html', 'client/ui/uiBuilder.html', 'client/ui/notices.html']);
  check(so, 'khóa thông báo viết tay đều có trong NOTICE_PRIORITY', khoaThongBao(c, hop), []);
  const vai = Object.keys(hop.BLOCK_KEYS_BY_ROLE);
  const nhan = (khoa) => vai.filter((r) => { try { hop.Block({ [khoa]: 'x' }, r); return true; } catch (e) { return false; } });
  check(so, 'builder từ chối khóa style và khóa lạ ở mọi vai', [nhan('style'), nhan('khoaLa')], [[], []]);
  const loi = compareExceptions('builder-nhan-class', (nhan('className').length ? { 'ui/uiBuilder.html': nhan('className') } : {}), NGOAI_LE['builder-nhan-class']);
  check(so, 'builder-nhan-class: số vai còn nhận className khớp danh sách ngoại lệ', loi, []);
  chayMauQuet(so);
}

module.exports = { chay };
