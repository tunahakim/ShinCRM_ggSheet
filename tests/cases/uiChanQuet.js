/**
 * Luật chặn lớp 1 của phiên refactor UI (`2. Thiết kế đích.md` mục 5): mỗi luật quét `client/` hoặc cây Block hiện tại và so với danh sách ngoại lệ đóng băng ở `uiChan/ngoaiLe.js`. Vi phạm mới, số tăng, số giảm chưa hạ, tệp hết vi phạm chưa xóa đều đỏ.
 *
 * Ba cửa sau được đếm: tệp CSS ngoài tokens/components/frame (`css-tep`), khối `<style>` rải (`style-rai`), hàm tạo `className` ngoài lõi UI (`class-name`).
 * Luật cây chạy trên cây Block mà builder hiện tại thật sự sinh ra (`tests/lib/sidebar/cay-man.js`); luật "màn chỉ gọi component danh mục" tạm kiểm theo vai builder hiện tại (`ten-bo`, `ten-la` cứng), chặng 4 đổi sang bảng đăng ký.
 */

const { section, check } = require('../lib/assert');
const { compareExceptions } = require('../lib/quet/ngoai-le');
const { nguonClient } = require('../lib/quet/ui-nguon');
const { LUAT } = require('../lib/quet/ui-luat');
const { quetCay } = require('../lib/quet/ui-cay');
const { thuCay } = require('../lib/sidebar/cay-man');
const NGOAI_LE = require('./uiChan/ngoaiLe');

const TIEN_TO = '1_ShinCRM_GAS/client/';
const BO_TIEN_TO = (ra) => {
  const kq = {};
  Object.keys(ra).forEach((k) => { kq[k.replace(TIEN_TO, '')] = ra[k]; });
  return kq;
};

/** [mã luật, hàm quét chữ trên mã nguồn client]. */
const LUAT_CHU = [
  ['css-tep', LUAT.cssTep], ['style-rai', LUAT.styleRai], ['px', LUAT.px], ['margin', LUAT.margin], ['lop-ten-man', LUAT.lopTenMan],
  ['dom-cham', LUAT.domCham], ['gia-tri-o', LUAT.giaTriO], ['class-name', LUAT.classNameNgoai], ['layout-rieng', LUAT.layoutRieng],
  ['han-gio-thong-bao', LUAT.hanGioThongBao], ['ten-bo', LUAT.tenBo]
];
/** [mã luật, tên luật cây]. */
const DS_LUAT_CAY = [
  ['row-group-con-la-row', 'rowGroupNonRowChild'], ['row-trong-row', 'rowInRow'], ['row-trong-khung-chua', 'rowInContainer'],
  ['o-nhap-thieu-bind', 'inputMissingBind'], ['o-nhap-thieu-id', 'inputMissingId']
];

/** Vi phạm thật của mọi luật, `{ mã luật: { khóa: [vi phạm] } }`, khóa chữ tính từ `client/`. */
function quetTatCa() {
  const c = nguonClient();
  const ra = {};
  LUAT_CHU.forEach(([ma, quet]) => { ra[ma] = BO_TIEN_TO(quet(c)); });
  const cay = thuCay();
  DS_LUAT_CAY.forEach(([ma, ten]) => { ra[ma] = quetCay(cay, ten); });
  return ra;
}

async function chay(so) {
  section('UI chặn lớp 1: luật quét chữ và luật cây so với danh sách ngoại lệ');
  const that = quetTatCa();
  Object.keys(that).forEach((ma) => {
    const loi = compareExceptions(ma, that[ma], NGOAI_LE[ma] || {});
    check(so, ma + ': vi phạm khớp danh sách ngoại lệ', loi, []);
  });
  check(so, 'mọi luật đã quét đều có danh sách ngoại lệ', Object.keys(that).filter((ma) => !(ma in NGOAI_LE)), []);
}

module.exports = { chay, quetTatCa };
