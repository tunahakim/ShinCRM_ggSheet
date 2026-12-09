/**
 * Chuẩn bị hộp cát cho tệp `fbm_sync/`: trên GAS mọi tệp chung một không gian tên nên module đồng bộ luôn thấy bảng quyền, ngầm định kéo, danh tính phiên, cài đặt phạm vi; hộp cát chỉ nạp vài tệp nên cấp bản tối thiểu cho phần chưa nạp. `napServer` ở `load-gas.js` gọi ba móc dưới đây quanh mỗi tệp.
 * `load-gas.js` cần tệp này lúc nạp, nên ở đây đọc `docTep`/`taoHopCat` lúc gọi chứ không lúc nạp (tránh vòng require).
 */
const vm = require('vm');
const docTep = (duongDan) => require('../load-gas').docTep(duongDan);
const taoHopCat = (stubs) => require('../load-gas').taoHopCat(stubs);

/**
 * Trên GAS mọi tệp chung một phạm vi toàn cục, nên module đồng bộ luôn thấy bảng giá trị "Cho phép đồng bộ FBM" khai ở `DataSchema.js`. Hộp cát chỉ nạp vài tệp nên phải cấp riêng bảng đó; chỉ chép đúng hai tên này để không đè `DATA_SCHEMA` giả mà test tự dựng.
 */
function capBangChoPhepDongBo(hopCat) {
  if (hopCat.FBM_SYNC_PERMISSION_OPTIONS) { return; }
  const rieng = taoHopCat({});
  vm.runInContext(docTep('server/data/DataSchema.js'), rieng, { filename: 'server/data/DataSchema.js' });
  hopCat.FBM_SYNC_PERMISSION_OPTIONS = rieng.FBM_SYNC_PERMISSION_OPTIONS;
  hopCat.fbmSyncPermissionValues = rieng.fbmSyncPermissionValues;
  // Bảng phần cài đặt của lõi dựng trường kiểu cột theo tên sheet kho.
  if (!hopCat.ENTITY_SHEETS) { hopCat.ENTITY_SHEETS = rieng.ENTITY_SHEETS; }
}

/** Ngầm định của bản ghi mới kéo từ FBM trong tệp thử (Xác thực, Cho phép đồng bộ FBM); test cần nhánh khác thì tự gán `FbmSync.pullDefaults` hoặc nạp `fbm_sync/state/PullDefaults.js` thật. */
const XAC_THUC_MAC_DINH_THU = 'Chưa xác thực';
const QUYEN_MAC_DINH_THU = 'Cho phép';

/**
 * Tệp thật luôn có ngầm định kéo từ FBM (preflight chặn khi thiếu), nên hộp cát chỉ nạp vài tệp đồng bộ được cấp sẵn `FbmSync.pullDefaults` trả Xác thực thử và một `categoryReadAll` rỗng cho chỗ gọi nó. Hộp đã có hàm thật hoặc tự gán thì giữ nguyên; nạp `PullDefaults.js` sau thì bản thật thay vào.
 */
function capNgamDinhKeoThu(hopCat) {
  const F = hopCat.FbmSync;
  if (!F) { return; }
  if (typeof F.pullDefaults !== 'function') {
    // Khai đã kiểm giả; bộ lấy và bộ áp ngầm định là tệp thật, để lượt kéo trong hộp điền ô trống đúng như trên GAS.
    const fixed = (value) => ({ kind: 'fixed', value: value });
    hopCat.settingsDefaultsChecked = () => ({ customer: { verifyStatus: fixed(XAC_THUC_MAC_DINH_THU), fbmSyncPermission: fixed(QUYEN_MAC_DINH_THU) }, activity: { fbmSyncPermission: fixed(QUYEN_MAC_DINH_THU) } });
    (hopCat.DATA_SCHEMA && hopCat.DATA_SCHEMA.customer ? [] : ['server/data/DataSchema.js']).concat(['server/util/DateText.js', 'server/util/ActivityLatest.js', 'server/settings/FieldDefaultsApply.js', 'fbm_sync/state/PullDefaults.js']).filter((tep) => tep !== 'server/util/DateText.js' || typeof hopCat.dateTextIsDate !== 'function').forEach((tep) => vm.runInContext(docTep(tep), hopCat, { filename: tep }));
  }
  if (typeof hopCat.categoryReadAll !== 'function') { hopCat.categoryReadAll = () => ({}); }
}

