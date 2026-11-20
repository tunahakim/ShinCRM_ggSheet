/**
 * Danh sách ngoại lệ đóng băng của các luật chặn lớp 1 (`2. Thiết kế đích.md` mục 5): mỗi luật là `{ khóa: số vi phạm }`. Khóa của luật quét chữ là đường dẫn tệp tính từ `1_ShinCRM_GAS/client/` (luật có nhiều loại thêm loại ở đầu: `css`, `js`, `innerHTML`...); khóa của luật cây là kịch bản (`loi:` màn lõi, `fbm:` màn đồng bộ FBM).
 *
 * Chỉ được co lại: sửa xong chỗ nào thì hạ số hoặc xóa dòng. Thêm dòng hay nâng số chỉ khi chat điều phối duyệt, kèm lý do và chặng sẽ xóa ngay tại dòng. `uiChanTran` canh tổng.
 */

module.exports = {
  'css-tep': {
    'style/status.html': 1
  },
  'style-rai': {},
  'px': {
    'css style/components.html': 63,
    'css style/frame.html': 6,
    'css style/status.html': 2,
    'js ui/renderEngine.html': 1
  },
  'margin': {
    'style/components.html': 1,
    'style/frame.html': 2,
  },
  'lop-ten-man': {
    'css style/components.html': 1,
    'css style/status.html': 16,
    'js ui/uiClassMap.html': 17
  },
  'dom-cham': {
    'classList link/selectionPoll.html': 1,
    'classList ui/combo.html': 3,
    'classList ui/inputs.html': 3,
    'classList ui/progress.html': 2,
    'classList ui/unsavedChanges.html': 4,
    'style ui/collapse.html': 3,
    'style ui/popupList.html': 6
  },
  'gia-tri-o': {
    'schema/status/notices.html': 1,
    'ui/combo.html': 1,
    'ui/inputs.html': 1
  },
  'class-name': {
    'schema/status/common.html': 26,
    'ui/collapse.html': 2,
    'ui/menu.html': 1
  },
  'layout-rieng': {
  },
  'han-gio-thong-bao': {},
  'ten-bo': {
    'schema/status/common.html': 5,
  },
  'row-group-con-la-row': {},
  'row-trong-row': {},
  'row-trong-khung-chua': {},
  'o-nhap-thieu-bind': {},
  'o-nhap-thieu-id': {},
  'builder-nhan-class': {
    // 8 → 10 ở chặng 4d (duyệt): đếm theo bảng đăng ký thấy cả Box, RowGroup, ActionStack (chung vai box). Màn còn truyền className cho ba component này (FBM, status, slots, unsavedChanges) đến hết chặng 6; mỗi nhóm chặng 6 bỏ `className` khỏi `legacyParams` khi hết người gọi.
    'ui/uiCatalog.html': 9
  }
};
