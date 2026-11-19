/**
 * Trần của danh sách ngoại lệ lớp 1 (`uiChan/ngoaiLe.js`): số dòng và tổng số vi phạm của từng luật không được vượt trần, và trần phải hạ theo khi danh sách co lại. Nhờ vậy sửa lén danh sách ngoại lệ để nuốt vi phạm mới (nâng số, thêm dòng) đỏ ở đây dù `uiChanQuet` đã khớp, và danh sách chỉ có một chiều đi: co lại.
 *
 * Chạy `node tests/run.js --verbose` để in bảng đếm mỗi luật; số trong bảng là thước đo tiến độ của phiên.
 */

const { section, check } = require('../lib/assert');
const NGOAI_LE = require('./uiChan/ngoaiLe');

/** Trần đo lúc đóng băng chặng 2: `[số dòng, tổng vi phạm]`. Chỉ được hạ. */
const TRAN = {
  'css-tep': [2, 2], 'style-rai': [4, 5], px: [9, 121], margin: [4, 7], 'lop-ten-man': [9, 211], 'dom-cham': [14, 51],
  'gia-tri-o': [6, 11], 'class-name': [19, 494], 'layout-rieng': [8, 74], 'han-gio-thong-bao': [2, 2], 'ten-bo': [10, 50],
  'row-group-con-la-row': [9, 116], 'row-trong-row': [2, 2], 'row-trong-khung-chua': [6, 23], 'o-nhap-thieu-bind': [9, 71],
  'o-nhap-thieu-id': [3, 30], 'builder-nhan-class': [1, 9]
};

const dem = (ds) => [Object.keys(ds).length, Object.keys(ds).reduce((t, k) => t + ds[k], 0)];

/** Dòng báo lỗi của một luật: vượt trần, hoặc đã dưới trần mà chưa hạ. */
function soTran(ma, ds, tran) {
  if (!tran) { return [ma + ': luật chưa có trần, thêm vào TRAN']; }
  const [dong, tong] = dem(ds);
  const ra = [];
  if (dong > tran[0] || tong > tran[1]) { ra.push(ma + ': danh sách ngoại lệ dài thêm (' + dong + ' dòng, ' + tong + ' vi phạm; trần ' + tran[0] + ', ' + tran[1] + ')'); }
  if (dong < tran[0] || tong < tran[1]) { ra.push(ma + ': danh sách đã co (' + dong + ', ' + tong + '), hạ trần trong TRAN xuống đúng số này'); }
  return ra;
}

async function chay(so) {
  section('UI chặn lớp 1: trần danh sách ngoại lệ và bảng đếm');
  const loi = [];
  Object.keys(NGOAI_LE).forEach((ma) => { soTran(ma, NGOAI_LE[ma], TRAN[ma]).forEach((l) => loi.push(l)); });
  Object.keys(TRAN).filter((ma) => !(ma in NGOAI_LE)).forEach((ma) => loi.push(ma + ': trần còn đó mà danh sách đã xóa, xóa trần'));
  check(so, 'danh sách ngoại lệ không dài thêm và trần theo kịp khi co lại', loi, []);
  check(so, 'phép so trần bắt: dài thêm, đã co, luật chưa có trần', [soTran('a', { x: 3 }, [1, 2]).length, soTran('a', { x: 1 }, [1, 2]).length, soTran('a', {}, undefined).length], [1, 1, 1]);
  if (process.argv.includes('--verbose')) {
    console.log('  Bảng đếm ngoại lệ lớp 1 (dòng / vi phạm):');
    Object.keys(NGOAI_LE).forEach((ma) => { const [d, t] = dem(NGOAI_LE[ma]); console.log('    ' + ma.padEnd(24) + String(d).padStart(3) + ' / ' + t); });
    const tong = Object.keys(NGOAI_LE).reduce((a, ma) => { const [d, t] = dem(NGOAI_LE[ma]); return [a[0] + d, a[1] + t]; }, [0, 0]);
    console.log('    ' + 'TỔNG'.padEnd(24) + String(tong[0]).padStart(3) + ' / ' + tong[1]);
  }
}

module.exports = { chay, dem };