/** Mã người dùng FBM thử; test cần nhánh thiếu mã thì tự gán `scriptSettings`. */
const MA_NGUOI_DUNG_THU = '2037';
/** Giá trị Extension bắt từ trang FBM thử (`transport.captures`), khớp liên kết thử 2037 / Le Tuan Anh mà các test hay lưu; response probe hay grid User giả phải mang theo, vì GAS so liên kết với cả grid lẫn trang. */
const TRANG_FBM_THU = { payloadCookie: '461020379855cFHN_CRM_App', pageUserId: '2037', pageAccountName: 'Le Tuan Anh' };

/**
 * Tệp thật chỉ dựng request đọc khách sau khi phiên đã xác minh (cổng phát request chèn probe User trước), nên mã người dùng của điều kiện quyền luôn có. Nhiều test dựng request trực tiếp, không qua probe, nên nguồn danh tính phiên (`sessionVerifiedIdentity`) được cấp mã thử khi trống.
 * Chỉ bọc nguồn, không bọc `scriptSettings`: test nào đi qua probe thật thì mã của grid User đi thẳng vào request. Cổng vẫn đọc `sessionIdentityIsVerified` thật, nên test nào kiểm "phiên chưa xác minh phải probe trước" vẫn thấy đúng hành vi.
 */
function capPhienThu(hopCat) {
  const F = hopCat.FbmSync;
  if (!F) { return; }
  // Hộp cát chỉ nạp tệp dựng request, không nạp cổng phiên (TransportCore): cấp danh tính thử tối thiểu; nạp TransportCore sau thì hàm thật thay vào và được bọc lại.
  if (typeof F.sessionVerifiedIdentity !== 'function') { const gia = () => ({ userId: MA_NGUOI_DUNG_THU, username: '', accountName: '' }); gia.laBanThu = true; F.sessionVerifiedIdentity = gia; return; }
  if (F.sessionVerifiedIdentity.laBanThu) { return; }
  const goc = F.sessionVerifiedIdentity;
  const thu = function () {
    const value = goc.apply(this, arguments);
    if (!value.userId) { value.userId = MA_NGUOI_DUNG_THU; }
    return value;
  };
  thu.laBanThu = true;
  F.sessionVerifiedIdentity = thu;
}

/**
 * Dấu lần đẩy sạch đọc sổ nạp lại, cài đặt phạm vi và tài khoản đã liên kết; trên GAS ba thứ đó luôn có. Hộp chỉ nạp chặng đẩy thì cấp bản trung tính cho cài đặt và sổ (không giới hạn phạm vi, sổ ở 0); hộp nạp tệp thật hoặc tự gán thì dùng bản của nó.
 */
function capDauDaySach(hopCat) {
  const F = hopCat.FbmSync;
  // Phạm vi mặc định của cài đặt thật là giới hạn theo danh sách khách; hộp chặng đẩy không có Sheet khách nên lưu qua cổng thật rằng không giới hạn.
  const luu = hopCat.settingsSave({ fbm_run: { scopeLimited: false } });
  if (!luu.ok) { throw new Error('Hộp thử không đặt được phạm vi: ' + JSON.stringify(luu.problems)); }
  // Tài khoản đã liên kết đọc bằng hàm thật của Identity.js (kho trống thì chưa liên kết); không cấp hàm giả để hàm bị đổi tên là test hỏng ngay.
  if (typeof F.boundIdentity !== 'function') { vm.runInContext(docTep('fbm_sync/reconcile/Identity.js'), hopCat, { filename: 'fbm_sync/reconcile/Identity.js' }); }
  if (typeof F.connectionSave !== 'function') { vm.runInContext(docTep('fbm_sync/reconcile/ConnectionSave.js'), hopCat, { filename: 'fbm_sync/reconcile/ConnectionSave.js' }); }
  if (typeof F.credentialRead !== 'function') { vm.runInContext(docTep('fbm_sync/auth/LoginStores.js'), hopCat, { filename: 'fbm_sync/auth/LoginStores.js' }); }
  if (typeof hopCat.reloadJournalRead !== 'function') { hopCat.reloadJournalRead = () => ({ rev: 0 }); }
}

