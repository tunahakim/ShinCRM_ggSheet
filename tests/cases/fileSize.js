/**
 * Cỡ tệp toàn repo: tệp vượt ngưỡng là dấu hiệu lẫn nhiều việc, nên phải có tên trong danh sách ngoại lệ kèm nhóm sẽ xử lý và lý do. Ngưỡng chỉ là dấu hiệu; tệp nhỏ mà vẫn lẫn hai việc thì chỉ người duyệt thấy.
 *
 * Mỗi ngoại lệ ghi số dòng và byte đo lúc ghi làm trần. Đỏ khi: tệp vượt ngưỡng mà không có tên; tệp có tên đã về dưới ngưỡng (xóa dòng); tệp có tên lớn hơn trần (tách ra, hoặc nâng trần kèm lý do để người duyệt thấy). Tệp nhóm `dev` cũng có trần: hàm dò mới vào tệp đúng chủ đề chứ không dồn vào tệp đang mở.
 *
 * Đo trên nội dung đã đổi CRLF thành LF, để cùng một tệp cho cùng số đo dù Git trả về kiểu xuống dòng nào.
 */

const fs = require('fs');
const path = require('path');
const { section, check } = require('../lib/assert');
const { lietTrong } = require('../lib/quet/liet-tep');

const NGUONG = { dong: 200, byte: 20 * 1024 };
const PHAM_VI = ['1_ShinCRM_GAS', '2_ShinCRM_Extension', 'tests'];
const LA_MA = (ten) => /\.(?:js|html|css)$/.test(ten);
const GOC = path.join(__dirname, '..', '..');

