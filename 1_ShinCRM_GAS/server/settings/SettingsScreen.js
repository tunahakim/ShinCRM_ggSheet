/**
 * Kênh Sidebar của cổng cài đặt: cho màn Cài đặt biết cây trang, phần nào, ô nào, kiểu gì (khai tĩnh), đọc giá trị đang lưu kèm tóm tắt, lưu một gói, đặt một phần về mặc định. Tài liệu 01 Phần 2.8.
 *
 * Màn Cài đặt không giữ chữ nào của bảng khai: tên trang, nhãn, hướng dẫn, lựa chọn, khoảng số, trường nào của thực thể được đặt ngầm định đều lấy từ đây. Nên thêm một phần, một trang hay một module mới (bot, nhắc việc) chỉ là thêm bảng khai; màn tự có dòng và trang.
 *
 * Mọi quyết định đúng sai ở lại GAS: các hàm ở đây chỉ nối cổng cài đặt (`SettingsGate.js`, `SettingsService.js`) với Sidebar, không tự kiểm hay tự chuẩn hóa giá trị.
 */

/** Khai tĩnh tới Sidebar một lần lúc dựng khung (`SIDEBAR_SERVER_DATA.settings`): nội dung không đổi khi Sidebar mở. */
var SIDEBAR_SERVER_DATA_PROVIDERS = typeof SIDEBAR_SERVER_DATA_PROVIDERS !== 'undefined' ? SIDEBAR_SERVER_DATA_PROVIDERS : {};
SIDEBAR_SERVER_DATA_PROVIDERS.settings = function () { return settingsScreenSpec(); };

/** Nguồn log của kênh Sidebar, giống các cửa vào bấm tay khác của Sidebar. */
var SETTINGS_SCREEN_SOURCE = 'sidebar';

/** Các phần hiện trên màn Cài đặt (phần có `page`), theo thứ tự khai. */
function settingsScreenSections() {
  return settingsSectionList().filter(function (section) { return !!section.page; });
}

/** Phần có hiện trên màn không; tên lạ hoặc phần không hiện thì ném, vì Sidebar chỉ được lưu phần nó đang hiện. */
function settingsScreenSection(name) {
  var found = settingsScreenSections().filter(function (section) { return section.name === name; })[0];
  if (!found) { throw new Error('Phần cài đặt "' + name + '" không hiện trên màn Cài đặt nên Sidebar không đọc hay lưu nó.'); }
  return found;
}

/**
 * Cây trang đã kiểm, theo thứ tự `order` trong mỗi trang cha: mỗi trang thêm `children` (tên trang con) và `sections` (tên phần). Cây sai là lỗi lập trình nên ném ngay lúc dựng khung, không để Sidebar vẽ một cây lệch: trùng tên, thiếu gốc, trang cha không có, vòng lặp, phần trỏ trang không có, trang vừa có con vừa có phần, trang trỏ mà có con hay phần, trang không trỏ mà rỗng.
 */
function settingsPageTree() {
  var pages = {}, sections = settingsScreenSections();
  settingsPageList().forEach(function (page) {
    if (pages[page.name]) { throw new Error('Hai trang Cài đặt cùng tên "' + page.name + '" (' + pages[page.name].owner + ', ' + page.owner + ').'); }
    pages[page.name] = { name: page.name, parent: page.parent || '', label: page.label, hint: page.hint || '', order: page.order || 0, opens: page.opens || '', children: [], sections: [] };
  });
  if (!pages[SETTINGS_ROOT_PAGE] || pages[SETTINGS_ROOT_PAGE].parent) { throw new Error('Cây Cài đặt thiếu trang gốc "' + SETTINGS_ROOT_PAGE + '" (trang gốc không có trang cha).'); }
  Object.keys(pages).forEach(function (name) {
    var seen = {}, cursor = pages[name];
    while (cursor.parent) {
      if (seen[cursor.name]) { throw new Error('Cây Cài đặt có vòng lặp ở trang "' + name + '".'); }
      seen[cursor.name] = true;
      if (!pages[cursor.parent]) { throw new Error('Trang Cài đặt "' + cursor.name + '" trỏ trang cha "' + cursor.parent + '" không có.'); }
      cursor = pages[cursor.parent];
    }
    if (cursor.name !== SETTINGS_ROOT_PAGE) { throw new Error('Trang Cài đặt "' + name + '" không nối về trang gốc.'); }
  });
  Object.keys(pages).forEach(function (name) { if (pages[name].parent) { pages[pages[name].parent].children.push(name); } });
  sections.forEach(function (section) {
    if (!pages[section.page]) { throw new Error('Phần cài đặt "' + section.name + '" trỏ trang "' + section.page + '" không có.'); }
    pages[section.page].sections.push(section.name);
  });
  Object.keys(pages).forEach(function (name) {
    var page = pages[name];
    page.children.sort(function (a, b) { return pages[a].order - pages[b].order; });
    if (page.opens && (page.children.length || page.sections.length)) { throw new Error('Trang trỏ "' + name + '" không được có trang con hay phần cài đặt.'); }
    if (!page.opens && page.children.length && page.sections.length) { throw new Error('Trang Cài đặt "' + name + '" vừa có trang con vừa có phần cài đặt.'); }
    if (!page.opens && !page.children.length && !page.sections.length) { throw new Error('Trang Cài đặt "' + name + '" rỗng: không trang con, không phần, không trỏ.'); }
  });
  return pages;
}