/** Khung lượt đồng bộ FBM (ô lượt, mở/đóng lượt, cờ dừng, khung lát): gần như mọi hộp đồng bộ đều nạp đủ bộ này, theo đúng thứ tự. Nhãn lượt ở `Run.js` đọc tên tiến trình nền của `Scheduler.js` nên sổ tiến trình nạp cùng khung. */
const TEP_KHUNG_LUOT = ['fbm_sync/state/State.js', 'fbm_sync/state/WorkStores.js', 'fbm_sync/state/RequestWatch.js', 'fbm_sync/state/Scheduler.js', 'fbm_sync/state/RunPlan.js', 'fbm_sync/state/Run.js', 'fbm_sync/state/RunStop.js', 'fbm_sync/state/Slice.js'];

/** Trước khi chạy một tệp: tệp đồng bộ cần bảng quyền; hộp kê `Identity.js` (lưu kết nối) cần cổng ô lượt `stateRead` trong `State.js` (bản thật luôn có). */
function capTruocTep(hopCat, duongDan, duongDans) {
  if (duongDan.indexOf('fbm_sync/') === 0) { capBangChoPhepDongBo(hopCat); }
  if (duongDan === 'fbm_sync/reconcile/Identity.js' && !(hopCat.FbmSync && typeof hopCat.FbmSync.stateRead === 'function') && duongDans.indexOf('fbm_sync/state/State.js') < 0) {
    vm.runInContext(docTep('fbm_sync/state/State.js'), hopCat, { filename: 'fbm_sync/state/State.js' });
  }
  // Hàm dựng lưới cần cổng cài đặt dựng request (tách khỏi GridRead); hộp nạp GridRead mà không kê tệp đó thì nạp kèm.
  if (duongDan === 'fbm_sync/read/GridRead.js' && duongDans.indexOf('fbm_sync/transport/RequestSettings.js') < 0 && !(hopCat.FbmSync && hopCat.FbmSync.requestCfg)) {
    vm.runInContext(docTep('fbm_sync/transport/RequestSettings.js'), hopCat, { filename: 'fbm_sync/transport/RequestSettings.js' });
  }
  // Chặng lô đọc chi tiết gọi các hàm quyết thuần tách sang `read/BatchDecide.js`; hộp nạp ActivityBatch mà không kê tệp đó thì nạp kèm.
  if (duongDan === 'fbm_sync/transport/ActivityBatch.js' && duongDans.indexOf('fbm_sync/read/BatchDecide.js') < 0 && !(hopCat.FbmSync && hopCat.FbmSync.batchRecordsOf)) {
    vm.runInContext(docTep('fbm_sync/read/BatchDecide.js'), hopCat, { filename: 'fbm_sync/read/BatchDecide.js' });
  }
}

/** Sau khi chạy một tệp: danh tính phiên thử cho tệp dựng request. */
function capSauTep(hopCat, duongDan) {
  if (duongDan === 'fbm_sync/transport/TransportCore.js' || duongDan === 'fbm_sync/read/GridRead.js') { capPhienThu(hopCat); }
}

