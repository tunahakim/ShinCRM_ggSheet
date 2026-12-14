# Cây thư mục code ShinCRM

Tệp này là bản đồ để chủ dự án soát: **mỗi tệp code có một dòng nói nó làm gì**. Nó không thay tài liệu thiết kế — tài liệu nói *phải làm gì*, tệp này nói *thứ đó đang nằm ở đâu*.

Luật giữ tệp này đúng: dựng thêm một tệp hoặc một thư mục thì thêm ngay một dòng vào đây trong cùng lượt làm việc. Một bản đồ sai còn tệ hơn không có bản đồ, vì người đọc tin nó.

## Nguyên tắc chia thư mục

Chia theo **việc tệp đó làm**, không chia theo chặng làm ra nó và không chia theo loại dữ liệu nó chạm tới. Ba câu hỏi khi đặt một tệp mới:

1. Tệp này có chạm `SpreadsheetApp` không? Có thì nó thuộc `sheet/`. Đây là ranh giới quan trọng nhất: hàm không chạm sheet thì kiểm offline được, hàm chạm sheet thì phải nghiệm thu trên Google.
2. Tệp này chỉ khai dữ liệu, hay có xử lý? Chỉ khai thì thuộc `data/`.
3. Tệp này có được phép còn tồn tại khi Sheet mang dữ liệu khách hàng không? Không thì nó thuộc `server/dev/`.

Một tệp làm đúng một việc. Vượt quá khoảng 250 dòng thì đọc lại nó — thường là dấu hiệu nó đang làm hai việc, chứ không phải dấu hiệu phải chẻ bừa làm hai.

## Toàn cảnh

```
D:\ShinCRM_ggSheet\
├── AGENTS.md                     Luật làm việc giữa chủ dự án và AI, được đọc theo đúng phạm vi phiên.
├── README.md                     Giới thiệu dự án.
├── .claude\launch.json           Khai một lệnh cho công cụ mở bản xem sidebar tại máy: node tests/preview.js --serve, cổng 4173.
├── 0_Documentation\              Tài liệu thiết kế. Nguồn sự thật của mọi dòng code.
├── 1_ShinCRM_GAS\                Code Apps Script — thứ được đẩy lên Google bằng clasp.
├── 2_ShinCRM_Extension\          Code Chrome Extension (chặng sau, chưa dựng).
├── 3_ShinCRM_UI\                 Giao diện Sidebar mới (Preact + CSS Tokens + Floating UI), dựng và duyệt riêng trước khi nối vào động cơ.
├── 9_Code_cu_tham_chieu\         Code MiniCRM cũ, CHỈ để tra cứu. Không sửa một dòng nào.
└── tests\                        Bộ kiểm chạy bằng Node trên máy. Không đẩy lên Google.
```

## 1_ShinCRM_GAS — code chạy trên Google

Ba điều phải biết về thư mục này, cả ba đều đã từng gây lỗi thật:

- Tệp `.js` ở máy, đẩy lên Google thành `.gs`. Tệp client phải là `.html` bọc thẻ `<script>`.
- **Tên tệp trên Google là cả đường dẫn**: `server/log/LogGate.js` ở máy thành tệp tên `server/log/LogGate` trên Google. Nên `include()` và `createTemplateFromFile()` phải nhận tên đầy đủ — `include('client/style/tokens')`, không phải `include('tokens')`.
- Apps Script **không có `import`**. Mọi tệp máy chủ dùng chung một vùng tên toàn cục, nên hai tệp khai trùng một tên thì bản nạp sau lặng lẽ thắng. Thư mục ở đây là để người đọc tìm được việc, không phải để máy ngăn cách.