/** Bảng khai của một trường cho màn: khóa chung cộng phần tĩnh riêng của kiểu (`screen`). */
function settingsScreenFieldSpec(name, field) {
  var spec = { name: name, kind: field.kind, label: field.label, hint: field.hint || '', advanced: field.advanced === true };
  ['placeholder', 'min', 'max'].forEach(function (key) { if (Object.prototype.hasOwnProperty.call(field, key)) { spec[key] = field[key]; } });
  var kind = SETTINGS_KINDS[field.kind];
  return kind.screen ? Object.assign(spec, kind.screen(field)) : spec;
}

/** Bảng khai của cây trang và các phần hiện trên màn, thuần dữ liệu. */
function settingsScreenSpec() {
  var tree = settingsPageTree();
  return {
    root: SETTINGS_ROOT_PAGE,
    pages: Object.keys(tree).map(function (name) { return tree[name]; }),
    sections: settingsScreenSections().map(function (section) {
      return { name: section.name, page: section.page, label: section.label, fields: Object.keys(section.fields).map(function (name) { return settingsScreenFieldSpec(name, section.fields[name]); }) };
    })
  };
}

/** Giá trị một phần ở dạng màn sửa: mỗi kiểu tự khai `toScreen`. */
function settingsScreenValues(section, values) {
  var result = {};
  Object.keys(section.fields).forEach(function (name) { result[name] = SETTINGS_KINDS[section.fields[name].kind].toScreen(values[name]); });
  return result;
}

/** Một dòng tóm tắt của một phần cho dòng danh mục: tóm tắt từng trường do kiểu khai, bỏ trường chưa đặt. */
function settingsScreenSummary(section, values) {
  return Object.keys(section.fields).map(function (name) { return SETTINGS_KINDS[section.fields[name].kind].summary(values[name], section.fields[name]); })
    .filter(function (text) { return text !== ''; }).join(' · ');
}

/**
 * Đọc giá trị đang lưu của mọi phần hiện trên màn: `{ ok, values: { phần: { trường: giá trị } }, summaries: { phần: chữ }, corrupt: { phần: lời } }`. Phần có khóa kho hỏng không làm cả màn hỏng: phần đó vào `corrupt` (màn hiện lối đặt về mặc định) và được ghi Log, các phần còn lại vẫn đọc được. Lỗi khác thì ném.
 */
function sidebarSettingsRead() {
  return runEntryPoint('sidebarSettingsRead', SETTINGS_SCREEN_SOURCE, function () {
    var values = {}, summaries = {}, corrupt = {};
    settingsScreenSections().forEach(function (section) {
      try {
        var stored = settingsRead(section);
        values[section.name] = settingsScreenValues(section, stored);
        summaries[section.name] = settingsScreenSummary(section, stored);
      } catch (err) {
        if (!err || err.code !== 'DOCUMENT_PROPERTY_CORRUPT') { throw err; }
        corrupt[section.name] = errorMessage(err);
        logEvent({ source: SETTINGS_SCREEN_SOURCE, action: 'sidebarSettingsRead', outcome: LOG_ERROR, reason: errorMessage(err), detail: { section: section.name } });
      }
    });
    return { ok: true, values: values, summaries: summaries, corrupt: corrupt };
  });
}

/**
 * Lưu một gói `{ phần: { trường: giá trị } }` qua cổng lưu của lõi (kiểm, chuẩn hóa, ghi nguyên gói hoặc không ghi gì). Trả `{ ok: true, values, summaries }` (giá trị mới ở dạng màn sửa) hoặc `{ ok: false, problems }` mỗi dòng `{ section, field, label, reason, cells? }`.
 * Không trả `reload`: Sidebar chưa áp cấu hình mới, nên tín hiệu nạp lại do lần lưu này ghi phải tới Sidebar qua lời hỏi nạp lại như mọi thay đổi khác.
 */
function sidebarSettingsSave(patches) {
  return runEntryPoint('sidebarSettingsSave', SETTINGS_SCREEN_SOURCE, function () {
    Object.keys(patches || {}).forEach(settingsScreenSection);
    var saved = settingsSave(patches);
    if (!saved.ok) { return saved; }
    var values = {}, summaries = {};
    Object.keys(saved.values).forEach(function (name) {
      var section = settingsSection(name);
      values[name] = settingsScreenValues(section, saved.values[name]);
      summaries[name] = settingsScreenSummary(section, saved.values[name]);
    });
    return { ok: true, values: values, summaries: summaries };
  });
}

/** Đặt một phần về mặc định: lối thoát khi khóa kho của phần đó hỏng. Trả `{ ok: true, section, values, summary }` với giá trị chưa đặt của phần. */
function sidebarSettingsReset(sectionName) {
  return runEntryPoint('sidebarSettingsReset', SETTINGS_SCREEN_SOURCE, function () {
    var section = settingsScreenSection(sectionName);
    settingsReset(section.name);
    var stored = settingsRead(section);
    return { ok: true, section: section.name, values: settingsScreenValues(section, stored), summary: settingsScreenSummary(section, stored) };
  });
}
