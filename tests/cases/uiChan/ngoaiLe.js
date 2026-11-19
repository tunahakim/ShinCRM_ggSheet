/**
 * Danh sách ngoại lệ đóng băng của các luật chặn lớp 1 (`2. Thiết kế đích.md` mục 5): mỗi luật là `{ khóa: số vi phạm }`. Khóa của luật quét chữ là đường dẫn tệp tính từ `1_ShinCRM_GAS/client/` (luật có nhiều loại thêm loại ở đầu: `css`, `js`, `innerHTML`...); khóa của luật cây là kịch bản (`loi:` màn lõi, `fbm:` màn đồng bộ FBM).
 *
 * Chỉ được co lại: sửa xong chỗ nào thì hạ số hoặc xóa dòng. Thêm dòng hay nâng số chỉ khi chat điều phối duyệt, kèm lý do và chặng sẽ xóa ngay tại dòng. `uiChanTran` canh tổng.
 */

module.exports = {
  'css-tep': {
    'style/slots.html': 1,
    'style/status.html': 1
  },
  'style-rai': {
    'screen/formScreen.html': 1,
    'sync/fbmSyncShell.html': 2,
    'sync/screens/settings.html': 1,
    'ui/popupList.html': 1
  },
  'px': {
    'css screen/formScreen.html': 7,
    'css style/components.html': 65,
    'css style/frame.html': 9,
    'css style/slots.html': 10,
    'css style/status.html': 2,
    'css sync/fbmSyncShell.html': 15,
    'css sync/screens/settings.html': 1,
    'css ui/popupList.html': 7,
    'js ui/renderEngine.html': 1
  },
  'margin': {
    'style/components.html': 2,
    'style/frame.html': 2,
    'sync/fbmSyncShell.html': 2,
    'ui/popupList.html': 1
  },
  'lop-ten-man': {
    'css screen/formScreen.html': 1,
    'css style/components.html': 6,
    'css style/slots.html': 28,
    'css style/status.html': 16,
    'css sync/fbmSyncShell.html': 71,
    'css sync/screens/settings.html': 10,
    'js ui/slots.html': 11,
    'js ui/uiClassMap.html': 67
  },
  'dom-cham': {
    'classList link/selectionPoll.html': 1,
    'classList sync/fbmSync.html': 2,
    'classList ui/combo.html': 3,
    'classList ui/inputs.html': 3,
    'classList ui/progress.html': 2,
    'classList ui/unsavedChanges.html': 4,
    'style ui/collapse.html': 3,
    'style ui/popupList.html': 6
  },
  'gia-tri-o': {
    'schema/status/notices.html': 1,
    'sync/fbmSync.html': 6,
    'ui/combo.html': 1,
    'ui/inputs.html': 1
  },
  'class-name': {
    'schema/status/common.html': 26,
    'screen/formScreen.html': 3,
    'sync/fbmSync.html': 5,
    'sync/fbmSyncAuditScreen.html': 52,
    'sync/fbmSyncConfigEditor.html': 14,
    'sync/fbmSyncSettingsScreen.html': 10,
    'sync/fbmSyncShell.html': 17,
    'sync/fbmSyncStatusScreen.html': 36,
    'sync/fbmSyncUiSchema.html': 103,
    'sync/screens/account.html': 6,
    'sync/screens/results.html': 6,
    'sync/screens/run.html': 23,
    'sync/screens/settings.html': 71,
    'ui/collapse.html': 2,
    'ui/menu.html': 1,
    'ui/slots.html': 15,
    'ui/unsavedChanges.html': 12
  },
  'layout-rieng': {
    'sync/fbmSyncSettingsScreen.html': 1,
    'sync/fbmSyncShell.html': 1,
    'sync/fbmSyncStatusScreen.html': 2,
    'sync/fbmSyncUiSchema.html': 8,
    'sync/screens/account.html': 8,
    'sync/screens/results.html': 4,
    'sync/screens/run.html': 10,
    'sync/screens/settings.html': 33
  },
  'han-gio-thong-bao': {
    // 1 → 2 ở chặng 4d (duyệt): luật nay bắt cả `setTimeout` gọi hàm tắt của chính thông báo này; chặng 5 (nhóm 13, Dialog và kênh thông báo chung) xóa thông báo hẹn giờ viết tay.
    'ram/bootstrap.html': 2,
    // 1 → 2 ở chặng 4d (duyệt), cùng lý do; chặng 5 (nhóm 13) xóa.
    'ui/actions.html': 2
  },
  'ten-bo': {
    'schema/status/common.html': 5,
    'sync/fbmSyncSettingsScreen.html': 1,
    'sync/fbmSyncShell.html': 2,
    'sync/fbmSyncUiSchema.html': 30,
    'sync/screens/account.html': 3,
    'sync/screens/run.html': 2,
    'sync/screens/settings.html': 3,
    'ui/unsavedChanges.html': 1
  },
  'row-group-con-la-row': {
    'fbm:settings': 11,
    'fbm:results-conflict': 1,
    'fbm:results-errors': 2,
    'fbm:results-log': 2,
    'fbm:results-summary': 3,
    'fbm:run-dang-chay': 7,
    'fbm:run': 7,
    'fbm:account': 21,
    'fbm:xung-dot': 2,
    // Thêm ở chặng 4d (duyệt): vi phạm có sẵn của slotActivityRow, chặng 6d chuyển dòng lịch sử sang ListItem thì xóa.
    'loi:view:slot-khach': 3
  },
  'row-trong-row': {
    'fbm:settings': 1,
    'fbm:account': 1,
    // Thêm ở chặng 4d (duyệt): vi phạm có sẵn của slotActivityRow, chặng 6d chuyển dòng lịch sử sang ListItem thì xóa.
    'loi:view:slot-khach': 6
  },
  'row-trong-khung-chua': {
    'fbm:settings': 16,
    'fbm:results-conflict': 1,
    'fbm:results-errors': 1,
    'fbm:results-log': 1,
    'fbm:account': 1,
    'fbm:xung-dot': 3
  },
  'o-nhap-thieu-bind': {
    'fbm:settings': 23,
    'fbm:khung': 1,
    'fbm:run-dang-chay': 2,
    'fbm:run': 2,
    'fbm:account': 8,
    'fbm:xung-dot': 3,
    'loi:activityForm': 10,
    'loi:customerForm': 19,
    'loi:noteForm': 1
  },
  'o-nhap-thieu-id': {
    'loi:activityForm': 10,
    'loi:customerForm': 19,
    'loi:noteForm': 1
  },
  'builder-nhan-class': {
    // 8 → 10 ở chặng 4d (duyệt): đếm theo bảng đăng ký thấy cả Box, RowGroup, ActionStack (chung vai box). Màn còn truyền className cho ba component này (FBM, status, slots, unsavedChanges) đến hết chặng 6; mỗi nhóm chặng 6 bỏ `className` khỏi `legacyParams` khi hết người gọi.
    'ui/uiCatalog.html': 10
  }
};