```
1_ShinCRM_GAS\
├── appsscript.json               Khai múi giờ, phiên bản runtime, quyền của script.
├── .clasp.json                   Trỏ tới dự án Apps Script nào, khai đuôi tệp nào được đẩy.
├── .claspignore                  Tệp KHÔNG đẩy lên Google. Chặn đường bí mật lên Google.
│                                 (Ba tệp .dev-token, .dev-runner.json, creds.json cũng nằm ở đây nhưng chỉ có trên máy — chúng chứa thẻ và khóa nên bị .gitignore chặn, không vào git.)
│
├── server\                       Code chạy phía Google, không có DOM, không thấy trang web.
│   ├── config\
│   │   └── Settings.js           Hằng số phía code (SETTINGS). Nơi duy nhất biết LOG_TRACE (đọc từ cài đặt core_ops) đang bật cho nguồn nào.
│   ├── settings\                 Cổng cài đặt người dùng chỉnh được, lưu ở DocumentProperties khóa SETTINGS:<phần>. Không biết có những phần nào; mỗi module tự khai.
│   │   ├── SettingsKinds.js      Bộ kiểu trường cố định (select, number, text, columnTypes, sortLevels, fieldDefaults): giá trị rỗng, chuẩn hóa và kiểm thuần của từng kiểu, và cách hiện trên màn Cài đặt (toScreen, screen, summary); columnTypes và sortLevels nhận dòng.
│   │   ├── SettingsDefaults.js   Luật ngầm định của các kênh nhập: hai loại fixed/recent, mốc ngày today/now, trường được mời (một lý do chặn cho cả bộ kiểm và danh sách mời), trường bắt buộc của kênh không người xem, bước chuyển từ dạng cũ.
│   │   ├── FieldDefaultsApply.js Bộ áp ngầm định cho bản ghi mới, một bản cho mọi kênh: chỉ điền ô trống. Hàm tự đủ vì Sidebar chạy đúng bản này (sidebarServerData in nguyên văn qua sổ SIDEBAR_SHARED_FUNCTIONS).
│   │   ├── SettingsScreen.js     Kênh Sidebar của cổng cài đặt: khai tĩnh cây trang đã kiểm và các phần hiện trên màn (SIDEBAR_SERVER_DATA.settings), sidebarSettingsRead kèm tóm tắt, sidebarSettingsSave, sidebarSettingsReset.
│   │   ├── SettingsGate.js       Công cụ đọc, kiểm, ghi, tra một phần cài đặt. Tệp duy nhất chạm khóa SETTINGS:. Chưa có khóa thì mặc định, JSON hỏng thì ném.
│   │   ├── SettingsService.js    Người điều phối: settingsSave (khóa, đọc, phủ, kiểm, ghi, tín hiệu nạp lại), kiểm ngầm định theo kênh nhập (settings_stale), gói config cho Sidebar, đường chữa cháy shinSettingsShow/shinLogTraceOff.
│   ├── diagnostic\
│   │   └── CorePreflight.js       Checker nền tảng dùng chung cho cài đặt/Category; trả hợp đồng lỗi chuẩn cho các module, không biết nghiệp vụ FBM.
│   ├── data\
│   │   ├── DataSchema.js         Khai 33 cột dữ liệu người dùng: mã cột, nhãn, kiểu, ràng buộc. Nguồn sự thật của hàng 1.
│   │   ├── ColumnFormat.js       Khuôn hiển thị của từng cột, khai một chỗ cho cả SetupSheets và WriteGate dùng chung. Chống mất chữ số đầu của mã số thuế: `@` nghĩa là chữ, không phải số.
│   │   ├── SettingsSections.js   Bảng khai phần cài đặt và trang màn Cài đặt của lõi (core_ops, core_data, defaults_sidebar; trang home, system, view, defaults) và danh sách gom phần, trang của mọi module.
│   │   ├── NoticeTopics.js       Bảng khai loại thông báo: mỗi loại quyết mức độ và cách hết (tự hết khi việc chạy lại thành công, hoặc bấm ✕).
│   │   └── SheetLayout.js        Khai khung bốn sheet: mấy hàng tiêu đề, dữ liệu bắt đầu từ hàng nào, màu tiêu đề, tiêu đề sheet Log.
│   ├── sheet\                    Mọi tệp chạm SpreadsheetApp. Ranh giới quan trọng nhất của cây này: tệp trong đây phải nghiệm thu trên Google, tệp ngoài đây kiểm được offline.
│   │   ├── Book.js               Mở đúng tệp Sheet, không chứa mã Sheet viết cứng. Lời gọi từ ngoài mở theo cặp mã Sheet và mã script ghi lúc mở Sidebar.
│   │   ├── SheetHeader.js        Cửa duy nhất đặt hàng tiêu đề: đối chiếu theo mã, mã thiếu nối vào cuối, không đổi chỗ cột đã có (FBM-056).
│   │   ├── SheetIo.js            Đọc hàng 1 thành bảng tra "mã cột → số cột". Mọi thao tác cột đi qua đây, không ai được đếm cột bằng tay.
│   │   ├── SheetReadCopy.js      Tầng 1 đọc ô thô và tờ nháp của một lần gọi GAS (hàng mã, số dòng, đối tượng sheet, múi giờ, dòng đã đọc); bỏ khi vừa cầm khóa, tự `flush` trước lần đọc kế khi còn lệnh ghi chờ.
│   │   ├── SheetCellWrite.js     Tầng 1 ghi ô thô: ghi giá trị, đặt khuôn, chữ đậm và màu nền, danh sách chọn, xóa nội dung, xóa dòng; chặn ghi theo chính sách loại sheet và tự quên vùng vừa ghi trong tờ nháp.
│   │   ├── SheetStructure.js     Tầng 1 cấu trúc: tạo sheet, xóa sheet trắng, chuyển tới sheet, cố định hàng, màu tab; áp chính sách loại sheet như công cụ ghi ô.
│   │   ├── SheetPolicy.js        Chính sách loại sheet (kho, `!`, Log, tự do): có được nhớ, được ghi, ghi có cần khóa tài liệu.
│   │   ├── SheetRegions.js       Tầng 2 lập kế hoạch vùng: gom số hàng/cột thành dải liền nhau, gom dòng đọc theo ngưỡng cách dòng.
│   │   ├── SheetLocate.js        Tầng 2 định vị: đổi cột mã đã đọc ra bảng mã → số dòng, ném lỗi khi trùng mã.
│   │   ├── SheetGrid.js          Tầng 1 sự thật về lưới: đếm hàng dữ liệu, đọc một khối ô, nới hàng và cột, kích thước lưới, tọa độ vùng có sẵn. Ra đời từ lỗi thật làm sheet Log co xuống 7 hàng rồi tắt log trong im lặng.
│   │   ├── CellBudget.js         Đo tổng số ô cả tệp và so với trần CELL_BUDGET ở Cài đặt › Vận hành. Vượt trần thì chặn hẳn lượt nạp, kèm bảng chỉ mặt sheet nào phình to.
│   │   ├── EntityRead.js         Tầng 3 đọc bản ghi Customer và Activity ra dạng { fields, rows } truyền được sang client; định vị bản ghi theo mã (`placement`) và đọc lại theo vị trí. Bỏ hàng không có mã và đếm số hàng đã bỏ.
│   │   ├── EntityColumns.js      Cột `@` của hai sheet kho (mã hàng 1, nhãn hàng 2) cho RAM Sidebar; nạp lại nhãn theo mã cột và nhận ra sửa hàng 1–2 cần nạp gì (07A mục 5).
│   │   ├── EntityWrite.js        Tầng 3 ghi bản ghi theo tên trường: định vị cột, dấu nháy và khuôn chữ cho cột chữ, gom vùng, gọi công cụ ghi ô. Không kiểm, không cầm khóa.
│   │   ├── CategoryRead.js       Tầng 3 đọc sheet Category: các cột danh mục theo mã `@` qua tờ nháp, và bảng "mã danh mục → danh sách giá trị". Biết loại cột đi kèm _FBM mà không loại nhầm @CAT_CHO_PHEP_FBM.
│   │   ├── SyncColumnSetup.js    Dựng các cột metadata đồng bộ qua cửa ghi chung; module fbm_sync chỉ khai báo schema.
│   │   └── SetupSheets.js        Dựng và kiểm khung bốn sheet từ hai tệp khai ở data\. Chạy được nhiều lần, không phá dữ liệu đang có.
│   ├── util\
│   │   ├── DateText.js           Biên giới duy nhất giữa Date và hai dạng chuỗi thời gian của dự án. google.script.run không mang Date qua được, nên mọi mốc thời gian đi đường chuỗi.
│   │   ├── ActivityLatest.js     Giao dịch gần nhất còn sống theo khách phía GAS (sheet quản trị, ngầm định lượt kéo FBM), khóa sắp tài liệu 05 Phần 8.
│   │   └── TextNormalize.js      Chuẩn hóa văn bản trước khi so sánh. Có một bản sinh đôi ở client\util\ — hai bản phải giống nhau từng dòng.
│   ├── state\
│   │   ├── ReloadDecision.js    Hàm thuần nhận thay đổi, ReloadState, chính sách và localDraft tùy chọn rồi trả quyết định signal, reload RAM và render view.
│   │   ├── DocumentStore.js      Cửa duy nhất vào DocumentProperties và khóa: bản đọc theo một lần gọi, lõi ghi thẳng, đồng bộ FBM ghi gộp trong khóa điều phối; lấy khóa xong thì đọc lại kho; công cụ duy nhất đọc JSON từ kho (hỏng thì ném lỗi có mã).
│   │   ├── DocumentMemo.js       Đọc bộ nhớ phụ dựng lại được trong kho: hỏng thì ghi Log, báo người dùng qua cổng thông báo, xóa khóa rồi làm như chưa có.
│   │   ├── RecordHolds.js        Sổ bận: bản ghi nào đang bị tiến trình nào giữ, vì sao. Chỉ Cửa bản ghi gọi và chỉ trong khóa; phiên ngắn không ghi kho, sổ hỏng thì ném lỗi.
│   │   ├── DirtyState.js         Cờ "sheet đã lệch so với RAM", giữ ở DocumentProperties. Đọc không bao giờ ném lỗi, vì nó đi kèm mọi lượt trả về.
│   │   └── UserPrefs.js          Ba núm chọn của sidebar, giữ ở UserProperties. Chiều đọc không bao giờ ném vì nó nằm trên đường nạp lõi; chiều ghi ném ngay vì giá trị lạ ở đó là code gọi sai.
│   ├── gate\                     Các cửa ghi có kỷ luật, cùng họ với LogGate: tập trung điểm vào theo từng bề mặt, kiểm rồi mới ghi, hậu xử lý reload dùng chung.
│   │   ├── FieldLogic.js         Ba bảng chuẩn hóa - kiểm tra - bắt buộc của tài liệu 03 Phần 6, phía máy chủ. Cắt trắng và trần 50.000 ký tự là mặc định của bộ máy, không khai trong schema.
│   │   ├── IdGate.js             Cấp mã bản ghi từ bộ đếm ở DocumentProperties, chỉ chạy bên trong khóa của cửa ghi. Bộ đếm lạc hậu thì nhảy lên max+1 kèm dòng cảnh báo chứ không cấp mã đã có.
│   │   ├── WriteCommit.js        Hậu xử lý chung sau ghi thành công: phát signal trong lock, render sau khi nhả lock; fail-fast nếu thiếu module reload, không ghi dữ liệu nguồn.
│   │   ├── RecordGate.js         Cửa bản ghi: mọi thay đổi dòng Customer/Activity đi qua đây. Bên gọi đưa hàm quyết; cửa giữ khóa, đọc mới, quyết, ghi qua WriteGate/DeleteGate rồi cập nhật sổ bận.
│   │   ├── WriteGate.js          Cửa ghi nghiệp vụ duy nhất của Customer và Activity: khóa, cấp mã, kiểm tra, ghi đúng cột đã khai, flush rồi nhả khóa.
│   │   └── DeleteGate.js         Một nút Xóa, hai kết cục: xóa hẳn khi không tầng nào cản, xóa mềm khi có. Xóa nhiều dòng thì xóa từ dưới lên và đọc lại bản ghi mềm.
│   ├── service\
│   │   ├── LoadService.js        Gom cả một lượt nạp: đo ngân sách ô, đọc tham số, danh mục, toàn bộ khách, rồi giao dịch theo gói.
│   │   ├── SaveService.js        Vỏ bọc vào ra của hai cửa ghi: bọc lỗi, gắn khối trạng thái bẩn, đo mili giây. Luật ghi nằm ở gate\, không nằm đây.
│   │   ├── SelectionService.js   Cổng một request khi không có Extension: probeSelectionAndReload trả selection, mã khách khi vị trí đổi và quyết định reload trong cùng response. Mở tệp bằng shinOpenBook chứ không lấy tệp đang hoạt động.
│   │   ├── FbmSyncService.js     Cửa duy nhất Sidebar gọi của đồng bộ FBM: `fbmCommand(command, payload)` qua `runEntryPoint` vào `FbmSync.controlDispatch` (hàm dò DEV dùng `fbmCommandRun_` với kênh `dev`); khai ranh giới ghi vết và mục cài đặt của FBM vào bảng khai mở của lõi.
│   │   └── NoticeService.js      Cửa vào Sidebar bấm ✕ một thông báo, trả lại danh sách thông báo.
│   ├── log\
│   │   ├── LogGate.js            Cửa ghi log: gom dòng trong RAM, định dạng dòng, flushLog điều phối việc ghi xuống sheet Log bằng đúng một lệnh.
│   │   ├── LogSheet.js           Thao tác sheet Log: dựng lại khi mất, ghi một khối dòng bằng một lệnh, cắt log theo hai trần.
│   │   ├── LogMask.js            Che bí mật, công cụ tính thuần dùng chung cho Log và thông báo.
│   │   ├── ClientError.js        Cổng chung ghi lỗi sinh ở trình duyệt (hết hạn chờ, lỗi phía Sidebar) vào sheet Log, nguồn sidebar. Không tin chuỗi client: cắt độ dài, bỏ khóa lạ.
│   │   └── ClientTiming.js       Cửa nhận bản đo thời gian ĐO Ở TRÌNH DUYỆT rồi đệm một dòng vết. Máy chủ không tự thấy tiền đi đường, nên số này phải do client gửi. Không tin số client: kẹp trần, bỏ khóa lạ.
│   ├── notice\
│   │   └── NoticeGate.js         Cổng thông báo duy nhất: phát, gỡ, bỏ, liệt kê. Mỗi thông báo một khóa NOTICE:<key> trong DocumentProperties; lõi không biết kênh, Sidebar là một adapter.
│   ├── entry\                    Cửa vào hệ thống.
│   │   ├── EntryPoint.js         Vỏ bọc runEntryPoint: lỗi thì phát thông báo theo cửa vào, ghi log và ném lại; thành công thì gỡ thông báo đó; luôn xả bộ đệm log ở finally.
│   │   ├── Menu.js               onOpen dựng menu; sidebarOpen (lệnh menu và trigger mở tệp) đảm bảo trigger rồi mở Sidebar.
│   │   └── TriggerSetup.js       triggersEnsure: chỉ chủ tệp cài ba trigger cài đặt, mỗi trigger đúng một bản; probeTriggerState.
│   ├── view\                     Dựng sheet quản lý: đọc bộ lọc, sắp xếp và vẽ lại vùng dữ liệu.
│   │   ├── FilterMessages.js      Thông báo lỗi và trạng thái cho bộ lọc sheet quản lý.
│   │   ├── FilterParser.js        Phân tích điều kiện lọc từ sheet quản lý.
│   │   ├── SortSpec.js            Chuẩn hóa cấu hình sắp xếp của sheet quản lý; giữ trần VIEW_SORT_MAX_LEVELS dùng chung với cài đặt sắp xếp chung.
│   │   ├── ViewSheetRenderer.js   Vẽ lại vùng dữ liệu sheet quản lý theo bộ lọc và sắp xếp.
│   │   ├── ViewSheetSetup.js      Tạo sheet quản trị từ DATA_SCHEMA, bổ sung cột điều khiển, ghi chú và validation.
│   │   ├── ViewLedger.js          Sổ trạng thái mỗi sheet quản trị: lượt thử gần nhất (dữ liệu, ô điều khiển, kết quả); quyết sheet cũ và có cần thử lại.
│   │   └── ViewTabTint.js         Tô cam tab sheet quản trị đang cũ, trả màu người dùng đặt khi vẽ xong.
│   ├── Triggers.js                Trigger đánh dấu dữ liệu bẩn và chuẩn bị sheet quản trị (việc cài trigger ở entry/TriggerSetup.js).
│   └── dev\                      CHỈ DÙNG LÚC PHÁT TRIỂN — xóa cả thư mục này trước khi Sheet mang dữ liệu khách hàng thật.
│       ├── DevRunner.js          Cửa web chạy một hàm trong danh sách trắng. Mở một địa chỉ chạy code dưới quyền chủ tệp.
│       ├── reload\               Hàm dò reload trên DEV.
│       │   ├── ReloadProbeKit.js     Đồ dùng chung: chụp và trả lại thuộc tính tài liệu, dòng báo cáo DAT/LOI ném khi ca hỏng.
│       │   ├── ReloadMatrixProbe.js  Tạo fixture nhỏ, mô phỏng onEdit theo ma trận reload và tự khôi phục dữ liệu/thuộc tính.
│       │   └── ReloadPayloadProbe.js Đánh dấu một mã Customer có sẵn rồi hỏi như Sidebar để kiểm nạp lại cùng response; không ghi ô nào.
│       ├── DevToken.js           Thẻ bí mật của cửa trên. Không vào git, nhưng CÓ đẩy lên Google.
│       ├── Smoke.js              Phép thử nhanh: mở được tệp Sheet không, đọc được gì.
│       ├── FreeSheetFixture.js   Dựng hai sheet xem tự do (Kanban ba danh sách, một cột mã nằm giữa) để nghiệm thu luật cột mã bằng tay.
│       ├── FormulaProbeSheet.js  Dựng và xóa sheet `Dò công thức` (ô công thức đổi theo giây, ngẫu nhiên) để đo live model có thấy công thức tự tính lại không.
│       ├── DumpGrid.js           Đo lưới từng sheet: bao nhiêu hàng, bao nhiêu cột, còn chỗ ghi thêm bao nhiêu hàng.
│       ├── SheetIoProbe.js        Cố tình làm hỏng rồi khôi phục một mã hàng 1 để nghiệm thu readColumnMap; chỉ ghi trên DEV.
│       ├── TriggerErrorProbe.js  Cho trigger sửa ô ném lỗi thử để nghiệm thu lỗi trigger thành thông báo và hiện ở Sidebar đang mở.
│       ├── PropertiesProbe.js    Đo hành vi DocumentProperties thật (chuỗi rỗng, khóa chưa có, số) để kho giả của bộ test theo đúng; khóa tạm, xóa trước khi trả.
│       ├── SettingsReadProbe.js  Đếm số lần đọc cài đặt, Category, Sheet và DocumentProperties trong một lời gọi đồng bộ FBM; chỉ đọc, bọc tạm rồi trả lại hàm gốc.
│       ├── NoticeGateProbe.js    Nghiệm thu cổng thông báo trên DocumentProperties thật và đo phí một lần getProperties lạnh.
│       ├── BookBindingProbe.js       Hàm dò cặp mã Sheet và mã script đã ghi, để nghiệm thu chuyển Sheet.
│       ├── AltProbe.js           Dò ứng viên ghi và nghiệm thu khách thử ALT00010 bằng đúng phép xét của chặng đẩy; chỉ đọc, không gọi FBM.
│       ├── DumpRecentLog.js      Đọc tối đa 20 dòng Log cuối trên DEV để chẩn đoán; chỉ đọc, không dùng khi vận hành thật.
│       ├── FbmPerfProbe.js       Đo thời gian từng bước của mỗi lần gọi GAS đồng bộ FBM và các đoạn Extension; bật bằng fbmPerfOn, đọc bằng fbmPerfReport, số liệu ở CacheService. Danh sách bọc có tên đã mất thì báo lỗi, không bỏ qua.
│       ├── FbmPerfScope.js       Dựng phạm vi và dữ liệu cho phiên đo: thu phạm vi về vài khách thử, xóa vài dòng Activity, chỉnh múi giờ tệp DEV.
│       ├── FbmPayloadProbe.js    Đo GAS giải JSON và băm gói Activity nhiều cỡ để chọn cỡ gói một lần gọi.
│       ├── FbmSyncFixture.js     Dựng dữ liệu thử đồng bộ trên Sheet DEV qua cửa bản ghi (ALT00010, CUS-020061, xung đột, mã bị xóa).
│       ├── FbmRecoverFixture.js     Dựng ca lệnh tạo mất phản hồi (FBM-027) trên khách ALT00010 để thử tra lại mà không phải canh đóng tab FBM.
│       ├── FbmSyncBackgroundProbe.js Nghiệm thu dừng đồng bộ nền bằng đúng các cửa Sidebar gọi, đóng request không Extension nào gửi.
│       ├── HashCompatProbe.js    Đếm dòng có dấu vân hiện tại khớp mốc fbmHash đã lưu, dùng sau mỗi lần đổi công thức dấu vân.
│       ├── HardDeleteGuardProbe.js  Hỏi sổ người gác xóa hẳn trên khách thật (một có ID FBM, một chưa) mà không xóa gì.
│       ├── FbmStoresProbe.js     Đo chi phí lệnh DocumentProperties thật và chụp khóa FBM để so trước và sau hàm chuyển kho.
│       ├── FbmSyncStateProbe.js  Đo byte từng DocumentProperties và từng nhánh state FBM mà không trả giá trị nhạy cảm.
│       ├── LogTraceSwitch.js     Bật/tắt LOG_TRACE qua settingsSave như màn Cài đặt: devLogTraceOn ghi "all", devLogTraceOff ghi "off".
│       ├── UiFixtureProbe.js     Xuất bản chụp dữ liệu mẫu thật từ Sheet DEV (không chứa bí mật) cho `3_ShinCRM_UI/`.
│       └── SeedFake.js           Sinh dữ liệu giả cho Customer, Activity, Category và ĐỂ LẠI trên sheet để mở ra xem được. Mọi cột @ lõi khai đều có giá trị. Xóa bằng wipeFakeData.
│
├── client\                       Code chạy trong sidebar. Tệp .html bọc thẻ <script>, hoặc bọc thẻ <style> nếu là tệp chỉ có CSS.
│   │                             Thư mục con chia theo MỤC ĐÍCH, không chia theo đuôi thẻ.
│   ├── Sidebar.html              Trang gốc của sidebar: nhúng mọi tệp client theo đúng thứ tự rồi gọi lượt nạp đầu tiên.
│   ├── sync\\                    Màn hình đồng bộ FBM độc lập, tách khỏi các màn nghiệp vụ.
│   │   ├── fbmSync.html           Điều phối phiên và bridge request thô.
│   │   ├── fbmSyncRender.html     Cổng vẽ của màn FBM: mọi lượt vẽ đi qua đây để ô nhiều dòng được co giãn theo chữ; schema màn hình nằm ở client\schema\sync\.
│   │   ├── fbmSyncConfigCards.html Bảng khai thẻ cấu hình FBM: vùng, phần cài đặt, ô, dòng báo, bản gốc, lệnh lưu, hành động được chạy khi đang sửa.
│   │   ├── fbmSyncConfigEditor.html Bộ sửa thẻ cấu hình FBM đọc bảng khai: xem/sửa, bản nháp, ô đã đổi, cổng chưa lưu.
│   │   ├── fbmSyncShell.html      Shell header, menu nội bộ, công tắc tổng và kiểu bố cục module; công tắc tổng tắt thì thân mờ và khóa điều khiển qua lượt vẽ.
│   │   ├── fbmSyncMachine.html    Máy chạy nền phía Sidebar: mã máy Extension, lệnh giao/gỡ máy, đánh thức Extension khi cài đặt đổi, lời báo máy nền.
│   │   ├── fbmSyncActions.html    Hành động của màn Đồng bộ FBM trong bảng `ACTIONS` chung; lệnh dài chạy qua khóa bay `flights` để bộ vẽ tắt đúng nút đang bận.
│   │   ├── screens\\account.html   Màn Tài khoản FBM, nhận diện, auto-login và relay.
│   │   ├── screens\\run.html       Màn Chạy đồng bộ, dropdown hướng dữ liệu và pipeline.
│   │   ├── screens\\results.html   Màn Kết quả & xử lý, tab tổng hợp/xung đột/nghiệm thu.
│   │   ├── screens\\settings.html  Màn Cài đặt phiên, kết nối Extension và tham số vận hành.
│   │   ├── fbmSyncStatusScreen.html Block trạng thái và tiến trình riêng của phiên.
│   │   ├── fbmSyncSettingsScreen.html Block nhận diện tài khoản được màn Tài khoản FBM tái sử dụng; không còn checkbox ghi.
│   │   └── fbmSyncAuditScreen.html Block preview, audit và chi tiết lỗi/xung đột.
│   ├── link\                     Cầu nối ô đang chọn: ưu tiên postMessage an toàn từ Extension, khi vắng mới mở đường dò máy chủ có nhịp và luật dừng.
│   │   ├── extensionContext.html Cửa kiểm tin CRM_CONTEXT: `wake` bắt buộc, cờ gridRootFound báo bộ lọc click lưới của Extension lỗi thời.
│   │   ├── cellFollow.html       Bảng quyết định kéo khách về ô đang chọn theo wake, đổi vị trí và ô đổi khách ngầm.
│   │   ├── sheetLink.html        Tai nghe CRM_CONTEXT thô từ Extension: đối chiếu reads với Store rồi bật followSelection. Bắt tay có tiếng đáp, đèn sống chết suy từ ACK chứ không suy từ im lặng.
│   │   ├── viewSheetGate.html    Sheet đang mở có phải sheet quản trị không (tiền tố do GAS khai) và khóa các nút chỉ dùng ở sheet quản trị: kho `ViewBlockedActions` mà bộ vẽ đọc để khóa nút kèm lý do.
│   │   ├── selectionPoll.html    Máy trạng thái dự phòng khi vắng Extension: nhịp dò 2/6 giây, bốn luật dừng, đèn sét bốn trạng thái và băng cảnh báo sau ba giây ân hạn.
│   │   └── changeSignal.html     Khi nào hỏi GAS sau tín hiệu kênh /bind, tab hiện lại, mạng nối lại; watchdog kênh im quá ngưỡng.
│   ├── ram\                      Kho dữ liệu trong RAM của sidebar, và đường nhận dữ liệu từ máy chủ.
│   │   ├── store.html            Kho runtime cùng mười đường tra duy nhất được chạm vào nó. Không đường nào nhận tham số chế độ xem.
│   │   ├── columns.html          Cột `@` của hai sheet kho trong RAM (`Store.columns`); thay nhãn đúng các mã cột được nạp lại.
│   │   ├── ingest.html           Chỗ DUY NHẤT biết hình dạng đường truyền { fields, rows }. Bung thành object đúng một lần ở đây.
│   │   ├── screenState.html      Kho trạng thái màn: màn nào đang hiện, khách nào đang xem, ngăn xếp khung (form và sync) với bản ghi, bản nháp, lỗi ô theo phạm vi và trạng thái giao diện. Một object chứ ba biến rời — vì window.screen là tên trình duyệt đã chiếm, khai trùng thì lặng lẽ không có tác dụng.
│   │   ├── refresh.html          Làm mới đúng các mã do trạng thái bẩn trả về; không tự đọc sheet hay đổi Store ngoài hai cửa của Store.
│   │   ├── prefs.html            Bản sao năm núm chọn trong RAM. Ngầm định ở đây phải khớp từng núm với bảng khai máy chủ; việc gửi lên máy chủ là của ACTIONS, tệp này không gọi google.script.run.
│   │   ├── bootstrap.html        Trình tự khởi động: nạp lõi, nạp giao dịch nền song song với việc vẽ màn xem, nhả khóa khung khi danh sách khách đã dùng được.
│   │   └── bootGate.html         Cửa một lượt nạp tại một thời điểm: yêu cầu đến lúc đang nạp xếp thành đúng một lượt kế, lỗi báo sau khi cửa mở lại.
│   ├── schema\
│   │   ├── schemaAccess.html     Cửa tra bảng khai bên client. Hỏi tên trường không có thì ném lỗi kèm gợi ý tên gần đúng, không trả về undefined.
│   │   ├── uiSchema.html         Registry ghép các schema màn lõi; không chứa bố cục cụ thể của màn nào.
│   │   ├── screens\formHeader.html Mảnh schema header dùng chung cho ba form.
│   │   ├── screens\view.html     Schema riêng của màn xem khách.
│   │   ├── screens\customerForm.html Schema riêng của màn thêm/sửa khách.
│   │   ├── screens\activityForm.html Schema riêng của màn thêm/sửa giao dịch.
│   │   ├── screens\noteForm.html Schema riêng của màn ghi chú khách.
│   │   ├── status\common.html    Primitive schema và slot thông tin cho các màn trạng thái.
│   │   ├── status\notices.html   Schema màn thông báo dùng chung: mỗi việc một khối có tiêu đề và chi tiết (lỗi vẽ sheet quản trị, mất Extension, vượt ngân sách ô, nạp thất bại).
│   │   ├── status\loadSummary.html Schema màn tóm tắt lượt nạp.
│   │   ├── sync\screens\           Registry và schema riêng cho bốn màn hình FBM: run, account, results, settings.
│   │   │   ├── run.html             Schema màn Chạy đồng bộ.
│   │   │   ├── account.html         Schema màn Tài khoản FBM.
│   │   │   ├── results.html         Schema màn Kết quả & xử lý.
│   │   │   ├── settings.html        Schema màn Cài đặt phiên.
│   │   │   └── index.html           Registry màn hình, shell và schema action dùng chung.
│   │   ├── sync\results\           Schema dùng chung cho status, issues, audit và conflict của kết quả FBM.
│   │   │   ├── status.html           Schema trạng thái phiên.
│   │   │   ├── issues.html           Schema preflight, issue và retry.
│   │   │   ├── audit.html            Schema preview và nghiệm thu.
│   │   │   └── conflict.html         Schema xử lý xung đột.
│   │   ├── fieldLogic.html       Ngầm định của form thêm mới: bảng DEFAULTS (ngầm định máy, mốc today/now), rồi ngầm định kênh Sidebar qua bộ áp chung fieldDefaultsApply.
│   │   └── schemaCheck.html      Phép tự kiểm bảng khai cột, chạy được ở cả hai phía.
│   ├── style\                    Hình thức DÙNG CHUNG cho mọi màn. Chỉ có <style>, không khai tên JavaScript nào.
│   │   ├── tokens.html           Khối biến CSS: màu, cỡ chữ, khoảng cách. Đổi diện mạo thì vào đây.
│   │   ├── frame.html            Bố cục năm vùng: thanh trên, vạch tiến trình, khối thông tin, thân cuộn, chân trang.
│   │   └── components.html       Hình thức của thứ engine dựng ra: hàng, card, trường, ô nhập, chip, nút, danh sách nổi của họ popup. Hai mặc định của spatialConfig nói ở đây một lần thay vì dán vào từng thẻ.
│   ├── vendor\                   Thư viện ngoài chép nguyên văn, bọc trong <script>; dòng đầu ghi tên, phiên bản, giấy phép, nguồn. Không sửa ruột.
│   │   └── idiomorph.html        idiomorph 0.8.0 (0BSD): so khớp cây mới vào DOM đang hiện, phần của bộ vẽ; giữ nguyên nút, chữ và con trỏ của ô đang gõ.
│   ├── ui\                       Bộ máy giao diện màn nào cũng gọi được. spatialConfig giữ toàn quyền về khoảng cách.
│   │   ├── progress.html         Vạch tiến trình cho mọi lượt gọi máy chủ (đếm số lời gọi đang chờ) và kho bận duy nhất SIDEBAR_BUSY: việc có chữ chờ và khóa hành động, nút tự khóa theo khóa của nó.
│   │   ├── icons.html            Bộ glyph SVG nội tuyến, tra theo tên. Tên lạ thì ném lỗi chứ không vẽ nút trống.
│   │   ├── uiClassMap.html       Lớp của riêng khung (`shellSolo`) và hàm tra nó; mọi lớp component khác nằm ở bảng đăng ký `uiCatalog.html`.
│   │   ├── uiCatalog.html        Bảng đăng ký danh mục UI_CATALOG: tên component, thẻ, tham số mở, bố cục cố định. Chỗ duy nhất ra lớp bố cục và validator cây; builder, bộ vẽ, test cùng đọc.
│   │   ├── uiBuilder.html        Hình dạng MỘT node Block, dựng theo bảng đăng ký. Khóa ngoài bảng bị ném lỗi — đó là cách luật "không có style tự do" thành thật.
│   │   ├── uiComponents.html     Hàm dựng các component của bảng đăng ký mà màn gọi (Title, Notice, Badge, Input, Toggle, Check, HeaderGroup, FooterBar, HeaderRow, ActionBar, KeyValue, ListItem, Steps, Tabs, Table, Collapse, LogCard...). Chỉ ghép dòng bảng thành cây, không vẽ, không tự chọn lớp.
│   │   ├── screenBuild.html      Lối viết tắt của UI_SCHEMA thành cây Block: mảng lồng mảng, chuỗi trần thay cho object, cụm group/rows. Không chạm DOM nên kiểm được offline.
│   │   ├── slots.html            Ba vùng nội dung tùy lúc chạy: danh sách giao dịch (mỗi dòng một ListItem), khối thông tin chung (bốn hàng Row), khối ghi chú (một Text bấm được). Trả về cây Block chứ không trả chuỗi HTML.
│   │   ├── renderEngine.html     Cây Block thành HTML rồi so khớp vào bốn vùng bằng renderMorph (cửa ghi DOM duy nhất). Thoát ký tự, dịch spatialConfig thành style, và renderTarget — cách DUY NHẤT đổi nội dung màn; renderClassSet, renderStyleSet, renderValueSet, renderElementMake là bốn cửa duy nhất đổi lớp tạm, ghi số đo lên style, ghi chữ vào ô và tạo phần tử tạm ngoài cây Block; renderNodeSet đổi thuộc tính Block rồi vẽ lại vùng chứa nó, renderLocked là chỗ duy nhất quyết điều khiển vẽ khóa.
│   │   ├── renderControls.html   Phần lá của các vai mới trong bảng đăng ký (tiêu đề, nhãn nhỏ, ô nhập, công tắc, ô đánh dấu, tiến trình) và ruột của Field dạng ô dựng sẵn. Thuộc bộ vẽ; renderNode gọi bảng RENDER_LEAVES.
│   │   ├── actions.html          Các hành động của cả hệ thống, tra theo tên. Không chạm DOM và không gọi máy chủ trực tiếp, nên mọi thân hàm kiểm được offline. Việc chặng sau thì ném lỗi có tên chứ không để thân rỗng.
│   │   ├── actionError.html      Cửa báo lỗi duy nhất `errorReport(err, { key, action, fallback })`: bảng ERROR_KINDS quyết tiêu đề, kênh Log (sheet hoặc fbm) và chống lặp; lỗi thành thông báo ở dải chữ, ghi Log đúng một lần. Không hộp thoại bật lên.
│   │   ├── dispatch.html         Một tai nghe click duy nhất đặt ở khung. Chỗ DUY NHẤT đọc data-* thành payload, đặt con trỏ theo focusId, và chuyển lỗi cho actionError.html — nhờ vậy actions.html không chạm DOM.
│   │   ├── fieldInvalid.html     Câu báo cho kết quả kiểm ô của GAS (gộp lý do mỗi ô một dòng); tô đỏ ô thuộc kho của khung, tệp này không tự kiểm gì.
│   │   ├── recordDecision.html   Popup xung đột và popup bận khi lưu theo ảnh chụp người dùng đã xem bị cửa ghi từ chối. Form sửa và màn xung đột FBM cùng một luật nên cùng tệp này, chỉ khác bộ chữ.
│   │   ├── notices.html          Nơi duy nhất giữ các việc người dùng cần biết (bảng NOTICE_TOPICS quyết thứ tự, cách tắt, cách hiện; noticeZoneSet/noticeZoneClear cho kết quả thao tác theo vùng) và hộp danh sách thông báo; không đổi màn đang đứng.
│   │   ├── statusStrip.html        Dải chữ duy nhất #sidebar-status: chọn một dải theo ưu tiên (bận có khóa, đếm ngược hoàn tác, bận không khóa, thông báo) từ ba kho và vẽ bằng component danh mục. Không giữ trạng thái.
│   │   ├── dialog.html           Hộp nổi duy nhất trên lớp #shin-layer: dialogOpen, dialogChoose, dialogConfirm, dialogResolve; Esc, bấm nền và nút X ra cancel.
│   │   ├── unsavedChanges.html   Cổng dirty dùng chung: giữ action chờ, modal ba lựa chọn, highlight trường thay đổi và cảnh báo mặc định khi đóng tab.
│   │   ├── menu.html             `Menu` của họ popup: danh sách mở bằng bấm nút. Menu nổi (mục mang data-action, chạy qua bộ phát click) và `Choice` (chọn là ghi giá trị vào nút rồi phát change); dòng, phím, nguồn gọi bốn công cụ popup.
│   │   ├── collapse.html         Đo xem khối có tràn trần chiều cao hay không rồi mới quyết có nút Xem thêm — phép đo mà bản khai không nói được vì nó phụ thuộc nội dung thật.
│   │   ├── popupList.html        Công cụ vỏ của họ popup: hàm dựng dòng duy nhất (dòng khách, dòng danh mục, mục menu), dòng sáng đọc từ DOM, định vị, lật lên gần đáy, đóng khi bấm ngoài; `open` (đổ dòng, hiện, giữ `aria-expanded`) và `commit` (ghi `data-value`, phát `change`) là cửa chung của Combo và Menu.
│   │   ├── popupKeys.html        Công cụ bàn phím của họ popup: đổi một cú phím thành ý định (mũi tên, Enter, Tab, Esc); phím lúc đang ghép chữ tiếng Việt thuộc bộ gõ. Hộp quyết định cũng dùng.
│   │   ├── popupFilter.html      Công cụ lọc theo chữ gõ của họ popup: lọc không dấu, mục khớp đúng lên đầu, có nên sáng dòng đầu.
│   │   ├── popupSource.html      Công cụ nguồn danh sách của họ popup: tại chỗ (options, danh mục), tìm khách (trần số dòng), mục menu (dấu đọc từ Prefs).
│   │   ├── search.html           Hộp tìm khách: mở, đóng giữ chữ, tạm ẩn khi rời màn xem, dấu bật trên nút kính lúp. Ô gõ là một `Combo` nguồn khách.
│   │   ├── combo.html            `Combo` của họ popup: ô mở bằng gõ chữ (ô danh mục, ô chọn khách, ô tìm khách). Không lọc giữa lúc ghép chữ tiếng Việt; kết quả về muộn không đè lượt gõ mới.
│   │   └── inputs.html           Hai nếp gõ chung của mọi form: Enter nhảy sang ô kế tiếp và dừng ở nút Lưu, và dán một khối nhiều dòng thành nhiều ô rồi nhuộm vàng chỗ máy tự điền.
│   ├── screen\                   Một tệp một màn người dùng nhìn thấy. Màn được mang theo style riêng, vì style đó chết cùng màn đó.
│   │   ├── statusScreen.html     Điều phối dữ liệu cho màn tóm tắt nạp và màn thông báo dùng chung; không ghép HTML và không chạm DOM.
│   │   ├── viewScreen.html       Màn xem khách — màn mặc định. Biết KHI NÀO vẽ lại cái gì, không biết vẽ ra sao. Chỗ duy nhất nối ScreenState.currentCustomerId với Store.
│   │   ├── formScreen.html       Ba màn form dùng chung một trình tự: mở sửa, mở thêm mới, mở lồng, đóng từng lớp. Suy tiêu đề rồi chèn vào vùng header, và tính id ô nhập đầu tiên cho bên đặt con trỏ.
│   │   ├── formSyncInfo.html     Thông tin đồng bộ của form sửa: đọc cột đồng bộ từ GAS vào khung, đánh dấu cũ khi bản ghi đổi trên Sheet (gồm lúc màn đồng bộ đè lên form) và đọc lại khi khung về đỉnh.
│   │   ├── viewSyncInfo.html     Nhãn đồng bộ và mã khách FBM của màn xem khách: một lời gọi `record_sync_labels` cho khách và các giao dịch đang hiện, một quy tắc đọc duy nhất, đánh dấu cũ khi bản ghi đổi (cửa `screenSyncStale` chung với form).
│   │   ├── settingsScreen.html       Màn Cài đặt (phần vẽ): cây trang từ bảng khai GAS (trang danh mục, trang sửa, trang trỏ), ô theo kind, giá trị đang hiện của một trường
│   │   ├── settingsScreenDefaults.html  Trang ngầm định của một kênh nhập: thẻ theo sheet, mỗi mục [Mã cột] [Xóa], [Loại], [Giá trị]; thêm và đổi thẻ.
│   │   ├── settingsScreenItems.html  Trường có nhiều mục của màn Cài đặt (dòng kiểu cột, cấp sắp xếp): vẽ, thêm, đổi thứ tự và bỏ mục.
│   │   ├── settingsScreenFlow.html   Màn Cài đặt (phần luồng): mở và đọc, đi giữa các trang, lưu theo trang, đặt phần hỏng khóa về mặc định, provider cổng chưa lưu
│   │   └── settingsScreenActions.html Hành động của màn Cài đặt trong bảng ACTIONS (đi giữa trang, sửa trường có nhiều mục); nạp sau ui/actions.html
│   ├── save\                     Đường ghi và đường xóa phía client. Tách khỏi ui\ vì đây là ba tệp duy nhất biết hình dạng câu trả lời của hai cửa máy chủ.
│   │   ├── formCollect.html      Bộ nghe chung: input/change của ô mang data-field ghi thẳng vào kho của khung form (chỗ duy nhất đọc giá trị nhập từ DOM); dựng giá trị gửi lên từ kho. Bỏ qua ô data-readonly, cố ý không ép kiểu số — cửa ghi là bộ phân tích duy nhất.
│   │   ├── saveFlow.html         Đường bấm Lưu: gửi đúng những trường đang có mặt trên form, tô đỏ chỗ cửa ghi trả về, lưu xong thì đóng một lớp form chứ không đóng cả ngăn xếp.
│   │   └── pendingDelete.html    Xóa có hoàn tác: bấm Xóa không gửi gì, mã vào bộ chờ và dải hoàn tác đếm ngược. Mặt nạ ở tầng hiện, Store không bị sửa cho tới khi máy chủ trả lời.
│   └── util\
│       ├── serverCall.html       Bọc google.script.run thành Promise kèm vạch tiến trình. Cửa duy nhất thấy cả hai đầu một vòng gọi, nên phép đo thời gian cũng ở đây. Cố ý KHÔNG tự hiện lỗi — việc đó của bên gọi. Hết hạn chờ thì tự ghi Log và gắn kết quả ghi vào lỗi.
│       ├── callTiming.html       Sổ đo từng vòng gọi. Tách tổng thời gian thành ba phần: máy chủ tính toán, tiền đi đường, trình duyệt bung và vẽ.
│       ├── valueText.html        Giá trị trong RAM thành chuỗi bày vào ô: số có dấu chấm nghìn, chuỗi thời gian thành dạng thẻ input chịu nhận.
│       └── textNormalize.html    Bản sinh đôi client của server\util\TextNormalize.js. [RÀNG BUỘC CỨNG] hai bản phải giống nhau.
│
└── fbm_sync\                     Module đồng bộ FBM. Đọc được DATA_SCHEMA; phần lõi TUYỆT ĐỐI không đọc ngược vào đây.
    ├── auth\AutoLogin.js       Cấu hình đăng nhập, chính sách tự đăng nhập và mở lượt đăng nhập (thử, hủy phiên cũ, tự đăng nhập khi phiên hết).
    ├── auth\LoginStores.js     Hai kho đăng nhập tách theo người ghi: credential `FBM_CREDENTIAL_V1` (bản mã, phần công khai) và dấu lần thử `FBM_LOGIN_ATTEMPT_V1`; cổng đọc, cổng ghi và công cụ tính dấu lần thử.
    ├── auth\LoginTools.js      Công cụ thuần của lượt đăng nhập: mô tả request từng bước trang Login (ô cần mật khẩu để trống cho Extension điền), đọc salt, chọn database/đơn vị, quyết định lệnh khóa trang, khớp danh tính, cổng tự đăng nhập
    ├── auth\LoginRun.js        Chặng đăng nhập theo hợp đồng chặng chung (`CURSOR_TABLE.login`): đọc response từng bước trang Login, authorize, grid User; bước kết ghi dấu lần thử và đóng hoặc tiếp tục lượt.
    ├── auth\SessionStage.js   Chặng phiên (`CURSOR_TABLE.session`): mở bằng một công cụ `sessionGateOpen` từ hai chỗ (bước phát request gặp cursor có cổng khi phiên chưa xác minh, hoặc phản hồi đáng ngờ); kết luận phiên sống/hết hạn/đáng ngờ, xác minh danh tính, gửi lại request đọc một lần, mở lượt tự đăng nhập qua cổng `autoLoginGate`.
    ├── schema\FbmFields.js      Field map, controller và trạng thái FBM.
    ├── SyncSchema.js             Khai 8 cột thuần đồng bộ. Tám cột này không được xuất hiện trong DATA_SCHEMA.
    ├── protocol\Protocol.js     Envelope và parse response.
    ├── transport\Budget.js       Ngân sách thời gian và kích thước kênh GAS–Sidebar–Extension (một nơi giữ con số).
    ├── transport\TransportCore.js Hợp đồng request (`requestIssue` cấp mã, deadline, chữ ký), retry đọc an toàn và bảng lỗi đường truyền (`transportRecoverPlan`, `transportReissue`: GAS quyết tải lại trang hay mở tab, Extension không tự tải lại); cổng phiên không còn ở đây mà ở bước phát request của lát và chặng phiên.
    ├── transport\PushFlow.js    Các bước của một ứng viên đẩy (mở form, lưu, đọc xác nhận, dọn dấu) và quyết lỗi đẩy.
    ├── transport\PushApply.js   Áp kết quả chiều đẩy lên dòng Sheet: pha 1 `pushResultSent` và các hàm dựng patch ghi mốc `fbmHash` (nơi duy nhất của chiều đẩy ghi mốc).
    ├── transport\PushRecover.js    Tra lại lệnh tạo mất phản hồi theo khóa (khách theo MST, giao dịch theo dấu `#SC`) rồi nối id FBM hoặc cho tạo lại.
    ├── transport\PushStage.js   Người điều phối chặng đẩy theo hợp đồng chung: nhận response, quét lại và cổng chấp thuận, xét từng mã, chốt lượt.
    ├── transport\PullFlow.js    Mở lượt đọc (`startRun`: nối lượt dở theo cột `resumable` của bảng cursor, luôn kiểm lại phiên trước), preflight, đọc Customer và đọc Activity.
    ├── transport\OpenStages.js  Các chặng đầu lượt theo hợp đồng chặng chung: xác thực Customer/Activity (`authorize_*`), grid User của lượt đọc danh tính, nạp danh mục (`lookup`, cả lô lỗi thì dừng), grid Customer của lượt kiểm liên kết; bước kết chọn chặng kế.
    ├── transport\RequestSettings.js Cài đặt dựng request: hằng địa chỉ FBM, `scriptSettings(state)` của một lát, phép kiểm `requestCfg` đầu mọi hàm dựng (thiếu cfg thì ném `FBM_REQUEST_SETTINGS_MISSING`).
    ├── transport\ScanJob.js     Việc quét: cấp scan_job/scan_chunk, đối chiếu gói với cursor, chạy lại khi tab mất việc.
    ├── transport\CustomerCount.js Bước đếm khách cuối lượt và thân Giữ phiên: số khách mốc, request đếm cùng bộ lọc với lượt lấy danh sách, lệch mốc thì chạy Quét nhanh.
    ├── transport\ActivityScan.js Lấy toàn bộ giao dịch bằng việc quét giữ id đã biết: chia khoảng ngày khi quá lớn, đọc lại theo id trước khi gắn cờ "không thấy".
    ├── transport\ActivityBatch.js Lô giao dịch nhiều khách một lần gọi GAS: kế hoạch lô trong cursor, vị trí trang ở khóa riêng, lỗi từng khách.
    ├── transport\EntryPoints.js Web App relay (doPost/doGet): kiểm khóa, Sheet, mã giao thức, lệnh relay rồi chuyển vào cửa lệnh; khóa relay và địa chỉ Web App.
    ├── read\RecordSyncInfo.js Đọc thông tin đồng bộ của một bản ghi (FBM ID, dấu vân, tình trạng, lần đồng bộ cuối) cho nhóm "Đồng bộ FBM" của form; chỉ đọc, đi qua lệnh `record_sync_info`, không thuộc DATA_SCHEMA.
    ├── read\RecordSyncLabels.js Đọc nhãn đồng bộ (chữ và tông do bảng `FbmSync.SYNC_LABELS` quyết) và mã khách FBM cho màn xem khách và các giao dịch đang hiện; chỉ đọc, đi qua lệnh `record_sync_labels`.
    ├── control\ControlPort.js  Cửa lệnh duy nhất `controlDispatch`: bảng lệnh đóng (lệnh lạ trả COMMAND_UNKNOWN), khóa, danh sách lệnh relay, lọc kết quả theo danh sách trường.
    ├── control\ConflictCommands.js  Hai lệnh xung đột (`open_conflict`, `confirm_conflict`): người điều phối gọi công cụ của Conflict.js.
    ├── control\PushCommands.js  Lệnh mở lại nhóm bản ghi lỗi đẩy (`retry_push_failures`), không mở lượt.
    ├── control\SettingsCommands.js Lệnh cài đặt của cửa lệnh (`save_settings`, `set_master`, `reset_settings`) và gói cài đặt cho màn đồng bộ, đều đi qua cổng cài đặt chung.
    ├── state\State.js            DocumentProperties, cursor và progress.
    ├── state\WorkStores.js       Kho làm việc của một lượt: bảng `RUN_WORK_STORES` khai mọi tên kho (kho bit, danh sách nhiều khóa, khóa đơn), kho bit "đã thấy", `workStoreClear` xóa hẳn ở mở và đóng lượt.
    ├── state\RequestWatch.js     Canh request GAS phát cho Extension trong một lời gọi: request đang chờ, đã trả lời, nộp lặp; request quá hạn bị bỏ thì ghi phát hiện, bước đóng lời gọi của phạm vi `fbm_sync` ghi Log.
    ├── state\Run.js              Mở và đóng Lượt (`runOpen` và nhãn lượt, `runClose`, `runFail`, bảng kết luận `RUN_VERDICTS`, thu hồi lượt quá hạn).
    ├── state\RunStop.js          Lệnh Dừng: cờ dừng ở khóa riêng ghi không cần khóa điều phối, lát áp cờ trước khi phát request.
    ├── state\Slice.js            Khung lát: `runSlice` (giữ một bản ô lượt mỗi lát và ghi kho một lần ở `sliceClose`, áp cờ dừng, đóng lượt bị bỏ ngỏ, lỗi một đường), `sliceContinue` cho lệnh `continue`, `replyAdmit` (phép kiểm chung của mọi kết quả và lỗi nộp về: thu hồi lượt quá hạn, bỏ response không thuộc request đang chờ, dừng khi lệch mã hợp đồng), bảng `CURSOR_TABLE` chọn bộ xử lý theo cursor, `transportFailureRun` khi Extension không gửi được request.
    ├── state\RunPlan.js          Dãy chặng của từng kiểu lượt (`RUN_PLANS`), `runPlanOf` tra bảng và ném `SYNC_UNKNOWN_SCAN` khi kiểu hay mức quét lạ, `runPlanNext` đi tiếp trong dãy.
    ├── state\PropertyBuffer.js   Phần riêng của đồng bộ FBM trên `server/state/DocumentStore.js`: `FbmSync.props()` ghi gộp trước khi nhả khóa điều phối, trace ghi một lần; `withLocalSnapshot` mở một lần gọi cho preflight chạy ngoài `runEntryPoint` (đọc Sheet đi qua bản đọc chung `server/sheet/SheetReadCopy.js`).
    ├── state\Scope.js           Phạm vi khách của lượt (`scope`, `scopeResolve`) và khoảng nghỉ giữa hai request FBM (`requestGapMs`); mọi tham số khác đọc qua cổng cài đặt chung.
    ├── state\FbmSettings.js     Khai các phần cài đặt của đồng bộ FBM (công tắc tổng, tham số phiên, tài khoản, Extension, lịch nền, tự đăng nhập) cho cổng cài đặt chung và dựng lịch nền dạng theo tiến trình.
    ├── state\PullDefaults.js     Phần cài đặt defaults_fbm_pull của fbm_sync (ngầm định Xác thực khi kéo khách từ FBM) và công cụ lấy ngầm định đã kiểm cho bản ghi mới kéo về.
    ├── state\Scheduler.js        Sổ tiến trình nền một khóa (lần xong, lần lỗi, số khách mốc, con trỏ Vòng xoay; một cổng đọc, một cổng ghi) và công cụ tính tiến trình nào đến hạn, không mở lượt.
    ├── state\BackgroundMachine.js Kho máy chạy nền (một máy được giao), kiểm máy hỏi có được chạy nền không, tự nhận thay máy im, bản xem máy cho Sidebar.
    ├── state\Heartbeat.js        Người điều phối lần hỏi GAS của Extension (`heartbeatRun`): giao lượt tay đang chờ, kiểm máy nền, đóng lượt bỏ dở, mở tiến trình nền đến hạn, trả lệnh giữ/tắt chuông.
    ├── read\GridRead.js          Grid metadata, phân trang và category request.
    ├── read\CustomerScan.js      Chặng quét khách theo hợp đồng chung: mỗi gói tính lý do đọc từng khách, đánh dấu danh sách đọc, tiến cursor; gói cuối kiểm đủ số, xét khách vắng, để tổng thành số khách mốc chờ đóng lượt.
    ├── read\ActivityLayers.js    Kho của lớp giao dịch (danh sách đọc, thứ tự top, khách vắng) và chọn khách cần đọc: lớp 2 so giao dịch cuối, lớp 3 quét từ khách mới nhất xuống, lớp 4 Vòng xoay đi theo số CUS; tập khách và thứ tự ở khóa riêng theo số CUS.
    ├── read\BatchDecide.js       Hàm quyết thuần của lô đọc chi tiết: ghép lô thành bản ghi và lỗi từng khách (`batchRecordsOf`), đối chiếu vắng mặt (`absentFind`), kết quả vòng tra mã (`lookupDecide`); không đọc kho, không ghi.
    ├── write\RequestBuilders.js  Builder Customer/Activity create/edit.
    ├── write\PushCandidates.js   Phép xét một dòng của chặng đẩy (pushEligible), dựng ứng viên và phép chờ sửa; preflight dùng chung.
    ├── write\FormValues.js       Trích giá trị từ response mở form FBM để dựng lệnh ghi tiếp theo.
    ├── write\SheetSave.js        Cửa ghi Sheet duy nhất của module đồng bộ; ghi thất bại thì ném lỗi.
    ├── reconcile\Fingerprint.js  Chuẩn hóa giá trị và ngày, dấu vân bản ghi, so ba dấu vân.
    ├── reconcile\TextHash.js     Hàm băm chữ dùng chung cho dấu vân bản ghi và dấu phạm vi khách.
    ├── reconcile\Conflict.js     Hai lệnh xung đột (mở, chốt), bước kết của chặng mở và cửa ghi chốt `conflictSettle`.
    ├── reconcile\ConflictStage.js Chặng `conflict_refresh` theo hợp đồng chung: response mở bản ghi FBM thành DTO xem xung đột.
    ├── reconcile\Identity.js     Liên kết tài khoản FBM của file, đối chiếu danh tính đang chạy và bảng kiểm ID Customer.
    ├── reconcile\RecordMap.js    Ánh xạ bản ghi FBM sang schema nội bộ: nối định danh khách (ID, mã khách, MST), dựng record kèm dấu vân, nối Activity vào khách cha, giữ trường chỉ thuộc ShinCRM.
    ├── reconcile\ConnectionSave.js  Lưu kết nối tài khoản FBM: kiểm liên kết và form đăng nhập, GAS quyết giữ/lưu/xóa credential, ghi ba kho một lần.
    ├── reconcile\Pull.js         Đối soát chiều pull và ghi thay đổi an toàn.
    ├── reconcile\CategoryGate.js Cổng danh mục của lần gọi (map từ Category, mã bị chặn của phiên) và phép kiểm ô danh mục cho cả hai chiều.
    ├── reconcile\CategoryLookup.js Đối chiếu bảng tra danh mục FBM của phiên với Category; không ghi Sheet.
    ├── reconcile\SyncPermission.js Quyền đồng bộ một bản ghi: ô Cho phép đồng bộ FBM, Customer cha, người phụ trách giao dịch.
    ├── report\Report.js          Ghi Log trạng thái lượt, gom vấn đề theo bản ghi, bản xem trước.
    ├── report\StatusView.js      Status công khai cho Sidebar: đọc kho một lần, dựng thuần tone, nút, tiến độ, cảnh báo, câu hiển thị.
    ├── diagnostic\Trace.js       Trace hop độc lập, chỉ giữ metadata giới hạn trong DocumentProperties.
    ├── report\Preflight.js       Checker riêng của module FBM; gọi Core checker, kiểm cổng rẻ và cấu hình trước phiên.
    └── report\PreflightPush.js   Phần preflight của chặng đẩy: đếm đúng tập ứng viên chặng đẩy dựng, dòng bị chặn quyền, dấu vân lệch mốc.