/** Sau cả lần nạp: hộp có chặng đẩy thì cấp phần dấu lần đẩy sạch cần; hộp có mở lượt thì nạp lượt đăng nhập và các chặng đầu lượt (`OpenStages.js`), hộp có khung lát thì nạp chặng phiên (`SessionStage.js`), hộp có `Report.js` thì nạp cổng ghi lỗi Sidebar (`ClientError.js`), như bản thật luôn có. */
function capSauNap(hopCat, duongDans) {
  // Ngầm định kéo cấp sau cả lần nạp: hộp tự nạp `PullDefaults.js` thật thì giữ bộ lấy và khai giả của nó.
  if (duongDans.some((tep) => tep.indexOf('fbm_sync/') === 0)) { capNgamDinhKeoThu(hopCat); }
  if (duongDans.indexOf('fbm_sync/transport/PushFlow.js', 'fbm_sync/transport/PushRecover.js') >= 0) { capDauDaySach(hopCat); }
  const napThieu = (dau, teps) => { if (!(hopCat.FbmSync && hopCat.FbmSync[dau])) { teps.forEach((tep) => vm.runInContext(docTep(tep), hopCat, { filename: tep })); } };
  if (duongDans.indexOf('fbm_sync/transport/PullFlow.js') >= 0) {
    napThieu('autoLoginOpen', ['fbm_sync/auth/LoginStores.js', 'fbm_sync/auth/LoginTools.js', 'fbm_sync/auth/AutoLogin.js', 'fbm_sync/auth/LoginRun.js']);
    napThieu('authorizeStage', ['fbm_sync/transport/OpenStages.js']);
    // Kiểm trước lượt (`Preflight.js`) đọc cả hai Sheet và cài đặt ngầm định; hộp không nạp nó thì cổng luôn mở. Ca cần kiểm thật nạp `Preflight.js` và bản thật được giữ.
    if (!hopCat.FbmSync.preflightGates) { Object.assign(hopCat.FbmSync, { preflightGates: () => ({ ok: true, issues: [], blocking: [], warnings: [] }), preflightNeedsLocal: () => false, preflightLogLines: () => [] }); }
  }
  // Bước phát request của lát mở chặng phiên khi cursor có cổng: hộp có khung lát thì có chặng phiên, như bản thật.
  if (duongDans.indexOf('fbm_sync/state/Slice.js') >= 0) { napThieu('sessionStage', ['fbm_sync/auth/SessionStage.js']); }
  // Người đọc status nằm tệp riêng cạnh Report.js; bản thật luôn có cả hai.
  if (duongDans.indexOf('fbm_sync/report/Report.js') >= 0) { napThieu('statusViewBuild', ['fbm_sync/report/StatusView.js']); }
  if (duongDans.indexOf('fbm_sync/state/BackgroundMachine.js', 'fbm_sync/report/Report.js') >= 0 && !hopCat.clientErrorLog) { vm.runInContext(docTep('server/log/ClientError.js'), hopCat, { filename: 'server/log/ClientError.js' }); }
}

/** Cổng cài đặt chung cùng phần cài đặt và phạm vi của đồng bộ: mọi hộp chạy lượt đồng bộ cần, vì công tắc, ngưỡng và khoảng nghỉ đọc qua cổng; dấu phạm vi (`scopeMark`) và dấu vân băm bằng `TextHash.js`. */
const TEP_CAI_DAT_FBM = ['server/sheet/CellBudget.js', 'server/data/SettingsSections.js', 'server/settings/SettingsKinds.js', 'server/settings/SettingsDefaults.js', 'server/settings/SettingsGate.js', 'server/settings/SettingsService.js', 'fbm_sync/transport/Budget.js', 'fbm_sync/state/RunPlan.js', 'fbm_sync/state/Scheduler.js', 'fbm_sync/schema/FbmFields.js', 'fbm_sync/state/FbmSettings.js', 'fbm_sync/reconcile/TextHash.js', 'fbm_sync/state/Scope.js'];

module.exports = { capTruocTep, capSauTep, capSauNap, TEP_KHUNG_LUOT, TEP_CAI_DAT_FBM, TRANG_FBM_THU };