/** [đường dẫn, trần dòng, trần byte, nhóm sẽ xử lý, lý do]. Chỉ được hạ trần hoặc xóa dòng; nâng trần thì lý do phải nói vì sao. */
const NGOAI_LE = [
  ['1_ShinCRM_GAS/client/ram/screenState.html', 237, 16310, 'UI', 'kho trạng thái các khung màn; thêm cổng ghi giao diện theo khung chỉ định, khung màn Cài đặt và cổng bỏ nháp theo phạm vi'],
  ['1_ShinCRM_GAS/client/screen/formScreen.html', 329, 20497, 'UI', 'màn form: header, thân, nhóm thu gọn, thông tin đồng bộ, ghi chú; một màn một tệp'],
  ['1_ShinCRM_GAS/client/ui/uiCatalog.html', 213, 20604, 'UI', 'bảng đăng ký component, nguồn chuẩn duy nhất; +3 dòng chặng 7 (Menu, tông Icon, biến thể Page); nâng trần +1 dòng cho `Choice` (chat điều phối duyệt, thiết kế đích mục 4); +byte cho ListItem ba tầng, tông Text, danger (điều phối duyệt, mục 9)'],
  ['1_ShinCRM_GAS/client/ui/uiComponents.html', 224, 14935, 'UI', 'hàm dựng component từ bảng đăng ký; nâng trần +3 dòng cho `Choice` (chat điều phối duyệt, thiết kế đích mục 4); +2 dòng cho ListItem ba tầng (điều phối duyệt, mục 9); +10 dòng chặng 7 (Toggle hai chế độ, Menu)'],
  ['tests/cases/formScreen.js', 278, 23463, 'UI', 'một module test màn form'],
  ['1_ShinCRM_GAS/client/link/selectionPoll.html', 252, 11534, 'giữ', 'bộ thăm dò chọn; thêm lý do thứ tư của thông báo Extension (không nhận ra lưới) cùng chỗ với mất kết nối'],
  ['1_ShinCRM_GAS/client/link/sheetLink.html', 737, 41490, 'UI', 'cầu nối Extension, read plan, điều phối reload, áp ngữ cảnh; luật cột mã sheet tự do nhiều danh sách đi cùng read plan và giải mã ô'],
  ['1_ShinCRM_GAS/client/ram/bootstrap.html', 226, 12581, 'UI', 'khởi động Sidebar; nhận khối modules của gói lõi (đèn icon ⟳); gắn bộ nghe chung ghi kho'],
  ['1_ShinCRM_GAS/client/ram/refresh.html', 229, 11520, 'giữ', 'áp reload vào RAM'],
  ['1_ShinCRM_GAS/client/ram/store.html', 300, 16906, 'giữ', 'kho RAM'],
  ['1_ShinCRM_GAS/client/save/saveFlow.html', 235, 12958, 'UI', 'luồng lưu form'],
  ['1_ShinCRM_GAS/client/schema/schemaCheck.html', 259, 13884, 'giữ', 'kiểm schema; thêm kiểm ô đồng bộ và nhóm thu gọn của bản khai form'],
  ['1_ShinCRM_GAS/client/style/components.html', 600, 35097, 'UI', 'CSS 5 nhóm component; trần nâng đúng bằng CSS chuyển từ nơi khác về (chủ dự án duyệt, áp cả các chặng sau): chặng 4e +17 dòng, +2299 byte từ popupList.html'],
  ['1_ShinCRM_GAS/client/sync/fbmSync.html', 1209, 90834, 'UI', 'nút Dừng báo lỗi khi GAS không dừng được lượt kẹt; ô commandPending giữ lệnh đang gửi để vẽ lại màn không mở lại nút Chạy; đèn trạng thái icon ⟳ thanh công cụ (ô tone, bộ tô, đồng hồ hỏi GAS khi màn đóng); ~12 trách nhiệm: áp trạng thái, cầu nối relay, giữ nháp, vẽ, lắp sự kiện, RPC Extension, xung đột, danh tính, lưu cấu hình, kết nối, lệnh vận hành; thêm nhịp hỏi GAS khi máy không chở lượt (phần máy nền đã tách sang fbmSyncMachine.html); B11: áp kết quả lưu kết nối; B11: chỗ chờ lượt tay vẽ status hỏi GAS khi Extension im (mất nút Hủy phiên cũ); C8.2: cửa gọi GAS duy nhất fbmSyncCommand, lời gọi mang payload có tên trường'],
  ['1_ShinCRM_GAS/client/sync/fbmSyncConfigEditor.html', 298, 16157, 'UI', 'trình soạn cấu hình + so username + báo chưa lưu + gom ô thành phần cài đặt gửi GAS'],
  ['1_ShinCRM_GAS/client/ui/actions.html', 250, 12300, 'giữ', 'bảng hành động; toggleField, thêm hai nút của thông báo chờ chấp thuận đẩy, nút gập nhóm của form và hai hành động màn Cài đặt'],
  ['1_ShinCRM_GAS/client/ui/popupList.html', 328, 15530, 'giữ', 'vỏ popup và hàm dựng dòng duy nhất của cả họ popup (gộp ba bộ dựng dòng cũ); nâng trần ở chặng 4b; +13 byte ở 7.6 (style qua `renderStyleSet`)'],
  ['1_ShinCRM_GAS/client/ui/renderEngine.html', 590, 36811, 'UI', 'tự chia 4 việc: thoát ký tự, spatial, dựng chuỗi, gắn DOM bằng so khớp; renderScreen gọi lại bộ tô icon ⟳ sau khi dựng thanh công cụ'],
  ['1_ShinCRM_GAS/client/vendor/idiomorph.html', 1465, 53665, 'UI', 'thư viện so khớp idiomorph 0.8.0 chép nguyên văn từ npm, không sửa ruột nên không tách'],
  ['1_ShinCRM_GAS/client/ui/unsavedChanges.html', 275, 12866, 'UI', 'cảnh báo chưa lưu + hộp quyết định dùng chung; hàm duy nhất so bản nháp với bản gốc nằm cạnh phép so bằng'],
  ['1_ShinCRM_GAS/fbm_sync/control/ControlPort.js', 239, 18191, 'B4', 'một việc: cổng lệnh'],
  ['1_ShinCRM_GAS/fbm_sync/diagnostic/Trace.js', 301, 21922, 'B4', 'vết kỹ thuật + bước nghiệp vụ; cổng gửi dòng Log thường (`callLogAdd`); nhãn lượt theo `cycleId` và lượt của lời gọi (một nhãn, ghi đè khi kích hoạt); bước có dòng hoàn thành ghi Log thường; C8.2: nhãn nguồn lệnh (kênh, máy) trên mọi dòng Log của lời gọi'],
  ['1_ShinCRM_GAS/fbm_sync/read/ActivityLayers.js', 291, 23207, 'B8', 'các lớp quét giao dịch'],
  ['1_ShinCRM_GAS/fbm_sync/read/GridRead.js', 319, 27386, 'B8', 'đọc lưới FBM; thêm lệnh cắt cột meta.keep và một cửa đọc lưới đã cắt (gridKeep, gridPicked); cài đặt dựng request đã tách sang RequestSettings.js'],
  ['1_ShinCRM_GAS/fbm_sync/write/PushCandidates.js', 208, 16297, 'B9', 'một việc: chọn ứng viên đẩy và các phép quyết thuần của cổng chặng đẩy (bỏ chặng, ngưỡng chấp thuận, dấu tập); C8: pushReview trả cả verdict để preflight dùng chung, không tự ghép lại'],
  ['1_ShinCRM_GAS/fbm_sync/reconcile/Pull.js', 270, 23806, 'B8', 'một cửa ghi kéo về pullPageApply, nhận ngữ cảnh lời gọi qua tham số; dòng đăng ký người gác xóa hẳn phải nằm cùng tệp với hàm gác'],
  ['1_ShinCRM_GAS/fbm_sync/state/State.js', 348, 31492, 'B4', 'ô lượt, sổ đã thấy, kho đẩy, vòng đời lượt; thêm trường activeRequestReplay vào ô lượt mặc định; cổng chặng đẩy thay dấu sạch, danh sách đẩy mang dấu vân; B9: thêm conflictCountShift, công cụ duy nhất dời số xung đột trên ô lượt; trường approvedFingerprint của ô lượt (lời duyệt chỉ sống trong lượt tay); B11: kho lát chụp bản đầu lát'],
  ['1_ShinCRM_GAS/fbm_sync/transport/ActivityBatch.js', 286, 23644, 'B8', 'một việc (lô giao dịch); chặng theo hợp đồng chung trả dòng Log thay vì tự ghi; ô lượt chỉ giữ mã khách lỗi'],
  ['1_ShinCRM_GAS/fbm_sync/transport/PullFlow.js', 621, 48202, 'B4/B8', 'mở lượt, quét khách, continueStep'],
  ['1_ShinCRM_GAS/fbm_sync/transport/PushFlow.js', 370, 32504, 'B9', 'các bước của một ứng viên đẩy (mở form, lưu, đọc xác nhận, dọn dấu; tra lại lệnh tạo ở PushRecover.js) và hai pha áp kết quả; một chuỗi thao tác của một lệnh ghi, tách tiếp khi gộp bộ dựng request vào PushRequests'],
  ['1_ShinCRM_GAS/fbm_sync/transport/TransportCore.js', 555, 45282, 'B4/B8', 'cờ, cổng phiên, phát phong bì; bảng khai REQUEST_REPLAY nằm cạnh cổng phát requestIssue vì chỉ cổng đó và bảng lỗi đường truyền dùng nó; B9: hàm dựng request nhận cfg qua tham số, lô tra mã nhận phần mã đã đọc'],
  ['1_ShinCRM_GAS/server/Triggers.js', 228, 12605, 'giữ', 'trigger Sheet'],
  ['1_ShinCRM_GAS/fbm_sync/transport/PushStage.js', 258, 21836, 'B10', 'người điều phối chặng đẩy theo hợp đồng chung: nhận response, quét lại và cổng chấp thuận, xét từng mã của danh sách, chốt lượt; một việc, tách tiếp nếu thêm kiểu dấu mới; dòng Log push_batch_approved khi lượt mang dấu duyệt khớp tập; B10: lần quét đầu chặng gọi pendingSweepApply (dọn sổ chờ xác nhận) trên cùng bản đọc Sheet'],
  ['1_ShinCRM_GAS/fbm_sync/state/Slice.js', 342, 26172, 'B8/B11', 'nâng trần vì mỗi dòng bảng cursor khai thêm cổng phiên và cách dựng lại request (thay hàm dựng request rời trong TransportCore), thêm chặng đăng nhập vào bảng cursor, B11.8 xóa kiểu `run` cũ; một việc: khung lát (lát, bảng cursor, cửa nhận response, khung chạy chặng theo hợp đồng chung, bước phát request của lát `sliceIssue` chuyển từ `nextEnvelope` ở B11); thêm dòng bảng cho chặng đọc lô giao dịch và quét giao dịch, `stageCall` dùng chung cho chặng và đường cứu việc quét; nhánh dừng khi lượt chạm trần phát lại request; B9: hàm dựng request nhận cfg qua tham số, lô tra mã nhận phần mã đã đọc; B9: hai dòng bảng cho kiểu dấu của chặng đẩy; B9: dòng bảng chặng mở xung đột theo hợp đồng chung; B11: bước phát request mang cổng phiên, dòng chặng phiên, cột `resumable`, phát nhận ô lượt'],
  ['1_ShinCRM_GAS/server/dev/FbmPerfProbe.js', 235, 18000, 'dev', 'một việc: bộ bọc đo thời gian đồng bộ (bọc, gộp số, báo cáo); thêm tên bọc lần hỏi nền và cất riêng lần gọi chậm'],
  ['1_ShinCRM_GAS/server/dev/SeedFake.js', 239, 12511, 'dev', 'một việc: dữ liệu giả; hàm còn dùng'],
  ['1_ShinCRM_GAS/server/dev/reload/ReloadMatrixProbe.js', 322, 19303, 'dev', 'một ma trận reload; mỗi ca ghi, kiểm rồi trả lại ô nên dài'],
  ['1_ShinCRM_GAS/server/gate/WriteGate.js', 519, 33964, 'B8', 'một cửa ghi; công cụ kiểm nằm chung người điều phối'],
  ['1_ShinCRM_GAS/server/log/LogGate.js', 283, 16902, 'giữ', 'bộ đệm và định dạng dòng Log, flushLog điều phối; che bí mật và thao tác sheet Log đã tách; hàm ngữ cảnh nhận cả dòng'],
  ['1_ShinCRM_GAS/server/service/LoadService.js', 419, 22205, 'giữ', 'một việc: nạp dữ liệu cho Sidebar; cổng CORE_LOAD_PROVIDERS cho mẩu nhỏ của module'],
  ['1_ShinCRM_GAS/server/service/SelectionService.js', 336, 17047, 'giữ', 'dò chọn + read plan; cấp nhịp tầng liên kết cho trang Sidebar (SIDEBAR_SERVER_DATA.link) vì là phía máy chủ của tầng đó'],
  ['1_ShinCRM_GAS/server/sheet/EntityRead.js', 277, 16336, 'giữ', 'đọc thực thể'],
  ['1_ShinCRM_GAS/server/sheet/SheetReadCopy.js', 243, 13698, 'giữ', 'cổng đọc Sheet có đệm'],
  ['1_ShinCRM_GAS/server/state/DirtyState.js', 202, 12799, 'giữ', 'state dirty'],
  ['1_ShinCRM_GAS/server/state/DocumentStore.js', 252, 15622, 'B10', 'khóa + đệm DocumentProperties'],
  ['1_ShinCRM_GAS/server/state/ReloadDecision.js', 237, 12272, 'giữ', 'quyết định reload'],
  ['1_ShinCRM_GAS/server/view/ViewSheetRenderer.js', 395, 21473, 'giữ', 'một việc: vẽ sheet quản trị'],
  ['2_ShinCRM_Extension/background/service_worker.js', 820, 58867, 'B4/B6', 'C8.4: chuông tạo hỏng thì bỏ dấu đã đặt; từ chối cấu hình relay thiếu nhịp thay vì tự điền mặc định; điều khiển tab, gọi relay, vòng relay, đăng ký sự kiện, lệnh chuông GAS; kho khóa, md5 và điền ô đăng nhập ở credential_vault.js'],
  ['2_ShinCRM_Extension/content_scripts/bridge/iframe_bridge.js', 251, 13716, 'giữ', 'cầu postMessage; C8.4: báo read plan hỏng, giữ tin lỗi chưa tới worker để gửi lại'],
  ['2_ShinCRM_Extension/content_scripts/model/live_model_reader.js', 485, 23041, 'giữ', 'một người điều phối đọc model Sheets'],
  ['2_ShinCRM_Extension/content_scripts/scout/sheet_scout.js', 228, 9426, 'giữ', 'trinh sát Sheet; mỗi nhịp đọc live model và gắn wake, bộ lọc click lưới kèm cờ gridRootFound'],
  ['tests/run.js', 204, 9208, 'giữ', 'danh sách nạp các nhóm test, mỗi nhóm một dòng'],
  ['tests/cases/actions.js', 298, 16683, 'giữ', 'một module'],
  ['tests/cases/domUi.js', 251, 13713, 'giữ', 'một module'],
  ['tests/cases/extensionBridge.js', 905, 97634, 'B4', 'tách ở C9; kiểm bridge, scout, service worker, executor + quét chữ GAS/Sidebar; B11: kiểm cổng phiên đọc Slice.js, SessionStage.js'],
  ['tests/cases/fbmSync/Orchestration.js', 232, 23043, 'B8', 'C1: dựng state qua datState; nâng trần khi nạp thêm PushRecover.js; nâng trần khi bỏ recordHoldsPeekOwner (đọc sổ bận qua kho thử); đã tách liên kết, cổng Web App, bộ đệm kho; phần còn lại kiểm khung lượt qua chặng đọc/đẩy cũ (thử lại lát, trace, giữ bản ghi), tách khi viết lại chặng ở B8, B9; nạp thêm tệp tách khỏi CategoryGate, PushCandidates, Preflight; nạp tệp chặng quét khách; ô lượt tiếp tục mang tên cột gốc của lượt; B9: hàm dựng request nhận cfg qua tham số, lô tra mã nhận phần mã đã đọc; B11: ca 503 chạy qua `runSlice`'],
  ['tests/cases/fbmSync/ScanJob.js', 314, 27263, 'B8', 'C1: dựng state qua datState; một module; dài vì dựng hộp; giao máy nền trong hộp; lỗi chặng đi đường lỗi chung; B9: hàm dựng request nhận cfg qua tham số, lô tra mã nhận phần mã đã đọc; lượt ghi hỏng đóng lỗi giữ cursor nên ca chạy lại lần hai'],
  ['tests/cases/fbmSync/StaticRules.js', 239, 20585, 'giữ', 'một việc: luật tĩnh của đồng bộ FBM, mỗi luật một danh sách ngoại lệ; C8.3: luật 2, 7, 8 dò rộng hơn kèm mẫu kiểm'],
  ['tests/cases/link/selectionPoll.js', 452, 36314, 'giữ', 'một module (dự phòng chọn ô, nạp lại, debounce, safety poll); nhiều ca theo đồng hồ giả'],
  ['tests/cases/liveModelReader.js', 299, 17380, 'giữ', 'một module'],
  ['tests/cases/loadService.js', 287, 18629, 'giữ', 'một module'],
  ['tests/cases/logGate.js', 235, 17638, 'giữ', 'kiểm cửa Log'],
  ['tests/cases/ramStore.js', 241, 14839, 'giữ', 'một module'],
  ['tests/cases/renderEngine.js', 392, 28685, 'UI', 'renderEngine + combo/picker + quét innerHTML'],
  ['tests/cases/schemaCheck.js', 225, 15026, 'giữ', 'một module'],
  ['tests/cases/selectionService.js', 358, 22830, 'giữ', 'một module'],
  ['tests/cases/sheetReadCopy.js', 262, 15614, 'giữ', 'một module; nạp thêm tệp tách khỏi CategoryGate, PushCandidates, Preflight; decide đọc qua cửa trước khi ghi vì cửa bản ghi buộc nguồn máy đọc trong khóa'],
  ['tests/cases/sheetTiers.js', 277, 17782, 'giữ', 'một module; nâng trần khi thêm ca sổ người gác xóa hẳn: sai hình dạng, không phải hàm, hai người gác, sổ trống'],
  ['tests/cases/triggers.js', 292, 16427, 'giữ', 'một module'],
  ['tests/cases/uiSchema.js', 222, 12817, 'giữ', 'một module'],
  ['tests/cases/unsavedChanges.js', 819, 50420, 'UI', 'một chủ đề, nhiều module phụ (adapter FBM, saveFlow, hộp quyết định)'],
  ['tests/cases/view/viewSheetRenderer.js', 236, 17275, 'giữ', 'một module ViewSheetRenderer'],
  ['tests/lib/dom-gia.js', 334, 17725, 'giữ', 'DOM giả đủ để thư viện so khớp của bộ vẽ chạy: cây nút, thuộc tính, giá trị sống, phân tích và in HTML là một khối; bộ chọn đã tách sang dom-gia-bo-chon.js'],
  ['tests/lib/fake-sheet.js', 464, 22724, 'giữ', 'một việc: Sheet giả'],
  ['tests/preview.js', 258, 17700, 'giữ', 'công cụ xem Sidebar, một việc; chèn dữ liệu GAS như trang thật'],
];

