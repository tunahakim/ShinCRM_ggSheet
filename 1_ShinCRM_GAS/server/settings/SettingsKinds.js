/**
 * Bộ kiểu trường cài đặt cố định: mỗi kiểu biết giá trị rỗng của mình và cách kiểm một giá trị. Tài liệu 01 Phần 2.8.
 *
 * Chỉ có những kiểu đang được một phần cài đặt dùng thật (tài liệu 01 nguyên tắc 5). Thêm cài đặt bot hay Extension mà dùng được kiểu sẵn có thì chỉ thêm bảng khai; cần kiểu mới thì thêm vào đây, không viết bộ kiểm riêng ở module.
 *
 * Mọi hàm `check` thuần: nhận giá trị, khai của trường và ngữ cảnh đã đọc sẵn (`context.category`), trả `{ value }` (đã chuẩn hóa) hoặc `{ reason }` (kiểu `fieldDefaults` thêm `cells`: từng ô hỏng). Không tự đọc Sheet hay kho.
 *
 * Ba hàm cho màn Cài đặt, kiểu nào cũng khai `toScreen` và `summary` (màn không đoán theo tên kiểu): `toScreen(value)` là giá trị đang lưu ở dạng màn sửa (chuỗi cho ô một dòng, danh sách dòng cho kiểu sửa theo dòng); `screen(field)` (tùy chọn) là phần khai tĩnh riêng của kiểu gửi kèm bảng khai (lựa chọn có nhãn, mẫu dòng mới...); `summary(value, field)` là một dòng tóm tắt cho dòng danh mục, rỗng khi chưa đặt gì.
 */

