/**
 * Danh sách ngoại lệ đóng băng của các luật chặn lớp 1 (`2. Thiết kế đích.md` mục 5): mỗi luật là `{ khóa: số vi phạm }`. Khóa của luật quét chữ là đường dẫn tệp tính từ `1_ShinCRM_GAS/client/` (luật có nhiều loại thêm loại ở đầu: `css`, `js`, `innerHTML`...); khóa của luật cây là kịch bản (`loi:` màn lõi, `fbm:` màn đồng bộ FBM).
 *
 * Chỉ được co lại: sửa xong chỗ nào thì hạ số hoặc xóa dòng, không thêm dòng, không nâng số. `uiChanTran` canh tổng.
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
    'css style/components.html': 69,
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
    'css style/components.html': 8,
    'css style/slots.html': 28,
    'css style/status.html': 16,
    'css sync/fbmSyncShell.html': 74,
    'css sync/screens/settings.html': 10,
    'js ui/slots.html': 11,
    'js ui/uiBuilder.html': 1,
    'js ui/uiClassMap.html': 67
  },
  'dom-cham': {
    'classList link/selectionPoll.html': 1,
    'classList sync/fbmSync.html': 2,
    'classList ui/combo.html': 3,
    'classList ui/fieldInvalid.html': 5,
    'classList ui/inputs.html': 3,
    'classList ui/listPicker.html': 2,
    'classList ui/popupList.html': 11,
    'classList ui/progress.html': 2,
    'classList ui/unsavedChanges.html': 4,
    'innerHTML ui/search.html': 2,
    'style ui/collapse.html': 3,
    'style ui/inputs.html': 2,
    'style ui/popupList.html': 10,
    'style ui/progress.html': 1
  },
  'gia-tri-o': {
    'save/saveFlow.html': 1,
    'schema/status/notices.html': 1,
    'sync/fbmSync.html': 6,
    'sync/fbmSyncConfigEditor.html': 1,
    'ui/choiceMenu.html': 1,
    'ui/combo.html': 1,
    'ui/inputs.html': 1
  },
  'class-name': {
    'schema/status/common.html': 26,
    'screen/formScreen.html': 3,
    'sync/fbmSync.html': 49,
    'sync/fbmSyncAuditScreen.html': 52,
    'sync/fbmSyncConfigEditor.html': 14,
    'sync/fbmSyncSettingsScreen.html': 16,
    'sync/fbmSyncShell.html': 26,
    'sync/fbmSyncStatusScreen.html': 36,
    'sync/fbmSyncUiSchema.html': 106,
    'sync/screens/account.html': 9,
    'sync/screens/results.html': 7,
    'sync/screens/run.html': 24,
    'sync/screens/settings.html': 90,
    'ui/choiceMenu.html': 1,
    'ui/collapse.html': 2,
    'ui/combo.html': 3,
    'ui/menu.html': 4,
    'ui/slots.html': 18,
    'ui/unsavedChanges.html': 12
  },
  'layout-rieng': {
    'sync/fbmSyncSettingsScreen.html': 1,
    'sync/fbmSyncShell.html': 1,
    'sync/fbmSyncStatusScreen.html': 2,
    'sync/fbmSyncUiSchema.html': 8,
    'sync/screens/account.html': 8,
    'sync/screens/results.html': 4,
    'sync/screens/run.html': 12,
    'sync/screens/settings.html': 38
  },
  'han-gio-thong-bao': {
    'ram/bootstrap.html': 1,
    'ui/actions.html': 1
  },
  'ten-bo': {
    'schema/status/common.html': 5,
    'sync/fbmSyncAuditScreen.html': 1,
    'sync/fbmSyncSettingsScreen.html': 1,
    'sync/fbmSyncShell.html': 2,
    'sync/fbmSyncUiSchema.html': 31,
    'sync/screens/account.html': 3,
    'sync/screens/run.html': 2,
    'sync/screens/settings.html': 3,
    'ui/slots.html': 1,
    'ui/unsavedChanges.html': 1
  },
  'row-group-con-la-row': {
    'fbm:cai-dat': 33,
    'fbm:ket-qua-conflict': 2,
    'fbm:ket-qua-errors': 3,
    'fbm:ket-qua-log': 3,
    'fbm:ket-qua-summary': 7,
    'fbm:run-dang-chay': 23,
    'fbm:run-rai': 14,
    'fbm:tai-khoan': 29,
    'fbm:xung-dot': 2
  },
  'row-trong-row': {
    'fbm:cai-dat': 1,
    'fbm:tai-khoan': 1
  },
  'row-trong-khung-chua': {
    'fbm:cai-dat': 16,
    'fbm:ket-qua-conflict': 1,
    'fbm:ket-qua-errors': 1,
    'fbm:ket-qua-log': 1,
    'fbm:tai-khoan': 1,
    'fbm:xung-dot': 3
  },
  'o-nhap-thieu-bind': {
    'fbm:cai-dat': 23,
    'fbm:khung': 1,
    'fbm:run-dang-chay': 2,
    'fbm:run-rai': 2,
    'fbm:tai-khoan': 8,
    'fbm:xung-dot': 5,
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
    'ui/uiBuilder.html': 9
  }
};
