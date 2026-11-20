/**
 * Kênh Sidebar của cổng cài đặt: cho màn Cài đặt biết phần nào, ô nào, kiểu gì (khai tĩnh), đọc giá trị đang lưu, lưu một gói, đặt một phần về mặc định. Tài liệu 01 Phần 2.8.
 *
 * Màn Cài đặt không giữ chữ nào của bảng khai: nhãn, hướng dẫn, lựa chọn, khoảng số, trường nào của thực thể được đặt ngầm định đều lấy từ đây. Nên thêm một phần (hoặc một kênh nhập mới có phần ngầm định riêng) chỉ là thêm bảng khai kèm `screen: true`; màn tự có thẻ.
 *
 * Mọi quyết định đúng sai ở lại GAS: các hàm ở đây chỉ nối cổng cài đặt (`SettingsGate.js`, `SettingsService.js`) với Sidebar, không tự kiểm hay tự chuẩn hóa giá trị.
 */

/** Khai tĩnh tới Sidebar một lần lúc dựng khung (`SIDEBAR_SERVER_DATA.settings`): nội dung không đổi khi Sidebar mở. */
var SIDEBAR_SERVER_DATA_PROVIDERS = typeof SIDEBAR_SERVER_DATA_PROVIDERS !== 'undefined' ? SIDEBAR_SERVER_DATA_PROVIDERS : {};
SIDEBAR_SERVER_DATA_PROVIDERS.settings = function () { return settingsScreenSpec(); };

/** Nguồn log của kênh Sidebar, giống các cửa vào bấm tay khác của Sidebar. */
var SETTINGS_SCREEN_SOURCE = 'sidebar';

/** Các phần hiện trên màn Cài đặt, theo thứ tự khai. */
function settingsScreenSections() {
  return settingsSectionList().filter(function (section) { return section.screen === true; });
}

/** Phần có hiện trên màn không; tên lạ hoặc phần không hiện thì ném, vì Sidebar chỉ được lưu phần nó đang hiện. */
function settingsScreenSection(name) {
  var found = settingsScreenSections().filter(function (section) { return section.name === name; })[0];
  if (!found) { throw new Error('Phần cài đặt "' + name + '" không hiện trên màn Cài đặt nên Sidebar không đọc hay lưu nó.'); }
  return found;
}

/** Bảng khai của các phần hiện trên màn, thuần dữ liệu. Trường kiểu `fieldDefaults` mang thêm `allowed`: trường nào của thực thể nào được đặt, tính bằng đúng luật bộ kiểm dùng để chặn. */
function settingsScreenSpec() {
  return {
    sections: settingsScreenSections().map(function (section) {
      return {
        name: section.name,
        label: section.label,
        fields: Object.keys(section.fields).map(function (name) {
          var field = section.fields[name];
          var spec = { name: name, kind: field.kind, label: field.label, hint: field.hint || '' };
          ['options', 'empty', 'min', 'max'].forEach(function (key) { if (Object.prototype.hasOwnProperty.call(field, key)) { spec[key] = field[key]; } });
          if (field.kind === 'fieldDefaults') { spec.allowed = settingsDefaultsAllowed(field); }
          return spec;
        })
      };
    })
  };
}

/** Giá trị một phần ở dạng ô nhập của màn: kiểu có `toText` thành chữ nhiều dòng, bảng ngầm định giữ nguyên, còn lại thành chuỗi. */
function settingsScreenValues(section, values) {
  var result = {};
  Object.keys(section.fields).forEach(function (name) {
    var field = section.fields[name], kind = SETTINGS_KINDS[field.kind], value = values[name];
    if (typeof kind.toText === 'function') { result[name] = kind.toText(value); }
    else if (field.kind === 'fieldDefaults') { result[name] = value; }
    else { result[name] = value === null || value === undefined ? '' : String(value); }
  });
  return result;
}

/**
 * Đọc giá trị đang lưu của mọi phần hiện trên màn: `{ ok, values: { phần: { trường: giá trị } }, corrupt: { phần: lời } }`. Phần có khóa kho hỏng không làm cả màn hỏng: phần đó vào `corrupt` (màn hiện lối đặt về mặc định) và được ghi Log, các phần còn lại vẫn đọc được. Lỗi khác thì ném.
 */
function sidebarSettingsRead() {
  return runEntryPoint('sidebarSettingsRead', SETTINGS_SCREEN_SOURCE, function () {
    var values = {}, corrupt = {};
    settingsScreenSections().forEach(function (section) {
      try {
        values[section.name] = settingsScreenValues(section, settingsRead(section));
      } catch (err) {
        if (!err || err.code !== 'DOCUMENT_PROPERTY_CORRUPT') { throw err; }
        corrupt[section.name] = errorMessage(err);
        logEvent({ source: SETTINGS_SCREEN_SOURCE, action: 'sidebarSettingsRead', outcome: LOG_ERROR, reason: errorMessage(err), detail: { section: section.name } });
      }
    });
    return { ok: true, values: values, corrupt: corrupt };
  });
}

/**
 * Lưu một gói `{ phần: { trường: giá trị } }` qua cổng lưu của lõi (kiểm, chuẩn hóa, ghi nguyên gói hoặc không ghi gì). Trả `{ ok: true, values }` (giá trị mới ở dạng ô nhập) hoặc `{ ok: false, problems }` mỗi dòng `{ section, field, label, reason, cells? }`.
 * Không trả `reload`: Sidebar chưa áp cấu hình mới, nên tín hiệu nạp lại do lần lưu này ghi phải tới Sidebar qua lời hỏi nạp lại như mọi thay đổi khác.
 */
function sidebarSettingsSave(patches) {
  return runEntryPoint('sidebarSettingsSave', SETTINGS_SCREEN_SOURCE, function () {
    Object.keys(patches || {}).forEach(settingsScreenSection);
    var saved = settingsSave(patches);
    if (!saved.ok) { return saved; }
    var values = {};
    Object.keys(saved.values).forEach(function (name) { values[name] = settingsScreenValues(settingsSection(name), saved.values[name]); });
    return { ok: true, values: values };
  });
}

/** Đặt một phần về mặc định: lối thoát khi khóa kho của phần đó hỏng. Trả `{ ok: true, section, values }` với giá trị chưa đặt của phần. */
function sidebarSettingsReset(sectionName) {
  return runEntryPoint('sidebarSettingsReset', SETTINGS_SCREEN_SOURCE, function () {
    var section = settingsScreenSection(sectionName);
    settingsReset(section.name);
    return { ok: true, section: section.name, values: settingsScreenValues(section, settingsRead(section)) };
  });
}