/** Số dòng và byte của một nội dung, sau khi đổi CRLF thành LF. */
function doCo(noiDung) {
  const s = noiDung.replace(/\r\n/g, '\n');
  const dong = s.length === 0 ? 0 : s.split('\n').length - (s.endsWith('\n') ? 1 : 0);
  return { dong, byte: Buffer.byteLength(s, 'utf8') };
}

/** So số đo `{ tệp: { dong, byte } }` với danh sách ngoại lệ; trả danh sách thông báo lỗi (rỗng là đạt). */
function soTran(doDuoc, ngoaiLe, nguong) {
  const vuot = (co) => co.dong > nguong.dong || co.byte > nguong.byte;
  const ghi = {};
  const loi = [];
  ngoaiLe.forEach(([tep, dong, byte, nhom, lyDo]) => {
    if (ghi[tep]) { loi.push(tep + ' ghi hai lần'); }
    if (!nhom || !lyDo) { loi.push(tep + ' thiếu nhóm hoặc lý do'); }
    ghi[tep] = { dong, byte };
  });
  Object.keys(doDuoc).sort().forEach((tep) => {
    const co = doDuoc[tep];
    const tran = ghi[tep];
    if (!tran) {
      if (vuot(co)) { loi.push(tep + ' vượt ngưỡng (' + co.dong + ' dòng, ' + co.byte + ' byte) mà không có trong danh sách: tách theo trách nhiệm, hoặc thêm dòng kèm nhóm và lý do'); }
    } else if (!vuot(co)) {
      loi.push(tep + ' đã về dưới ngưỡng, xóa khỏi danh sách');
    } else if (co.dong > tran.dong || co.byte > tran.byte) {
      loi.push(tep + ' lớn hơn trần (' + co.dong + '/' + tran.dong + ' dòng, ' + co.byte + '/' + tran.byte + ' byte): tách ra, hoặc nâng trần kèm lý do');
    }
  });
  Object.keys(ghi).sort().forEach((tep) => { if (!doDuoc[tep]) { loi.push(tep + ' không còn, xóa khỏi danh sách'); } });
  return loi;
}