/** Mã cột đúng dạng, cùng luật với `SCHEMA_CHECK_CODE_PATTERN` phía client (tài liệu 02 Phần 2.3). */
var SETTINGS_COLUMN_CODE_PATTERN = /^@[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;

function settingsKindIsObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** Chữ của một ô cài đặt: `null`/`undefined` thành rỗng, cắt khoảng trắng hai đầu. */
function settingsKindText(value) {
  return String(value === null || value === undefined ? '' : value).trim();
}

/** Giá trị đang lưu thành chuỗi cho ô nhập một dòng; chưa đặt thì rỗng. Kiểu nào hiện ô chữ thường dùng chung hàm này làm `toScreen`. */
function settingsKindToString(value) {
  return value === null || value === undefined ? '' : String(value);
}

/** Lựa chọn của một danh sách mã trong biến code: nhãn là chính mã, không có bảng tên tự viết song song (bảng đó lệch khi code thêm mã). */
function settingsKindOptions(values) {
  return values.map(function (value) { return { value: value, label: value }; });
}

/** Tóm tắt "Nhãn: giá trị" của trường một giá trị; chưa đặt thì rỗng. */
function settingsKindLabelled(field, text) {
  return text === '' ? '' : field.label + ': ' + text;
}

/** Bảng kiểu. `needsCategory` báo người điều phối phải đọc Category trước khi kiểm. */
var SETTINGS_KINDS = {
  /** Một giá trị trong `options`; lựa chọn hiện đúng mã trong biến code, không có bảng tên tự viết. */
  select: {
    toScreen: settingsKindToString,
    screen: function (field) { return { options: settingsKindOptions(field.options) }; },
    summary: function (value, field) {
      var text = settingsKindToString(value);
      if (text === field.empty) { return ''; } // Giá trị "chưa đặt" (Ghi log: Tắt) không đáng chiếm chỗ trên dòng tóm tắt.
      return settingsKindLabelled(field, text);
    },
    empty: function (field) { return field.empty; },
    check: function (value, field) {
      var text = settingsKindText(value);
      return field.options.indexOf(text) >= 0 ? { value: text } : { reason: 'chỉ nhận một trong các giá trị: ' + field.options.join(', ') + '.' };
    }
  },
  /** Số nguyên trong khoảng `min`..`max` (`max` tùy chọn). Ô trống là chưa đặt (`''`), giá trị hiệu lực lấy `default` của trường nếu có. */
  number: {
    toScreen: settingsKindToString,
    summary: function (value, field) { return settingsKindLabelled(field, settingsKindToString(value)); },
    empty: function () { return ''; },
    // Nhận cả khuôn người Việt gõ (`500.000`): bỏ dấu chấm, phẩy, khoảng trắng trước khi đọc, vì `parseInt('500.000')` là 500. Số đã là kiểu number (kho cũ, hàm chuyển) thì không bóc dấu, để 0.5 không thành 5.
    check: function (value, field) {
      var digits = typeof value === 'number' ? String(value) : settingsKindText(value).replace(/[.,\s]/g, '');
      if (digits === '') { return { value: '' }; }
      var hasMax = typeof field.max === 'number';
      if (!/^[0-9]+$/.test(digits) || Number(digits) < field.min || (hasMax && Number(digits) > field.max)) {
        return { reason: 'phải là số nguyên từ ' + field.min + (hasMax ? ' đến ' + field.max : ' trở lên') + ', hoặc để trống.' };
      }
      return { value: Number(digits) };
    }
  },
  /** Bật/tắt. Nhận `true`/`false` hoặc chữ `'true'`/`'false'` (ô gửi nguyên chuỗi); trống là chưa đặt, giá trị hiệu lực lấy `default` của trường. */
  boolean: {
    toScreen: settingsKindToString,
    summary: function (value, field) { return value === true || value === false ? settingsKindLabelled(field, value ? 'bật' : 'tắt') : ''; },
    empty: function () { return ''; },
    check: function (value) {
      if (value === true || value === false) { return { value: value }; }
      var text = settingsKindText(value);
      if (text === '') { return { value: '' }; }
      if (text === 'true' || text === 'false') { return { value: text === 'true' }; }
      return { reason: 'chỉ nhận bật hoặc tắt.' };
    }
  },
  /** Danh sách mã: nhận mảng hoặc chuỗi ngăn bởi dấu phẩy, chấm phẩy, khoảng trắng, xuống dòng; bỏ trùng, giữ thứ tự người dùng nhập. Mỗi mã khớp `pattern`, tối đa `maxItems` mã; `patternHint` nói bằng lời mã đúng trông thế nào. */
  codeList: {
    toScreen: settingsKindToString,
    summary: function (value, field) { return Array.isArray(value) && value.length ? settingsKindLabelled(field, value.length + ' mã') : ''; },
    empty: function () { return []; },
    check: function (value, field) {
      var list = Array.isArray(value) ? value : settingsKindText(value).split(/[\s,;]+/), seen = {}, codes = [];
      list.forEach(function (item) { var code = settingsKindText(item); if (code && !seen[code]) { seen[code] = true; codes.push(code); } });
      var bad = codes.filter(function (code) { return !field.pattern.test(code); });
      if (bad.length) { return { reason: field.patternHint + ' Mã sai: ' + bad.join(', ') + '.' }; }
      if (codes.length > field.maxItems) { return { reason: 'tối đa ' + field.maxItems + ' mã.' }; }
      return { value: codes };
    }
  },
  text: {
    toScreen: settingsKindToString,
    summary: function (value, field) { return settingsKindLabelled(field, settingsKindText(value)); },
    empty: function () { return ''; },
    check: function (value, field) {
      var text = settingsKindText(value);
      return text.length > field.max ? { reason: 'dài tối đa ' + field.max + ' ký tự.' } : { value: text };
    }
  },
  /**
   * Kiểu của cột người dùng tự thêm vào một sheet kho (`field.entity`), lưu theo mã cột: `{ "@CUS_X": "NUMBER" }`. Chỉ nhận cột chủ `custom`: cột của code và của module có kiểu riêng.
   * Màn sửa theo dòng `[{ col, type }]` (gõ mã cột, chọn kiểu); `check` nhận cả dòng lẫn bảng đã lưu, nên đọc dòng chỉ ở đây.
   */
  columnTypes: {
    empty: function () { return {}; },
    toScreen: function (value) { return Object.keys(value || {}).map(function (code) { return { col: code, type: value[code] }; }); },
    screen: function (field) { return { entity: field.entity, types: settingsKindOptions(DATA_TYPES), newRow: { col: '', type: 'TEXT' } }; },
    summary: function (value, field) { var n = Object.keys(value || {}).length; return n ? settingsKindLabelled(field, n + ' cột') : ''; },
    check: function (value, field) {
      if (Array.isArray(value)) {
        var parsed = {}, badRows = [];
        value.forEach(function (row) {
          var code = settingsKindText(row && row.col);
          if (!code || Object.prototype.hasOwnProperty.call(parsed, code)) { badRows.push(code || '(chưa gõ mã cột)'); return; }
          parsed[code] = row.type;
        });
        if (badRows.length) { return { reason: 'mỗi dòng một mã cột, không để trống và không lặp: ' + badRows.join('; ') + '.' }; }
        value = parsed;
      }
      if (!settingsKindIsObject(value)) { return { reason: 'phải là bảng mã cột → kiểu.' }; }
      var result = {}, bad = [];
      Object.keys(value).forEach(function (code) {
        var type = settingsKindText(value[code]).toUpperCase();
        if (entityColumnOwner(field.entity, code) !== 'custom' || DATA_TYPES.indexOf(type) < 0) { bad.push(code + ' = ' + value[code]); return; }
        result[code] = type;
      });
      return bad.length ? { reason: 'mã cột không phải cột tự thêm của sheet ' + ENTITY_SHEETS[field.entity] + ' (sai tiền tố, cột của code hay của module) hoặc kiểu không thuộc ' + DATA_TYPES.join(', ') + ': ' + bad.join('; ') + '.' } : { value: result };
    }
  },
  /**
   * Sắp xếp chung của sheet quản trị: mảng theo thứ tự ưu tiên `[{ col, level }]`, thứ tự phần tử mang nghĩa. Cột là cột của code hoặc cột tự thêm; chiều là khóa của `SORT_LEVELS`.
   * Dòng màn sửa mang thêm `sheet` (thực thể) để lọc ô mã cột; `sheet` suy từ tiền tố mã nên không lưu: `toScreen` dựng lại, `check` đối chiếu rồi bỏ.
   */
  sortLevels: {
    empty: function () { return []; },
    toScreen: function (value) { return (value || []).map(function (item) { return { sheet: entityOfColumnCode(item.col), col: item.col, level: item.level }; }); },
    screen: function () {
      var sheets = Object.keys(ENTITY_SHEETS).map(function (entity) { return { value: entity, label: ENTITY_SHEETS[entity] }; });
      return { sheets: sheets, levels: settingsKindOptions(Object.keys(SORT_LEVELS)), newRow: { sheet: sheets[0].value, col: '', level: 'asc' } };
    },
    summary: function (value, field) { return (value || []).length ? settingsKindLabelled(field, value.length + ' cấp') : ''; },
    check: function (value) {
      if (!Array.isArray(value)) { return { reason: 'phải là danh sách cấp sắp xếp.' }; }
      if (value.length > VIEW_SORT_MAX_LEVELS) { return { reason: 'tối đa ' + VIEW_SORT_MAX_LEVELS + ' cấp.' }; }
      var result = [], bad = [];
      value.forEach(function (item) {
        var col = settingsKindText(item && item.col), level = sortSpecLevel(item && item.level), entity = entityOfColumnCode(col);
        var owned = ['schema', 'custom'].indexOf(entityColumnOwner(entity, col)) >= 0 && (!item.sheet || item.sheet === entity);
        if (!owned || !level) { bad.push((col || '(chưa chọn cột)') + ' ' + settingsKindText(item && item.level)); return; }
        result.push({ col: col, level: level });
      });
      return bad.length ? { reason: 'mỗi cấp cần một cột của code hoặc cột tự thêm thuộc đúng sheet đã chọn, và chiều ' + Object.keys(SORT_LEVELS).join(' hoặc ') + ': ' + bad.join('; ') + '.' } : { value: result };
    }
  },
  /** Ngầm định gõ tay của một kênh nhập. Màn chỉ hiện trường đã đặt; `allowed` (trường được mời, cùng luật với bộ kiểm) và tên thực thể đi kèm bảng khai. */
  /** Ngầm định của một kênh nhập: `{ thực thể: { tên: { kind, value } } }`. Màn chỉ hiện trường đã đặt; trường được mời, loại dùng được, mốc ngày và trường bắt buộc của kênh đi kèm bảng khai. */
  fieldDefaults: {
    toScreen: function (value) { return value; },
    screen: function (field) {
      var allowed = settingsDefaultsAllowed();
      return { allowed: allowed, kinds: settingsDefaultsKinds(), dateTokens: FIELD_DEFAULT_DATE_TOKENS, required: settingsDefaultsRequired(field), entities: Object.keys(allowed).map(function (entity) { return { value: entity, label: ENTITY_SHEETS[entity] }; }) };
    },
    summary: function (value) {
      return Object.keys(value || {}).filter(function (entity) { return Object.keys(value[entity] || {}).length > 0; })
        .map(function (entity) { return ENTITY_SHEETS[entity] + ': ' + Object.keys(value[entity]).length; }).join(' · ');
    },
    needsCategory: true,
    empty: function (field) { return JSON.parse(JSON.stringify(field.initial || {})); },
    check: function (value, field, context) {
      var result = settingsDefaultsCheck(value, field, context.category);
      if (!result.problems.length) { return { value: result.values }; }
      return {
        reason: result.problems.map(function (p) { return (p.entity ? p.entity + '.' + p.field + ': ' : '') + p.reason; }).join(' '),
        // Từng ô hỏng để màn tô đúng ô; lỗi không gắn được vào một ô (thực thể lạ, bảng sai dạng) chỉ nằm ở `reason`.
        cells: result.problems.filter(function (p) { return p.entity && p.field; }).map(function (p) { return { entity: p.entity, field: p.field, reason: p.reason }; })
      };
    }
  }
};