```

## tests — bộ kiểm chạy trên máy

Không đẩy lên Google. Nó nạp chính tệp code thật vào một hộp cát của Node rồi gọi hàm thật, nên nó kiểm code đang chạy chứ không kiểm một bản chép lại.

Giới hạn phải biết: xanh ở đây nghĩa là **logic đúng**, không có nghĩa là chạy được trên Google. Lời cuối vẫn thuộc về `node tests/gas.js <tên hàm>`.

```
tests\
├── run.js                        Chạy cả bộ. Thêm chủ đề mới thì thêm một tệp vào cases\ và một dòng vào đây.
├── preview.js                    Gộp Sidebar.html thành một tệp mở được bằng trình duyệt, ghim khung 300 pixel và cắm google.script.run giả. Dữ liệu do chính hộp cát của bộ kiểm sinh ra nên không cần mạng và không ô nào của khách thật rời khỏi Google. Thêm --serve thì mở cổng 4173.
├── check-sheet.js                Đối chiếu hàng 1 của tệp Sheet thật với bảng khai. Cần mạng.
├── gas.js                        Chạy một hàm thật trên Google qua cửa DevRunner. Cần mạng.
├── lib\
│   ├── assert.js                 Các phép so và bộ đếm đạt/trượt.
│   ├── load-gas.js               Nạp tệp .js và .html thật vào hộp cát vm, dựng lại vùng tên chung của Apps Script, cấp sẵn LogGate; phần riêng của đồng bộ FBM gọi sang `fbm/hop-gas.js`.
│   ├── fake-sheet.js             Tệp Sheet giả trong RAM, TỰ ĐẾM số lệnh setValues và deleteRows.
│   ├── gas-stubs.js              Utilities, Logger, PropertiesService, console giả — vừa đủ phần mà code gọi tới.
│   ├── dung-hop.js               Dựng sẵn hộp cát kèm sheet giả và hàm ghi ô theo mã cột. Nơi duy nhất giữ danh sách đường dẫn tệp máy chủ.
│   ├── settings-box.js           Hộp cổng cài đặt có Category (giá trị Xác thực cho trước) và phép lọc thông báo theo chủ đề, cho các ca cài đặt và ngầm định.
│   ├── dung-client.js            Hộp cát RIÊNG cho tệp client. Riêng vì server và client có hàm sinh đôi cùng tên, chung hộp thì bản nạp sau đè bản nạp trước.
│   ├── dom-gia.js                DOM giả là cây nút thật: nút chữ, thuộc tính có thứ tự, value/checked sống tách thuộc tính, vùng bôi đen, phân tích và in HTML, bộ chọn không hiểu thì ném lỗi. Đủ để thư viện so khớp của bộ vẽ chạy trong Node.
│   ├── dom-gia-bo-chon.js        Bộ chọn CSS của DOM giả; bộ chọn không hiểu thì ném lỗi.
│   ├── khung-gia.js              Gắn vào hộp cát bốn vùng sidebar dựng trên dom-gia cùng các tên toàn cục DOM bộ vẽ cần; `_els[id]` tra sống trên cây.
│   ├── khung-form.js             Khung chung cho ca form: tầng màn form, bộ vẽ, bảng khai thật, kho trạng thái và bộ nghe chung trên khung giả; `goO` gõ vào ô như người dùng.
│   ├── strip-comments.js         Bỏ chú thích trước khi quét mã, để docstring được phép nhắc tên mà mã thì không.
│   ├── gas\                      Mảnh dựng môi trường GAS giả mà mọi tệp ca dùng chung; tệp ca không tự dựng lại.
│   │   ├── kho-thuoc-tinh.js     Ba kho thuộc tính giả theo đúng hành vi kho thật (khóa chưa có trả null, lưu thành chuỗi), đếm lệnh theo tên, và kho gãy.
│   │   ├── lan-goi.js            Chạy một đoạn code trong một lần gọi qua cửa vào thật runEntryPoint.
│   │   ├── doc-log.js            Đọc dòng dữ liệu của sheet Log, có thể nhả bộ đệm trước.
│   │   └── mau-ban-ghi.js        Ghi khách hoặc giao dịch mẫu theo mã cột, nhận đối tượng chứ không nhận tham số theo vị trí.
│   ├── sidebar\                  Mảnh nạp tệp client của Sidebar.
│   │   ├── canh-loi.js           Cảnh Sidebar tối thiểu (hộp, thông báo, dải chữ, cửa báo lỗi) với GAS giả, dùng chung cho test lỗi thao tác và tin báo một lần.
│   │   ├── nap-sidebar.js        Nạp tệp client theo thứ tự include() của client/Sidebar.html; tệp ngoài Sidebar thì nổ.
│   │   ├── hop-lien-ket.js       Hộp cho tầng liên kết client/link: đồng hồ, hẹn giờ, DOM giả, callServer trả ngay.
│   │   ├── dai-day.js            Vỏ dải chữ cho bộ kiểm không có DOM: đọc statusStripState thành banner/nút như các phép kiểm dòng báo cũ.
│   │   ├── fbm-cai-dat.js        Gói cài đặt FBM đúng dạng GAS trả cho Sidebar, dùng chung cho test màn đồng bộ.
│   │   ├── cay-man.js            Cây Block mà builder sinh ra cho từng màn (danh sách màn đọc từ UI_SCHEMA và FBM_SYNC_UI_SCHEMA, cây slot nở trên kho mẫu), để luật cấu trúc UI kiểm trên cây.
│   │   ├── kho-mau.js            Kho mẫu ba khách, ba giao dịch và ctx slot, dùng chung cho ca slot và kịch bản cây.
│   │   ├── bo-dong-bo.js         Sidebar Đồng bộ FBM thật trong hộp cát với DOM giả, renderer giả và đồng hồ giả không tự nổ.
│   │   ├── hanh-trinh.js         Hành trình người dùng trên Sidebar Đồng bộ FBM: Sidebar đã gắn listener thật, GAS giả giữ công tắc tổng và công tắc nền, bấm/đổi ô qua listener của tài liệu.
│   │   ├── tep-dong-bo.js        Danh sách tệp giao diện Sidebar Đồng bộ FBM cho các ca kiểm tĩnh đọc chung.
│   │   ├── schema-node.js        Duyệt mọi node của một cây Block.
│   │   └── ten-hanh-dong.js      Bảng tên hành động của Sidebar.
│   ├── ext\
│   │   └── nap-extension.js      Đường dẫn tệp Extension khai một chỗ và nạp một tệp Extension vào hộp có biến của trình duyệt.
│   ├── fbm\
│   │   ├── hop-buoc.js           Hộp cát của sổ bước nghiệp vụ: một lượt đang mở ở bước kéo khách, để kiểm mỗi đường đóng lượt đóng đúng bước.
│   │   ├── hop-gas.js            Phần cấp sẵn riêng của đồng bộ FBM mà bộ nạp gọi trước, sau từng tệp và sau cùng (bảng cho phép, phiên giả, đầu dãy sạch); `TEP_KHUNG_LUOT` là bộ tệp khung lượt mọi hộp đồng bộ nạp.
│   │   ├── hop-day.js            Hộp GAS thử chặng đẩy dùng chung cho các ca `Push*`: phiên đã xác thực, ứng viên và cài đặt định sẵn, mở lượt quét, ứng viên tạo Activity.
│   │   ├── hop-preflight.js      Hộp cát chung của các ca preflight: nạp tệp GAS, Core giả, nền mặc định, hàm dựng ứng viên.
│   │   ├── ma-tran.js            Khung dùng chung của ma trận FBM: bản ghi mẫu, lưới FBM qua executor thật, lệnh chốt xung đột, hộp ba khách xung đột.
│   │   ├── dat-state.js          Dựng ô lượt cho test qua cổng đọc và ghi state của GAS (GAS không có cửa vá state riêng).
│   │   ├── cai-dat-thu.js        Dựng và đọc cài đặt đồng bộ của hộp thử qua đúng cổng `settingsSave`, kể cả đổi lịch nền dạng theo tiến trình sang phần thay đổi.
│   │   ├── keo-ve.js             Gọi chặng kéo về như lớp xả đọc gọi (`keoVe` qua cửa ghi `pullPageApply`, `keoLo` qua `pullBatchApply` trên ô lượt): dựng ngữ cảnh lời gọi và xóa mục chờ xác nhận đã khớp như người điều phối.
│   │   ├── ung-vien-day.js       Định sẵn ứng viên chặng đẩy trong hộp thử (`datUngVienDay`, `boUngVienDay`).
│   │   ├── hop-keo.js            Hộp cát cho chặng kéo về (`hopKeoVe` đủ chặng quét, `hopKeoBien` chỉ cửa ghi kéo về) và bảng danh mục thử `congDanhMucThu`.
│   │   ├── tab-fbm-gia.js        Tab FBM giả chạy executor thật của Extension (`tabGia`), cùng hàm dựng response lưới và trả lời giả cho phần tử cửa ghi.
│   │   ├── luot-day-du.js        Lượt đồng bộ Khách + Giao dịch đầy đủ với FBM giả phân trang (`chayLuotDayDu`), dùng chung cho các ca `WorkflowPipeline*`.
│   │   ├── worker-nhip.js        Service worker thật với Chrome giả cho nhịp nền, đếm tìm tab, mở tab và tin gửi.
│   │   ├── tab-nap.js            Cầu nối iframe (`bridgeNap`) và executor trong tab FBM (`executorNap`) của Extension thật chạy trong hộp với Chrome giả.
│   │   ├── chuoi-dang-nhap.js    Chuỗi đăng nhập thật ba phía cho test K8: GAS hộp cát ↔ worker thật ↔ executor thật trong tab FBM giả ghi lại mọi request nhận được.
│   │   ├── trang-login.js        Câu trả lời mặc định của FBM giả cho từng bước trang Login và cách nộp lần lượt các bước đó (`quaTrangLogin`).
│   │   ├── tu-dang-nhap.js       Khung các ca tự đăng nhập: dựng hộp cổng và hộp Giữ phiên (liên kết, credential giả), nộp response nền, hỏi cổng, vá dấu lần thử.
│   │   ├── worker-nap.js         Service worker thật của Extension chạy trong vm với Chrome giả (`workerNap`, `phongBi`, `chayLuot`), dùng chung cho kiểm vòng chở lát và kiểm quyền trang.
│   │   ├── hop-dong-bo.js        Hộp cát GAS của đồng bộ FBM: nạp đủ tệp fbm_sync thật, kho thuộc tính chung, khóa script; mọi tệp ca FBM dựng hộp từ đây.
│   │   ├── status-gas.js         Status Sidebar dựng bằng bộ dựng thật `FbmSync.statusViewBuild`: fixture của ca test Sidebar lấy từ đây để luôn đúng hợp đồng GAS trả.
│   │   ├── buoc-day.js           Lối gọi chặng đẩy cho ca kiểm đúng như khung lát gọi (bản sao ô lượt, patch, chốt lượt).
│   │   └── hang-day.js           Hộp thử chiều đẩy: hộp GAS với Sheet giả trong RAM và hàng đợi đẩy dựng sẵn đầu chặng; ma trận production và ca cổng chặng đẩy cùng dựng từ đây.
│   ├── view\
│   │   └── nen-view.js           Hoàn cảnh chung cho ca kiểm sheet quản trị: hộp có tệp server/view, sheet !Lead, hai khách và ba giao dịch mẫu.
│   └── quet\                     Công cụ quét mã nguồn.
│       ├── bang-md.js            Đọc bảng markdown trong tài liệu thành hàng ô kèm số dòng, để test đối chiếu tài liệu với code.
│       ├── khai-bao.js           Tên khai báo ở cột 0 của mã GAS (tên toàn cục), bỏ bảng khai mở.
│       ├── ui-nguon.js           Đọc và quét mã nguồn `client/` theo khối `<script>`/`<style>`, bỏ chú thích, giữ số dòng, cho test chặn UI.
│       ├── ui-luat.js            Bộ quét chữ cho luật chặn lớp 1 của phiên refactor UI: CSS, style rải, px, margin, className, layout riêng, DOM chạm tay, tên bỏ.
│       ├── ui-cay.js             Luật cấu trúc trên cây Block: RowGroup con là Row, ô nhập có bind và id, id không trùng.
│       ├── liet-tep.js           Liệt kê tệp trong dự án GAS hoặc thư mục bất kỳ của repo, đi cả thư mục con, bỏ node_modules và thư mục chấm.
│       ├── pham-vi-fbm.js        Phạm vi mã nguồn đồng bộ FBM dùng chung cho luật cứng và phép dò hàm không ai gọi.
│       ├── lop-css.js            Mọi tên lớp có luật trong một đoạn CSS.
│       └── ngoai-le.js           So vi phạm với danh sách ngoại lệ chỉ được co lại.
├── tools\
│   └── wrapChecks.js             Xuống dòng lệnh check( dài thành ba phần (sổ và nhãn, giá trị nhận, giá trị mong đợi); chỉ đụng lệnh một dòng bốn đối số. Ngưỡng độ dài ở đầu tệp.
├── contracts\
│   ├── fbmSyncPipeline.js         Charter use case đồng bộ FBM độc lập với code: trigger và kết quả quan sát được theo tài liệu 09.
│   └── gasExtensionContract.js    Hợp đồng dữ liệu GAS–Extension và cách tính mã phiên bản hợp đồng.
    └── cases\
    ├── unsavedChanges.js         Kiểm dirty guard Sidebar, modal, khóa async, scope form lõi/FBM và password.
    ├── noticeOnce.js             Kiểm tin báo một lần: một hộp có nút Đóng, không lặp ở dải chữ, đóng hộp thì mất.

    ├── textNormalize.js          Hai bản sinh đôi server và client cho cùng kết quả trên một bảng ca dùng chung.
    ├── schemaCheck.js            Bảng khai cột tự nhất quán, và chiều phụ thuộc một hướng với SYNC_SCHEMA.
    ├── namespace.js              Không tên nào khai ở hai tệp. Bẫy số một của Apps Script.
    ├── renderMorph.js            Vẽ lại bằng so khớp giữ ô đang gõ (chữ, con trỏ, vùng bôi đen), nút có con trỏ vẫn cập nhật, màn khác thì ô cũ rời trang, thiếu thư viện thì ném lỗi rõ.
    ├── domGia.js                 DOM giả đủ giống trình duyệt: phân tích và in HTML, value sống, bộ chọn ném lỗi khi không hiểu, idiomorph chạy được và giữ ô đang gõ.
    ├── devProbes.js              Bảng tài liệu Hàm dò DEV khớp DEV_RUNNER_ALLOWED (thiếu dòng hoặc dòng trỏ hàm không có là đỏ); danh sách bọc của FbmPerfProbe chỉ chứa tên còn trong code.
    ├── sourceEncoding.js         Mã GAS và Sidebar không chứa chữ mojibake (UTF-8 bị đọc nhầm bảng mã).
    ├── settingsScreen.js         Kênh Sidebar của cổng cài đặt: cây trang và luật cây, khai tĩnh, đọc dạng màn sửa kèm tóm tắt, lưu dòng, lỗi từng ô, khóa hỏng một phần, đặt về mặc định.
    ├── settingsScreenClient.js   Màn Cài đặt phía Sidebar: cây trang, đi giữa trang, gõ vào kho, dòng và ngầm định, lưu theo trang, lỗi theo ô, phần hỏng khóa, cổng chưa lưu
    ├── sharedScreenHelpers.js   Hai hàm dùng chung của màn (cuộn tới khối, chọn ba trạng thái) và phép quét chặn viết lại tại chỗ dùng
    ├── settings.js               Cổng cài đặt: bảng khai, đọc khi kho rỗng hay hỏng, settingsSave chuẩn hóa và phát tín hiệu, các kiểu trường, ngầm định lệch thì bỏ và có thông báo, LOG_TRACE.
    ├── logMask.js                Luật che bí mật. Sai một lần là bí mật ra sheet, không thu lại được.
    ├── logGate.js                Kỷ luật bộ đệm, "cả lượt một lệnh ghi", và hai trần cắt log.
    ├── bootGate.js               Cửa một lượt nạp: ba yêu cầu chồng lên chỉ chạy hai lượt, gộp kết quả, khung nhả khóa trước khi giao dịch nạp xong, nút Thêm giao dịch khóa suốt lúc đó.
    ├── clientError.js            Lỗi sinh ở trình duyệt: hết hạn chờ có dòng Log nêu tên hàm và số ms, màn lỗi chỉ nói "đã ghi" khi máy chủ xác nhận.
    ├── entryPoint.js             Cửa vào Sidebar tự gọi ghi Log theo chuyển trạng thái lỗi.
    ├── noticeGate.js             Cổng thông báo: ghi đè cùng khóa, tự hết, bấm ✕, kho hỏng, trần, che bí mật; quét mã không còn đường báo cũ.
    ├── dateText.js               Hai dạng chuỗi thời gian, và ba luật im lặng khi sai: ô rỗng, ô gõ lạ, precision gõ sai.
    ├── sheetGrid.js              Lưới là hữu hạn, setValues không tự nới, và ca rỗng là ca thường xuyên chứ không phải ngoại lệ.
    ├── book.js                   Bản sao mang kho của script gốc: lời gọi từ ngoài không được mở Sheet gốc.
    ├── cellBudget.js             Cái bẫy gõ "500.000" thành 500, và bảng thủ phạm phải sắp giảm dần.
    ├── setupSheets.js            Chạy lại lần thứ hai có phá gì không: giá trị người dùng đã vặn phải còn nguyên, và tên mới nối dưới dòng cuối của chính cột tham số.
    ├── columnFormat.js           Khuôn chống mất chữ số đầu của mã số thuế: bảng khuôn khớp kiểu cột, cửa ghi đặt lại khuôn trước khi ghi, dựng và kiểm sheet áp khuôn đúng ô.
    ├── creatorField.js           Cột Người tạo trên FBM ở cửa ghi: người dùng tạo mới lấy USER_NAME của Cài đặt, không gõ đè được; nguồn pull ghi thẳng người tạo FBM.
    ├── entityRead.js             Tra cột theo mã chứ không theo thứ tự, hàng trắng bị đếm, và không giá trị nào còn là Date.
    ├── categoryRead.js           Cái bẫy @CAT_CHO_PHEP_FBM, và mọi trường SELECT đều tìm được danh mục của mình.
    ├── idGate.js                 Bộ đếm cấp mã ở Document Properties: chưa có khóa thì cấp từ 1, khóa đã có thì cấp tiếp, giá trị hỏng thì dừng chứ không về 0.
    ├── dirtyState.js             Khối trạng thái bẩn KHÔNG BAO GIỜ được ném, kể cả khi tệp thuộc tính hỏng hoặc đọc dở dang.
    ├── sheetReadCopy.js          Bản đọc Sheet chung: chỉ nhớ trong một lần gọi, bỏ khi cầm khóa, cửa ghi và cửa xóa bỏ để lần đọc sau thấy số dòng mới.
    ├── documentStore.js          Cửa kho dùng chung: một lần ghi khách mới đọc kho thật tối đa 3 lần, tín hiệu reload vào kho trước khi nhả khóa, không tệp nào gọi thẳng kho hay khóa.
    ├── reloadDecision.js         Bảng luật thuần dùng chung cho signal, reload RAM, localDraft và render toàn bộ view.
    ├── recordGate.js              Sổ bận và Cửa bản ghi: đọc ngoài khóa, nhả sai chủ, sổ hỏng, phiên ngắn không ghi kho, mã bận, lần ghi lỗi không đổi sổ.
    ├── reloadGates.js             Cổng ghi/xóa phát signal sau đọc lại thành công và chứng minh render không phụ thuộc Sidebar.
    ├── userPrefs.js              Ba núm chọn phía máy chủ: giá trị lạ đều rơi về ngầm định, và ghi một núm KHÔNG được để lại dấu vết nào ở DocumentProperties.
    ├── schemaAccess.js           Cửa đọc bảng khai: tên gõ sai nổ ngay kèm gợi ý, còn tên máy như toJSON thì phải đi qua.
    ├── defaults.js               Ngầm định hai phía: luật kiểm của kênh (hai loại, mốc ngày, trường bắt buộc, chuyển dạng cũ, lệch Category) và form thêm mới qua bộ áp chung (recent bỏ giao dịch đã xóa, không đè ô đã có).
    ├── loadService.js            Hình dạng gói loadCore, đường chặn vì ngân sách ô, và con trỏ gói giao dịch đi ngược từ hàng cuối.
    ├── selectionService.js       Tra ô đang chọn đúng theo Customer, Activity hoặc cột mã hiện tại của sheet quản trị; vùng tiêu đề, hàng trống và sheet ngoài kho đều trả rỗng.
    ├── ramStore.js               NGHIỆM THU CHẶNG 1.2: hai hộp cát, dữ liệu đi qua cầu google.script.run thật, và ba luật tra cứu khác nhau của Store.
    ├── screenState.js            Ngăn xếp form: screen là trường thật chứ không suy ra từ đỉnh ngăn xếp, nên push và pop phải giữ hai bên khớp. Kiểm luôn bẫy window.screen.
    ├── prefs.js                  Ngầm định phía client khớp từng núm với máy chủ — lệch thì lần mở đầu tiên hiện một nấc rồi tự nhảy sang nấc khác.
    ├── callTiming.js             Phép trừ "client đo được trừ máy chủ báo". Sai chỗ này thì tiền đi đường hiện ra sai, và cỡ gói bị chọn theo một con số bịa.
    ├── bootstrap.js              Hai hàm thuần của trình tự khởi động: cảnh báo dữ liệu nổ hộp thoại còn phép kiểm bị bỏ qua chỉ xuống console, và bậc thang cỡ gói đọc từ SETTINGS.
    ├── uiBuilder.js              Cây Block và lối viết tắt của UI_SCHEMA. Phần đáng kiểm không phải "dựng đúng thì ra đúng" mà "dựng sai thì có chặn không".
    ├── uiCatalog.js              Bảng đăng ký tự nhất quán: builder từ chối khóa ngoài bảng, lớp vẽ ra khớp bảng, mọi lớp bố cục có luật CSS.
    ├── uiComponents.js           Component ghép của bảng đăng ký: cây đúng luật cây, mọi lớp theo giá trị có luật CSS, giá trị lạ nổ lúc dựng, ô gắn kho mang data-field và tô lỗi theo kho.
    ├── blockKeys.js              Nửa còn lại của phép kiểm khóa Block: vai nhận khóa nào thì phần lá phải vẽ ra khóa đó. Đây là ca `{icon, label}` chỉ ra glyph, và ca `Card({label})` khai đúng cú pháp mà chữ không bao giờ hiện.
    ├── uiSchema.js               Bảng khai bố cục giữ hợp đồng với ba tệp khác: mọi đường dẫn trường tra được trong DATA_SCHEMA, mọi tên hàm có trong ACTIONS, và bốn màn dựng qua screenBuild không nổ.
    ├── cssClass.js               Tên lớp CSS cũng ở chung một vùng tên như biến JS: trùng tên thì tệp nạp sau lặng lẽ thắng. Đây là ca `.shin-box` của tệp màn đè `.shin-box` dùng chung, ăn mất 26 pixel bề ngang.
    ├── sharedShell.js           Hai luật khung dùng chung của form: căn lề header (nút sát phải) và thanh đáy (giữa) là mặc định của thành phần, màn không khai căn lề; mọi ô chọn dùng một khung ô và một mũi tên ▾.
    ├── layoutSpacing.js          Kiểm hợp đồng owner spacing: token một nguồn, sibling dùng gap, primitive không cộng margin kép và ngoại lệ Sync/slot có wrapper riêng.
    ├── screenSchemaAudit.js      Audit mỗi màn có schema đúng folder, schema không chứa DOM/HTML và Sidebar include đúng thứ tự trước controller.
    ├── renderEngine.js           Cây Block thành HTML: ký tự đặc biệt trong tên công ty, spatialConfig khai rồi mà bố cục không đổi, data-field thiếu đường dẫn, luật chỉ-đọc bị mở khóa; kèm phép quét mã nguồn chốt đúng ba tệp được gán innerHTML.
    ├── slots.js                  Dòng lịch sử giữ đúng thứ tự thời gian kể cả khi có bản ghi đã xóa chen giữa, và KHÔNG dòng nào mang field — engine tra một bản ghi cho một thực thể.
    ├── viewScreen.js             Bốn cái hỏng-trong-im-lặng của màn xem: mã card lệch giữa hai tệp, đổi khách mà chỉ vẽ lại một vùng, đổi khách lúc đang gõ dở, và tệp màn tự chạm DOM.
    ├── formScreen.js             Bốn cái hỏng-trong-im-lặng của ba màn form: tiêu đề suy sai vì bản ghi mới đã có mã xem trước, ô kế tục không có dấu, form giao dịch thiếu bản ghi khách, và đóng form lồng thì rơi thẳng về màn xem.
    ├── formKho.js                Kho trạng thái của khung form: chữ gõ qua bộ nghe chung vào kho, vẽ lại và lưu đọc kho, lỗi ô trong kho, chữ máy điền cũng vào kho, dòng tóm tắt khách không đổi theo dòng đang chọn (lỗi 4).
    ├── actions.js                Bảng hành động: một tên rơi khỏi bảng là nút bấm không làm gì, ba cửa mở form phải khóa khi khách đã xóa mềm, và việc chặng sau phải ném lỗi đọc được chứ không im.
    ├── extensionBridge.js        Nonce của cầu nối Extension phải đi trọn từ bắt tay tới CRM_CONTEXT; origin lạ không được chiếm kênh đang dùng.
    ├── link.js                   Điều phối ba tệp kiểm tầng liên kết của Sidebar.
    ├── link\                     selectionPoll.js (luật ACK, bốn điều kiện dừng, chống vòng chồng, thang nhịp 2/6 giây), changeSignal.js (lịch hỏi sau tín hiệu kênh, watchdog kênh im), viewSync.js (đồng bộ sheet quản trị từ Sidebar), followSelection.js (đi theo ô không đè khách chọn bằng hộp tìm), probeError.js, freeSheetColumn.js (sheet tự do nhiều danh sách: một bảng ca chạy qua luật cột mã của cả GAS và Sidebar), serverData.js (số nhịp tầng liên kết GAS gửi lúc dựng trang khớp khóa Sidebar đọc).
    ├── bindWatcher.js            XHR giả khóa bộ lọc danh sách đen khung /bind, chỉ bắt GET /bind và con trỏ không đọc lại.
    ├── triggers.js               Trigger sửa sheet quản trị làm mới ngay; sửa kho đánh dấu mọi sheet quản trị cần làm mới.
    ├── columnLabels.js           Nhãn hàng 2 về RAM; sửa hàng 1–2 đi đường sửa bản ghi, chỉ nạp nhãn đúng mã cột.
    ├── menu.js                   Trigger đơn chỉ dựng menu; trigger cài đặt mở Sidebar, không tạo trùng và không bật alert khi lỗi.
    ├── fbmSync.js                Điều phối các nhóm kiểm thử đồng bộ FBM; không chứa logic nghiệp vụ của từng nhóm.
    ├── fbmSync\AutoLoginChuKy.js  Kiểm cổng tự đăng nhập: chu kỳ chờ chỉ dành cho chạy nền, lượt bấm tay, tắt tự thử lại, cursor quay về.
    ├── fbmSync\AutoLoginGiuPhien.jsKiểm Giữ phiên khi phiên chết: probe, đăng nhập qua các bước trang Login, xác minh tài khoản, chạy tiếp chuỗi nền.
    ├── fbmSync\AutoLoginProbe.js  Kiểm probe User đầu lượt, marker phiên lệch và sai tài khoản sau đăng nhập.
    ├── fbmSync\AutoLoginFailClosed.jsKiểm cổng phiên đóng lỗi an toàn: tự đăng nhập tắt, request ghi không gửi lại, không có tab FBM, chính sách tự đăng nhập.
    ├── fbmSync\AutoLoginThatBai.jsKiểm Giữ phiên khi đăng nhập thất bại: không lặp ngay, throttle theo chu kỳ, FBM 401 chỉ probe lại.
    ├── fbmSync\AutoLoginThu.js    Kiểm đăng nhập thử và Hủy phiên cũ: credential đã lưu, danh tính bản nháp, nút hủy phiên cũ và Log.
    ├── fbmSync\AutoLoginKhoaCho.jsKiểm khóa chờ sau tự đăng nhập hỏng: FBM chặn vì còn phiên cũ, gỡ khóa, nối lại lượt nền, trang FBM lệch.
    ├── fbmSync\AutoLoginSauXoa.js Kiểm Giữ phiên sau lượt bị xóa phiên: lọc quyền theo grid User, trang FBM lệch hoặc thiếu danh tính.
    ├── fbmSync\LoginReply.js    Kiểm bảng đọc câu trả lời Login của FBM (`d`): lượt bị từ chối đóng lỗi, sai mật khẩu hoặc câu trả lời chưa gặp thì ngừng tự đăng nhập, dòng Log ghi trước khi lượt đóng.
    ├── fbmSync\ForceLoginResume.js    Kiểm Hủy phiên cũ rồi chạy tiếp: GAS mở lại lượt đồng bộ tay không đẩy bị chặn, lượt đẩy/nền/Đăng nhập thử chỉ đăng nhập
    ├── fbmSync\Sidebar.js       Kiểm khung Sidebar Đồng bộ FBM: vòng đời mở và đóng màn, header, menu và vùng báo đầu màn.
    ├── fbmSync\SidebarRun.js    Kiểm màn Chạy vẽ đúng status GAS dựng: nút theo actions, khóa ô chọn theo busy, pipeline, tiến độ, băng phạm vi.
    ├── fbmSync\SidebarRunActions.js  Kiểm nút màn Chạy (Bắt đầu, Dừng, Đặt lại, Hủy phiên cũ, Chấp thuận): gửi lệnh, vẽ status GAS trả, báo lỗi.
    ├── fbmSync\SidebarBackground.js  Kiểm lượt nền đang chạy khi bấm lệnh (popup hỏi, nút X) và chỗ chờ lượt tay.
    ├── fbmSync\SidebarAccount.js  Kiểm màn Tài khoản: kiểm liên kết, lấy nhận diện, cổng cầu nối Extension, gửi cấu hình kết nối, nút Hủy phiên cũ theo `forceLoginOffered`.
    ├── fbmSync\BackgroundMachineCommand.js  Kiểm lệnh giao và gỡ máy chạy nền: kết quả lệnh, kho máy nền, dòng Log.
    ├── fbmSync\GridSourceFields.js  Kiểm cắt lưới theo danh sách cột gốc: thiếu danh sách thì `FBM_GRID_SOURCE_FIELDS_MISSING`, không request nào rời GAS.
    ├── fbmSync\SidebarConflict.js  Kiểm màn xung đột: gom lựa chọn thành một quyết định gửi GAS và các nhánh GAS trả về.
    ├── fbmSync\SidebarReport.js  Kiểm đường báo lỗi phía trình duyệt: dòng báo, nút Bỏ, cửa báo lỗi duy nhất.
    ├── fbmSyncZoneNotices.js    Thông báo vùng FBM: một đường báo lỗi, gỡ khi lượt bị bỏ qua và khi rời màn, lệnh đang gửi không gửi lần hai.
    ├── fbmSync\SidebarGasStatus.js  Kiểm Sidebar chỉ vẽ status GAS dựng: nút theo actions, icon header theo tone, thanh theo progress, câu kiểm liên kết và đăng nhập thử của GAS; lỗi cầu nối không vẽ status giả.
    ├── fbmSync\SidebarConnectionSave.js  Kiểm lưu kết nối tài khoản FBM: chặn nhập thiếu, hỏi khi lệch username, thứ tự xóa credential, mọi lỗi hệ thống hiện Sidebar và ghi Log.
    ├── fbmSync\UserJourneys.js  Kiểm hành trình người dùng trên màn Chạy, menu, công tắc tổng và màn Tài khoản.
    ├── fbmSync\JourneySettings.js  Kiểm hành trình người dùng trên màn Cài đặt phiên: xem/sửa, ô sai, lịch dày, khóa hỏng, chính sách tự đăng nhập.
    ├── fbmSync\JourneyResults.js  Kiểm hành trình người dùng trên màn Kết quả: vá tại chỗ, tab Xung đột, phân trang, thử lại.
    ├── fbmSync\Components.js    Kiểm hợp đồng Sync dùng component/lớp chung của ShinCRM, không tái tạo control generic.
    ├── fbmSync\ComponentSpacing.js  Kiểm nhịp khoảng cách của component lõi: mỗi khoảng một chủ sở hữu bằng gap, không cộng margin lần hai.
    ├── fbmSync\FunctionTrace.js  Kiểm log bắt đầu/kết thúc hàm, tóm tắt payload và che dữ liệu bí mật.
    ├── fbmSync\SliceFailure.js   Kiểm lát bị exception, Sidebar báo lỗi và cửa ghi Sheet bị chặn: lượt chuyển lỗi ngay, đóng đúng bước đang mở, lỗi theo bản ghi vẫn xả ra Log.
    ├── fbmSync\LateReply.js      Kiểm response lệnh ghi FBM về muộn: bỏ, không áp kết quả đẩy, không ghi Sheet, không phát lại lệnh ghi.
    ├── fbmSync\
    │   ├── Protocol.js            Kiểm envelope, lỗi transport, fingerprint và đối soát ba chiều.
    │   ├── Contract.js            Mã phiên bản hợp đồng GAS–Extension hai bên công bố khớp mã tính từ hợp đồng.
    │   ├── Builders.js            Kiểm builder/parser request Customer và Activity.
    │   ├── RunMode.js             Kiểm quyền ghi theo mode của lượt, đếm lượt kéo ở mode đọc và kiểm, câu thông báo kết thúc lượt.
    │   ├── ReadFinish.js          Kiểm chặng chính của lượt Lấy khi hết danh sách khách: gắn khách vắng một lần, không mở chiều đẩy.
    │   ├── PushIssue.js           Kiểm chiều đẩy phát request qua bước phát của lát: phong bì có mã request và hạn chờ, phiên chưa xác minh thì đổi thành hỏi thử.
    │   ├── K8.js                  Test chốt K8: mật khẩu và mọi bản băm chỉ có trong request gửi FBM, qua lượt Đăng nhập thử, tự đăng nhập khi hết phiên và sai mật khẩu.
    │   ├── PullActivity.js        Kiểm kéo Activity qua cửa ghi: ngầm định giao dịch mới (FBM thắng, recent kể cả giao dịch cùng trang), dấu #SC, xung đột định danh, người tạo, nối lại khách cha, thứ tự mã FBM.
    │   ├── PullRequests.js        Kiểm dựng request FBM của chặng kéo và sửa: lệnh sửa Customer, grid theo phạm vi, grid giao dịch, bộ lọc ngày.
    │   ├── PullScan.js            Kiểm mở việc quét và trang kéo: cursor và state gọn, mô tả trang FBM, tiến trình, xét khách vắng, mốc số khách.
    │   ├── IdentityProbe.js       Kiểm liên kết Customer và probe danh tính: chỉ đọc grid cần thiết, thiếu dòng User báo lỗi rõ.
    │   ├── PullIdentityMatch.js   Kiểm nối khách FBM vào dòng Sheet theo mã khách, MST, và khách bị chặn danh tính.
    │   ├── PullNewCustomer.js     Kiểm khách mới kéo từ FBM: định danh, baseline, quyền đẩy, giá trị Xác thực, không Log từng bản ghi.
    │   ├── PullCompare.js         Kiểm so ba bản khi kéo khách: hash không đổi, chỉ FBM đổi, chỉ ShinCRM đổi, xung đột.
    │   ├── IdentityBinding.js     Kiểm liên kết Spreadsheet với tài khoản FBM: REBIND, không tự nâng cấp liên kết cũ.
    │   ├── PullFingerprint.js     Kiểm chuẩn hóa ngày và dấu vân khi kéo.
    │   ├── SeenStore.js           Kiểm sổ đã thấy theo mã nội bộ và phạm vi cố định đầu kỳ.
    │   ├── PullEdges.js           Kiểm cạnh biên cửa ghi kéo về: bản ghi bị giữ, giao dịch mới, marker mồ côi, FBM không đổi sau đẩy.
    │   ├── PushRetry.js           Kiểm ứng viên đẩy sau lỗi: cùng hash không lặp lại, hash đổi thì thử lại.
    │   ├── PullGateRule.js        Kiểm cửa ghi Sheet không có luật nào từ chối nội dung trường kéo từ FBM về.
    │   ├── LookupFlow.js          Kiểm chặng tra danh mục: lỗi đường truyền dừng đóng lỗi, lô không dòng vẫn đi tiếp.
    │   ├── RequestSettings.js     Kiểm hàm dựng request nhận cfg và phạm vi qua tham số: thiếu hoặc nhầm thì ném; quét thân hàm dựng không tự đọc cài đặt hay phạm vi.
    │   ├── BatchDecide.js         Hàm quyết của lô đọc chi tiết chạy trên dữ liệu dựng tay với mọi cổng kho đều ném; người điều phối thiếu đầu vào lớp thì ném `FBM_BATCH_SOURCE_MISSING`.
    │   ├── PullApplyInput.js      Cửa ghi kéo về nhận sổ chờ đẩy qua `ctx.pending` (thiếu thì ném), bản ghi thiếu dấu vân bị chặn trước khi ghi, phân tích response không sửa đầu vào.
    │   ├── PushConfig.js          Kiểm chặn cấu hình chiều đẩy: thiếu tên tài khoản, tiền tố, độ dài mã khách; mã khách tự sinh sai khuôn; người phụ trách giao dịch khác tài khoản.
    │   ├── LegacyTrigger.js       Kiểm lịch nền mặc định và code đồng bộ không cài trigger hẹn giờ nào.
    │   ├── ExecutorScan.js        Kiểm executor trong tab FBM: cắt gói dưới trần, chỉ giữ dòng GAS xin, báo mất việc khi tab tải lại.
    │   ├── Reconcile.js           Kiểm identity, MST, hash, conflict và trạng thái đồng bộ.
    │   ├── Preflight.js            Kiểm cổng điều kiện trước khi cấp request push và identity probe.
    │   ├── PreflightPhamVi.js      Kiểm liên kết tài khoản FBM trước lượt (REBIND_REQUIRED, kiểm và dò liên kết) và phạm vi giới hạn theo danh sách khách.
    │   ├── PreflightUngVien.js     Kiểm ứng viên đẩy (mã khách mới, Activity lệch owner) và lỗi chung chặn phiên ghi (cài đặt hỏng, sổ lỗi đẩy hỏng, cổng Category không dựng được).
    │   ├── PreflightDocSheet.js    Kiểm Log xung đột chỉ ghi khi số đổi, đọc Sheet lỗi, số lần đọc Sheet và tính hash trong một lượt, chiều Lấy không dựng ứng viên đẩy.
    │   ├── PushEligible.js         Kiểm phép xét đẩy một dòng, quyền đồng bộ, người phụ trách, và preflight đếm đúng tập chặng đẩy dựng.
    │   ├── Fingerprint.js          Kiểm dấu vân giữ giá trị cố định, băm hai đường ra cùng kết quả, chuẩn hóa ngày, threeWay, cổng danh mục.
    │   ├── Identity.js            Kiểm liên kết tài khoản FBM với Sheet: xem trạng thái không đọc Sheet, hủy liên kết bị chặn khi request đang bay.
    │   ├── ConnectionSave.js      Kiểm lưu kết nối: mã từ chối, một lần setProperties, giữ/lưu/xóa credential theo form, mã khóa cũ trả về.
    │   ├── WebAppRelay.js         Kiểm cổng Web App relay của GAS: khóa, Sheet, mã giao thức, danh sách lệnh relay, ghi địa chỉ Web App, Log qua runEntryPoint.
    │   ├── Orchestration.js       Kiểm state, cursor, resume, luồng nhiều lát, chặn cấu hình đẩy, trigger hẹn giờ cũ còn sót.
    │   ├── StatusView.js          Kiểm bộ dựng status cho Sidebar: tone, nút, tiến độ, cảnh báo, câu kiểm liên kết, phạm vi, username theo bảng ca; dựng thuần; cửa lệnh gắn status đủ trường.
    │   ├── PropertyBuffer.js      Kiểm bộ đệm DocumentProperties: thấy lượt khác ghi trong lúc chờ khóa, lỗi giữa chừng vẫn lưu phần đã ghi.
    │   ├── WorkflowCharter.js      Hiến chương 14 use case và ma trận 44 pipeline phải trỏ tới tệp test thật, cùng phân quyền ghi theo mode.
    │   ├── WorkflowIdentity.js     Tự điền danh tính, kiểm liên kết, Đăng nhập thử và xóa liên kết, đi qua GAS, executor thật rồi GAS.
    │   ├── WorkflowSchedule.js     Cài đặt lịch nền: công tắc, chu kỳ, chiều, số khách mỗi phiên, kiểm ô, cách tính đến hạn.
    │   ├── WorkflowBackground.js   Máy nền chọn tiến trình đến hạn, lượt nền không mở lần hai, Giữ phiên có đẩy.
    │   ├── WorkflowWorker.js       Service worker thật trả lời nhịp nền: không tìm tab, nộp lỗi tab, mở tab theo lệnh GAS.
    │   ├── WorkflowCategoryPush.js Chiều đẩy đọc lại danh mục FBM giữa các lô; tên đổi, mất danh mục hoặc chạm trần lỗi đẩy thì dừng paused.
    │   ├── WorkflowCompactLookup.js  Danh mục FBM lớn không chép vào state, mã bị chặn vào Log, state cũ còn bản sao map vẫn ghi được.
    │   ├── WorkflowCompactPush.js  State chặng đẩy giữ gọn (preview, payload ứng viên), dựng lại ứng viên từ Sheet, probe state.
    │   ├── WorkflowPushState.js    Ghi ô lượt hoặc Sheet hỏng ở chặng đẩy thì không phát lệnh ghi FBM.
    │   ├── WorkflowBudget.js       Khoảng nghỉ giữa request, hạn envelope, trần lát GAS, DocumentProperties đầy.
    │   ├── WorkflowPipeline.js     Lượt đầy đủ Customer + Activity, nạp danh mục một lô, chi phí kho cố định theo lát và theo lô.
    │   ├── WorkflowPipelineFault.js  Lô giao dịch lỗi giữa lượt: khách lỗi, nghi phiên, id lạ hoặc thiếu phần tử, yêu cầu khách chung hỏng.
    │   ├── WorkflowPipelinePaging.js  Phân trang theo khóa, cột lệch, chạy lại cùng lô và đường truyền đứt được gửi lại.
    │   ├── WorkflowReadContract.js Lượt Lấy phiên rỗng, Extension lệch mã hợp đồng, trang danh sách khách chỉ đánh dấu.
    │   ├── WorkflowStopStale.js    Dừng hoặc tắt khi request đang bay, response cũ, HTML lỗi, lỗi cầu nối tay, DTO không lộ bí mật, lượt kẹt.
    │   ├── WorkflowStepLog.js      State do bản cũ ghi giữa lượt và thứ tự sổ bước trong Log.
    │   ├── ScanJob.js              Kiểm việc quét: cắt gói dưới trần, chuyển trang, gói trùng/lạ, mất response, mất tab, ghi lỗi, lượt thiếu dòng; harness chạy lượt tay và lần hỏi nền qua FBM giả.
    │   ├── ActivityScan.js         Kiểm lấy toàn bộ giao dịch: giữ id, gắn cờ chỉ khi đủ, chia khoảng không chồng ngày biên, đọc lại theo id, executor dừng đọc khi quá trần.
    │   ├── CustomerCount.js        Kiểm bước đếm khách: FBM không đổi thì dừng sau một lần đếm, tổng tăng thì Quét nhanh đúng một lần, chưa có mốc thì Quét nhanh.
    │   ├── BackgroundChain.js      Kiểm chuỗi nền nhiều lần hỏi bằng đồng hồ giả: hết bỏ đói, mỗi tiến trình một lần mỗi chuỗi, lượt tay chen ngang không dời mốc.
    │   ├── Rotation.js             Kiểm Vòng xoay: đọc đủ N khách Sheet theo số CUS, theo lô, quay vòng, bỏ khách không đủ điều kiện, cursor chỉ qua lô đã ghi xong.
    │   ├── Gate.js                 Kiểm cửa ghi chiều lấy về: danh sách đọc của lượt, tra mã khách không lọc quyền, khách vắng và giao dịch đổi khách cha, xét lại hai trạng thái đóng băng.
    │   ├── ScanPack.js             Kiểm gói quét: so giao dịch cuối, dừng sau chuỗi khách im lặng, gắn cờ "không thấy" chỉ trong khách đã đọc, mỗi gói đúng thao tác.
    │   ├── RelayResend.js          Kiểm Sidebar gửi lại cấu hình relay đang giữ khi Extension được tải lại, không gọi GAS.
    │   ├── RelayResubmit.js        Kiểm nộp lặp qua relay: GAS phát lại request đang chờ, không chạy lại nghiệp vụ; dựng lại lệch bước thì báo lỗi; lượt đã đóng thì trả status
    │   ├── CommandResults.js       Chạy mọi lệnh của bảng lệnh qua controlDispatch như Sidebar và relay gọi thật; bảng ca phải phủ đủ lệnh, loại lượt và mục cài đặt, trường bị cửa ra bỏ là đỏ.
    │   ├── Run.js                  Kiểm `state/Run.js` và `state/RunStop.js`: nhãn lượt, Dừng khi khóa bận vẫn ghi cờ, lát kế và lát đang chạy không phát request, dừng nền rồi chạy tay, cờ hỏng, cửa `runClose`/`runFail`.
    │   ├── Slice.js                Kiểm `state/Slice.js`: hai công cụ sửa hai trường trong một lát đều còn, ghi kho một lần, bản khác bị chặn `SLICE_FOREIGN_STATE`, lỗi giữa lát, ghi kho hỏng, lát lồng.
    │   ├── SessionGate.js          Kiểm cổng phiên và chặng phiên: hết ngân sách giữ cursor nghiệp vụ, phiên sống nối lại request mang danh tính vừa xác minh, lệnh ghi nghi phiên dừng, phiên chết khi chờ ghi thì tạm dừng, nối lượt dở.
    │   ├── RunPickup.js            Kiểm mở lượt tay bằng runId: chỉ Extension của đúng máy nhận lượt, nhận một lần, response muộn và lỗi chặn quyền site không chạm lượt sai.
    │   ├── Heartbeat.js            Kiểm lần hỏi GAS của Extension theo bảng quyết nhịp nền: công tắc tắt, máy không được giao tắt chuông, chỉ kiểm, lượt bận, lượt bỏ dở kèm hộp đen, tự nhận máy nền, sổ tiến trình khi lượt nền đóng.
    │   ├── RunGuards.js            Kiểm rào ô lượt dùng chung: câu hộp đen Extension, nhãn lượt trong Log theo tiến trình nền, RUN_LEFT_OPEN, dừng lượt nền và response đến muộn, pha "đang chạy".
    │   ├── RelayLoop.js            Kiểm vòng chở lát của Extension, cửa gọi GAS (thử lại, ô lỗi hộp đen), phép kiểm miền FBM.
    │   ├── IframeBridge.js         Kiểm cầu nối iframe: bắt tay Sidebar, chuyển lệnh sang worker, chuyển trạng thái lượt về Sidebar, chặn khung lạ, báo read plan hỏng.
    │   ├── WorkerFailure.js        Kiểm đường lỗi của service worker: chuông hỏi GAS, phục hồi cầu nối tab Sheets, lịch thử lại học từ GAS, hỏi GAS lúc mở trình duyệt.
    │   ├── ExecutorReplyPick.js    Kiểm `replyPick` của executor trên mẫu lưới khách thật.
    │   ├── SiteAccess.js           Kiểm Extension chỉ hỏi Chrome quyền trang khi nạp script vào tab FBM hoặc gọi GAS đã hỏng, và báo mã riêng nêu tên trang bị chặn.
    │   ├── TransportCore.js        Kiểm `transport/TransportCore.js`: bảng lỗi đường truyền `transportRecoverPlan` cho mỗi mã lỗi một kế hoạch (chia cửa sổ, chạy lại việc quét, tải lại trang, mở tab, dừng), không đọc hay ghi kho.
    │   ├── SidebarDrive.js         Kiểm Sidebar mở lượt bằng runId và chờ đúng lượt đó qua tin CRM_FBM_STATUS, kết thúc bằng cờ done, Extension im lặng thì hỏi GAS.
    │   ├── SidebarMachine.js       Kiểm khối máy chạy nền ở Cài đặt phiên, lệnh giao/gỡ máy, đánh thức Extension lý do config, lời báo máy nền và nhịp hỏi GAS khi máy không chở lượt.
    │   ├── EntryPointGate.js       Kiểm cửa ra của mọi hàm fbm* về Sidebar không mang cookie/token phiên, và lệnh start giữ nguyên identity nháp của Kiểm liên kết.
    │   ├── StaticRules.js          Quét mã FBM theo quy tắc kiến trúc cứng (state, lỗi im lặng, typeof hàm, phase, DocumentProperties, popup, kind, số cứng, logEvent, baseline) với danh sách ngoại lệ chỉ được co lại.
    │   ├── UnusedFunctions.js      Hàm khai trong mã đồng bộ FBM mà không mã chạy thật nào nhắc tới là mã chết; không có danh sách ngoại lệ.
    │   ├── PushRequest.js         Kiểm phát request ghi: sổ bận, hoãn ứng viên đã bị sửa, xung đột giữa lượt không dừng chiều đẩy, báo khi không có gì để đẩy.
    │   ├── PushApply.js           Kiểm áp kết quả hai pha: baseline cũ, hash Activity tạo mới, ghi Sheet hỏng sau khi FBM đã lưu.
    │   ├── PushFailure.js         Kiểm sổ lỗi từng bản ghi: mở lại bản ghi lỗi, một lỗi không dừng bản ghi kế, dừng phiên nhả sổ bận, HTTP lỗi và hết phiên.
    │   ├── PushGuard.js           Kiểm cửa chặn trước request đẩy: trường bắt buộc, giới hạn độ dài, sai owner, không thấy bản ghi FBM.
    │   ├── PushHold.js            Kiểm bản ghi bị giữ lại: chỉ tăng đếm, Log gom một dòng mỗi lát, lô giữ chỉ tốn một lần ghi Sheet.
    │   ├── PushActivityForm.js    Kiểm form sửa Activity gửi FBM: id, ngày .NET theo ngày Việt Nam, fileticket, ô nullable.
    │   ├── PushMarker.js          Kiểm tạo và sửa Activity qua dấu #SC: đọc xác nhận khớp hash, lệnh dọn dấu và đẩy không ăn.
    │   ├── PushCreateRecover.js   Kiểm cứu lệnh tạo mất phản hồi: Customer đọc lại lưới theo MST, Activity giữ trạng thái đang đẩy.
    │   ├── RunStartProbe.js       Kiểm mở lượt: request đầu là probe phiên FBM, chế độ chạy tách quyền ghi, lượt hỏng hay lượt cũ chạy lại từ probe, trạng thái hiện đúng chiều.
    │   ├── PushCandidateList.js   Kiểm danh sách ứng viên đẩy: quyền đồng bộ, dòng vừa thành xung đột, lỗi đọc state, khách cha, phạm vi giới hạn, bản ghi đóng băng.
    │   ├── PushCompare.js         Kiểm so ba bản trước khi lưu FBM: hash form bằng hash lưới, bản FBM đổi sau mốc không bị ghi đè, xung đột không dừng phiên.
    │   ├── Audit.js               Kiểm log, báo cáo, fixture an toàn và các ranh giới không ghi/xóa.
    │   ├── MatranKeoCursor.js      Ma trận kéo về: nhiều khách và giao dịch không tạo trùng, requestId không trùng, cursor nhiều trang, ghi cờ hàng loạt, phạm vi chỉ định, phiên rỗng.
    │   ├── MatranDayKhoiPhuc.js    Ma trận đẩy: khôi phục lệnh tạo không biết kết quả (tra theo dấu #SC hoặc MST).
    │   ├── MatranDayDanhSach.js    Ma trận chặng đẩy theo danh sách mã: quét lại, chia khóa, khóa hỏng, trần vòng.
    │   ├── MatranXungDotKeo.js     Ma trận xung đột phía kéo về: so lại mỗi kỳ, gỡ xung đột, bộ đếm, cờ không thấy bên FBM.
    │   ├── MatranXungDotChot.js    Ma trận chốt xung đột: mở giữa lượt nền, lệnh chốt thiếu hoặc lệch bị từ chối, bận, lấy FBM, lấy ShinCRM, tùy chỉnh.
    │   ├── MatranXungDotDoc.js     Ma trận đọc xung đột: nhiều xung đột không làm state phình.
    │   ├── MatranKhoThuocTinh.js   Ma trận kho thuộc tính: JSON hỏng hoặc dịch vụ lỗi ném lỗi có mã, thông báo không lộ bí mật.
    │   ├── MatranXungDotActivity.js  Ma trận xung đột giao dịch: MST chỉ chọn một bên, phương án tùy chỉnh ghi đúng nội dung và ngày.
    │   ├── PushGate.js            Cổng chặng đẩy: phép quyết bỏ chặng, ngưỡng chấp thuận và dấu tập; lượt nền khớp dấu không đọc Sheet; chạm ngưỡng thì chờ lời duyệt gắn đúng dấu tập.
    │   ├── writeGateAudit.js      Quét mọi mutator Sheet trong runtime và bảo đảm không bỏ sót cửa ghi chung.
    │   ├── testRules.js           Luật tĩnh cho chính bộ test: chỉ tests/lib dựng môi trường giả, không định nghĩa lại tên khung, tệp ca không lấy khung từ tệp ca khác; ngoại lệ chỉ co lại.
    │   ├── lib.js                 Điều phối phép kiểm cho chính khung test ở tests/lib.
    │   ├── fileSize.js            Cỡ tệp toàn repo (GAS, Extension, tests): vượt 20 KB hoặc 200 dòng phải có tên trong danh sách kèm trần, nhóm sẽ xử lý và lý do; trần chỉ co lại.
    │   ├── uiChanQuet.js          Luật chặn UI lớp 1 (CSS, style rải, className, px, margin, layout, DOM chạm tay, tên bỏ, luật cây) so với danh sách ngoại lệ đóng băng; chỉ co lại.
    │   ├── uiChanCung.js          Luật cứng UI lớp 1 (tên lạ, id trùng, khóa thông báo, builder từ chối style) và tự thử các bộ quét.
    │   ├── uiChanTran.js          Trần danh sách ngoại lệ UI lớp 1 và bảng đếm tiến độ (`--verbose`).
    │   ├── blockKeys             probes.js: bảng đầu dò (vai, khóa) của blockKeys.js, tách phần dữ liệu khỏi phần kiểm.
    │   ├── uiChan                ngoaiLe.js: danh sách ngoại lệ đóng băng của các luật UI lớp 1.
    │   ├── wrapChecks.js          Kiểm công cụ tests/tools/wrapChecks.js: chỉ cắt lệnh check dài bốn đối số, không cắt nhầm dấu phẩy trong chuỗi hay ngoặc.
    │   ├── lib\                   gas.js, sidebar.js, ext.js, quet.js: mỗi tệp kiểm một thư mục con cùng tên của tests/lib.
    │   ├── view.js                Điều phối ba tệp kiểm của server/view.
    │   └── view\                  viewSheetRenderer.js (vẽ theo giao dịch sống gần nhất, cột động, lọc, sắp), viewLedger.js (lượt vẽ hỏng không tự đánh thức, mỗi lỗi một dòng Log), viewTabTint.js (tab cam khi sheet cũ).
    ├── actionError.js            Cửa báo lỗi errorReport: dải chữ thay hộp thoại, ghi Log một lần theo kênh, chống lặp theo khóa, nút ✕ bỏ tại chỗ.
    ├── statusStrip.js              Dải chữ: thứ tự ưu tiên chọn dải từ ba kho.
    ├── dispatchKey.js              Bộ phát click với hành động tự giữ khóa: lỗi của chuỗi nối đuôi vẫn tới errorReport.
    ├── unsavedExempt.js            Cổng chưa lưu: xem và tắt thông báo chạy được khi form đang sửa dở, hành động khác vẫn bị giữ.
    ├── pendingDelete.js          Bộ chờ xóa: hai lô xóa liên tiếp giữ mặt nạ `dangGui` riêng từng lô.
    └── domUi.js                  DOM giả tối thiểu kiểm ba đường UI: phát click, menu nổi và thu gọn nội dung.
```

## Bảng tra: tên trong tài liệu thiết kế → tệp thật

Tài liệu thiết kế viết trước khi có thư mục con, nên chúng gọi tệp bằng tên phẳng: `server/Settings.gs`, `server/LogGate.gs`. Code thật đã chia thư mục. Bảng này để đi từ tài liệu sang code mà không phải dò.

Không sửa tên trong tài liệu thiết kế vì hai lẽ: chúng là bản đã chốt, và sửa 19 tệp để đổi một cột tên tệp là mở đường cho lỗi sao chép ở những chỗ không ai kiểm. Chỗ cần khớp chỉ là một bảng, và nó ở đây.

| Tài liệu viết | Tệp thật |
|---|---|
| `server/Settings.gs` | `server/config/Settings.js` |
| `server/DataSchema.gs` | `server/data/DataSchema.js` |
| `server/SheetLayout.gs` | `server/data/SheetLayout.js` |
| `server/SheetIo.gs` | `server/sheet/SheetIo.js` |
| `server/TextNormalize.gs` | `server/util/TextNormalize.js` |
| `server/LogGate.gs` | `server/log/LogGate.js`, `server/log/LogSheet.js`, `server/log/LogMask.js` |
| `server/LoadService.gs` | `server/service/LoadService.js` |
| `server/DirtyState.gs` | `server/state/DirtyState.js` |
| `client/util/textNormalize.js` | `client/util/textNormalize.html` |
| `client/ram/store.js` | `client/ram/store.html` |
| `client/ram/ingest.js` | `client/ram/ingest.html` |
| `client/schema/schemaAccess.js` | `client/schema/schemaAccess.html` |
| `client/ui/styles.html` | `client/style/tokens.html` + `client/style/frame.html` + `client/style/components.html` |
| `client/ui/tokens.html` | `client/style/tokens.html` |
| `client/ui/frame.html` | `client/style/frame.html` |

Bảy tệp máy chủ không có trong bảng này vì tài liệu thiết kế không đặt tên cho chúng: `SheetGrid.js`, `CellBudget.js`, `EntityRead.js`, `CategoryRead.js`, `DateText.js`, `EntryPoint.js`, `UserPrefs.js`. Tài liệu nói *phải làm gì* ở các phần tương ứng — với `UserPrefs.js` là tài liệu 07 Phần 6, chỗ ra luật "mọi núm chọn nhớ ở `UserProperties`" mà không đặt tên tệp — còn việc gom mỗi luật vào một tệp là quyết định của phiên code, nên chỗ tra chúng là cây thư mục ở trên, không phải bảng này.

Bốn dòng `client/...js` lệch vì một lý do khác hẳn các dòng trên, đã ghi ở tài liệu làm việc `Mục tiêu chặng 1.1 và 1.2.md`: **mọi** tệp client trên Apps Script buộc phải là `.html`, không phải `.js` như tài liệu 04 Phần 10 và 05 Phần 13 viết.

Ba dòng cuối lệch vì thư mục: tài liệu 04 gom cả CSS vào `client/ui/`, còn code chia `client/style/` cho hình thức dùng chung, `client/ui/` cho bộ máy giao diện, `client/screen/` cho từng màn. Chủ dự án chốt cách chia này 05/09/2026 và tài liệu 04 Phần 10 đã sửa theo. Một `styles.html` của tài liệu thành ba tệp theo việc: `tokens.html` giữ biến, `frame.html` giữ năm vùng khung, `components.html` giữ các lớp mà renderEngine sinh ra.

Biểu mẫu **không** có thư mục riêng: bộ máy dựng form là `client\ui\` (uiBuilder, renderEngine, actions, slots), bảng khai form là `client\schema\screens\` (mỗi màn một tệp, `uiSchema` chỉ là registry), và điều phối vòng đời form là `client\screen\formScreen.html`.
## Họ popup danh sách

Họ popup danh sách: hai component điều phối `Combo` (`client/ui/combo.html`) và `Menu` (`client/ui/menu.html`) trên bốn công cụ `PopupList`, `popupKeyIntent`, `popupSource*`, `popupFilter`; xem tài liệu 04 Phần 4.

Vai trò Extension chỉ là cầu nối (transport bridge) và mọi quyết định FBM ở GAS: xem `Phiên code/[Đã xử lý] 2026.10.22 Refactor đồng bộ FBM/2. Thiết kế đích.md`.

## 2_ShinCRM_Extension

    tests/cases/fbmSync/Settings.js  Kiểm cài đặt đồng bộ FBM qua cổng cài đặt chung: lệnh lưu, khóa hỏng.
    tests/cases/fbmSync/StateStore.js  Kiểm kho trạng thái phiên đồng bộ khi DocumentProperties đầy hoặc hỏng.
    tests/cases/fbmSync/Stores.js  Kiểm các kho bền đã gộp: sổ tiến trình nền, kho kết nối, kho làm việc của lượt, sổ chờ xác nhận, sổ lỗi đẩy, hàm chuyển khóa cũ.
    tests/cases/fbmSync/LoginStores.js  Kiểm hai kho đăng nhập: tách đúng, ghi dấu lần thử không khôi phục credential đã xóa.
    tests/cases/fbmSync/LoginTools.js   Kiểm công cụ thuần của lượt đăng nhập: request từng bước, salt, lựa chọn, khóa trang, khớp danh tính, bảng cổng tự đăng nhập
```
2_ShinCRM_Extension/content_scripts/model/live_model_reader.js Đọc mã khách từ lưới live của Sheets trong MAIN world; mã cột do Sidebar truyền, lỗi thì đóng an toàn.
2_ShinCRM_Extension/content_scripts/model/bind_watcher.js Nghe kênh đẩy /bind của Sheets trong MAIN world, xếp mỗi khung thành tín hiệu hoặc nhịp sống.
2_ShinCRM_Extension/content_scripts/fbm_sync/response_shape.js Đọc body response FBM có trần cỡ (giải nén gzip), giữ cột theo lệnh của GAS và cắt lưới thành gói; nạp trước executor.
2_ShinCRM_Extension/content_scripts/fbm_sync/executor.js Nhận request GAS, thay token, fetch trong tab FBM và giữ việc quét trong RAM của tab.
2_ShinCRM_Extension/background/credential_vault.js Kho khóa đăng nhập của service worker (nạp bằng `importScripts`): giữ bản mã credential, điền ô đăng nhập, dọn khóa thừa.
```

## 3_ShinCRM_UI — giao diện Sidebar mới

```
3_ShinCRM_UI\
├── package.json                  Khai báo Preact, lucide-preact, Floating UI và Vite + vite-plugin-singlefile.
├── vite.config.js                Cấu hình đóng gói toàn bộ giao diện thành một tệp HTML duy nhất (dist/index.html).
├── index.html                    Trang gốc chạy chế độ phát triển và trang thử tại máy.
└── src\
    ├── main.jsx                  Điểm khởi chạy ứng dụng giao diện Sidebar.
    ├── config\
    │   ├── uiConfig.js           Các ngưỡng giao diện dùng chung (ngưỡng nút Thu gọn trên đầu, số dòng thu gọn, trần Combo).
    │   └── uiLabels.js           Bảng ánh xạ nhãn tiếng Việt có dấu cho các mã thô của GAS.
    ├── styles\
    │   ├── tokens.css            Biến màu sắc, thang khoảng cách 2/4/6/8/12px, cỡ chữ, bo góc và kích thước khung 300px.
    │   ├── components.css        CSS theo vai trò cho mọi Component nền và 6 Mẫu trang chuẩn (margin 0, dùng gap).
    │   └── workbench.css         Bố cục riêng cho trang thử tại máy (khung 300px + bảng công tắc), không đưa vào GAS.
    ├── components\
    │   ├── Icons.jsx             Bộ biểu tượng chuẩn lucide-preact (tree-shake, đồng bộ nét mảnh).
    │   ├── FloatingPopup.jsx     Công cụ định vị nổi dùng @floating-ui/dom cho Tooltip, Menu, Select và Combo (1 popup/lúc, tự lật và ẩn khi cuộn khuất).
    │   ├── Buttons.jsx           Tách riêng ActionButton (bấm thẳng) và MenuButton (mở menu có mũi tên).
    │   ├── Badge.jsx             Chip trạng thái 5 tông chuẩn.
    │   ├── HintIcon.jsx          Nút hướng dẫn biểu tượng chữ i dùng chung cho Card và Field.
    │   ├── Card.jsx              Thẻ chuẩn hỗ trợ tiêu đề, hướng dẫn, hành động góc phải, hover-reveal và bấm cả dòng tiêu đề để thu gọn.
    │   ├── CollapsibleText.jsx   Khối văn bản tự thu gọn theo số dòng (Xem thêm ở cuối, Thu gọn ở cả đầu và cuối).
    │   ├── Field.jsx             Vỏ ô nhập chuẩn (bắt buộc *, lỗi, tự điền nền vàng, đã sửa, cha tắt vẫn nhập sẵn) và TextInput, TextArea, NumberInput, DateInput, ToggleSwitch.
    │   ├── PasswordField.jsx     Ô mật khẩu FBM độc lập giữ chữ cục bộ, không ghi vào kho chung.
    │   ├── Select.jsx            Ô chọn một giá trị tùy biến thay `<select>` gốc (chữ căn giữa dọc, popup 1/2 dòng, bàn phím đầy đủ).
    │   ├── Combo.jsx             Ô chọn gõ-để-lọc hỗ trợ tiếng Việt không dấu, bàn phím, giữ nguyên giá trị lúc mở và hỗ trợ 1/2 dòng.
    │   ├── ColumnCombo.jsx       Ô chọn mã cột dùng chung: chưa chọn hiện nhãn "Mã cột" / "Chọn cột", chọn xong tự đổi nhãn sang tên cột hàng 2.
    │   ├── Tabs.jsx              Thanh tab ngang 300px hỗ trợ nhãn đếm/cảnh báo.
    │   ├── Dialog.jsx            Hộp thoại nổi duy nhất; bấm nền, Esc hoặc ✕ luôn trả cancel.
    │   ├── NoticeBar.jsx         Dòng báo đáy cố định hiện thông báo ưu tiên cao nhất và nút mở danh sách.
    │   └── StatusStrip.jsx       Dải tiến trình mảnh, dải chữ trạng thái bận/hoàn tác xóa và lớp phủ inert.
    ├── templates\
    │   ├── AppShell.jsx          Mẫu 1: Khung vỏ 3 vùng cố định 300px.
    │   ├── DetailPage.jsx        Mẫu 2: Trang Xem chi tiết.
    │   ├── MenuListPage.jsx      Mẫu 3: Trang Danh mục.
    │   ├── EditorPage.jsx        Mẫu 4: Trang Biểu mẫu / Sửa (hỗ trợ nhóm trần không bọc Card ngoài).
    │   ├── StatusPage.jsx        Mẫu 5: Trang Trạng thái / Chặn.
    │   └── OverlayLayer.jsx      Mẫu 6: Lớp đè chuẩn (Hộp thoại quyết định và Hộp Thông báo).
    ├── screens\
    │   └── settings\
    │       ├── settingsHelpers.js    Dựng cây trang GAS, lọc cột (mã trên/nhãn dưới), so thay đổi bản nháp và tính tóm tắt lưu thử.
    │       ├── SortLevelsEditor.jsx  Bộ chỉnh cấp sắp xếp chung dạng thẻ phẳng (lên/xuống không bị hỏi chưa lưu, đổi sheet xóa cột cũ).
    │       ├── ColumnTypesEditor.jsx Bộ chỉnh kiểu cột tự thêm theo 2 tab Khách hàng/Giao dịch, liệt kê sẵn cột trên sheet và tách riêng cột thừa để dọn bỏ.
    │       ├── FieldDefaultsEditor.jsx Bộ chỉnh ngầm định theo kênh nhập đồng bộ tab trên cùng với Kiểu cột tự thêm, dấu Bắt buộc từ GAS.
    │       └── SettingsScreen.jsx    Điều phối màn Cài đặt lõi trên 6 Mẫu trang chuẩn (danh mục, tab cố định, sửa, lỗi, corrupt).
    ├── workbench\
    │   ├── galleryData.js        Đọc devSnapshot.json thành dữ liệu dùng ngay cho trang tổng hợp.
    │   └── GalleryApp.jsx        Trang tổng hợp mọi Component, 6 Mẫu trang, công tắc trạng thái và nhật ký ACTIONS.
    └── fixtures\
        ├── devSnapshot.json      Bản chụp dữ liệu mẫu thật từ Sheet DEV do `probeUiSampleSnapshot` xuất ra.
        └── mockStates.js         Các trạng thái giả lập bổ sung cho công tắc trang thử (vượt trần ngân sách, hộp thoại, thông báo).
```