function chay(so) {
  section('Cỡ tệp — vượt ngưỡng phải có tên, trần chỉ co lại');

  const doDuoc = {};
  PHAM_VI.forEach((thuMuc) => lietTrong(GOC, thuMuc, LA_MA).forEach((tep) => {
    doDuoc[tep] = doCo(fs.readFileSync(path.join(GOC, tep), 'utf8'));
  }));
  check(so, 'phạm vi đo có tệp của cả ba thư mục', PHAM_VI.map((thuMuc) => Object.keys(doDuoc).some((tep) => tep.indexOf(thuMuc + '/') === 0)), [true, true, true]);
  check(so, 'mọi tệp vượt ' + NGUONG.dong + ' dòng hoặc ' + NGUONG.byte + ' byte có tên, không lớn hơn trần', soTran(doDuoc, NGOAI_LE, NGUONG), []);

  // Chính phép so phải bắt đủ từng trường hợp, nếu không danh sách rỗng chỉ là phép kiểm không kiểm gì.
  const nho = { dong: 2, byte: 10 };
  const mau = {
    'moi.js': { dong: 3, byte: 5 },
    've.js': { dong: 1, byte: 5 },
    'phinh.js': { dong: 4, byte: 20 },
    'giu.js': { dong: 3, byte: 11 },
    'nho.js': { dong: 1, byte: 1 }
  };
  const ds = [['ve.js', 3, 20, 'giữ', 'x'], ['phinh.js', 3, 20, 'giữ', 'x'], ['giu.js', 3, 11, 'B4', 'x'], ['mat.js', 3, 20, 'dev', 'x'], ['giu.js', 3, 11, '', '']];
  check(so, 'phép so bắt: tệp mới vượt, tệp về dưới ngưỡng, tệp lớn hơn trần, tệp đã mất, dòng trùng, thiếu nhóm hay lý do', soTran(mau, ds, nho).map((loi) => loi.split(' ')[0]).sort(), ['giu.js', 'giu.js', 'mat.js', 'moi.js', 'phinh.js', 've.js']);
  check(so, 'đo theo LF: CRLF và LF cùng số đo, dòng cuối không xuống dòng vẫn đếm', [doCo('a\r\nb\r\n'), doCo('a\nb'), doCo('')], [{ dong: 2, byte: 4 }, { dong: 2, byte: 3 }, { dong: 0, byte: 0 }]);
}

module.exports = { chay };
