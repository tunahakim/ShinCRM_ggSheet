/**
 * Bộ kiểu trường cài đặt cố định: mỗi kiểu biết giá trị rỗng của mình và cách kiểm một giá trị. Tài liệu 01 Phần 2.8.
 *
 * Chỉ có những kiểu đang được một phần cài đặt dùng thật (tài liệu 01 nguyên tắc 5). Thêm cài đặt bot hay Extension mà dùng được kiểu sẵn có thì chỉ thêm bảng khai; cần kiểu mới thì thêm vào đây, không viết bộ kiểm riêng ở module.
 *
 * Mọi hàm `check` thuần: nhận giá trị, khai của trường và ngữ cảnh đã đọc sẵn (`context.category`), trả `{ value }` (đã chuẩn hóa) hoặc `{ reason }` (kiểu `fieldDefaults` thêm `cells`: từng ô hỏng). Kiểu có ô nhập là chữ khai thêm `toText(value)` để màn hiện giá trị đang lưu; kiểu nào cũng phải khai (màn không đoán theo tên kiểu). Không tự đọc Sheet hay kho.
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

/** Chữ nhiều dòng của người dùng thành các dòng đã cắt khoảng trắng, bỏ dòng trống. */
function settingsKindLines(text) {
  return String(text).split(/\r?\n/).map(function (line) { return line.trim(); }).filter(function (line) { return line !== ''; });
}

/** Giá trị đang lưu thành chuỗi cho ô nhập một dòng; chưa đặt thì rỗng. Kiểu nào hiện ô chữ thường dùng chung hàm này làm `toText`. */
function settingsKindToString(value) {
  return value === null || value === undefined ? '' : String(value);
}

/** Bảng kiểu. `needsCategory` báo người điều phối phải đọc Category trước khi kiểm. */
var SETTINGS_KINDS = {
  select: {
    toText: settingsKindToString,
    empty: function (field) { return field.empty; },
    check: function (value, field) {
      var text = settingsKindText(value);
      return field.options.indexOf(text) >= 0 ? { value: text } : { reason: 'chỉ nhận một trong các giá trị: ' + field.options.join(', ') + '.' };
    }
  },
  /** Số nguyên trong khoảng `min`..`max` (`max` tùy chọn). Ô trống là chưa đặt (`''`), giá trị hiệu lực lấy `default` của trường nếu có. */
  number: {
    toText: settingsKindToString,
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
    toText: settingsKindToString,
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
    toText: settingsKindToString,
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
    toText: settingsKindToString,
    empty: function () { return ''; },
    check: function (value, field) {
      var text = settingsKindText(value);
      return text.length > field.max ? { reason: 'dài tối đa ' + field.max + ' ký tự.' } : { value: text };
    }
  },
  /**
   * Kiểu của cột người dùng tự thêm vào sheet kho, lưu theo mã cột: `{ '@CUS_X': 'NUMBER' }`. Cột đã có trong `DATA_SCHEMA` thì kiểu thuộc code.
   * Ô nhập là chữ mỗi dòng một cột (`@CUS_X = NUMBER`): chữ được đọc ở đây, một chỗ, để màn không phân tích số liệu; `toText` là chiều ngược cho ô hiện giá trị đang lưu.
   */
  columnTypes: {
    empty: function () { return {}; },
    toText: function (value) { return Object.keys(value || {}).map(function (code) { return code + ' = ' + value[code]; }).join('\n'); },
    check: function (value) {
      if (typeof value === 'string') {
        var parsed = {}, badLines = [];
        settingsKindLines(value).forEach(function (line) {
          var match = /^(\S+?)\s*[=:\s]\s*(\S+)$/.exec(line);
          if (!match || Object.prototype.hasOwnProperty.call(parsed, match[1])) { badLines.push(line); return; }
          parsed[match[1]] = match[2];
        });
        if (badLines.length) { return { reason: 'mỗi dòng một cột dạng "@MÃ_CỘT = KIỂU" và không lặp mã cột. Dòng sai: ' + badLines.join('; ') + '.' }; }
        value = parsed;
      }
      if (!settingsKindIsObject(value)) { return { reason: 'phải là bảng mã cột → kiểu.' }; }
      var result = {}, bad = [];
      Object.keys(value).forEach(function (code) {
        var type = settingsKindText(value[code]).toUpperCase();
        if (!SETTINGS_COLUMN_CODE_PATTERN.test(code) || dataSchemaHasCode(code) || DATA_TYPES.indexOf(type) < 0) { bad.push(code + ' = ' + value[code]); return; }
        result[code] = type;
      });
      return bad.length ? { reason: 'mã cột sai dạng, trùng cột của code hoặc kiểu không thuộc ' + DATA_TYPES.join(', ') + ': ' + bad.join('; ') + '.' } : { value: result };
    }
  },
  /** Sắp xếp chung của sheet quản trị: mảng theo thứ tự ưu tiên `[{ col, level: 'asc'|'desc' }]`, thứ tự phần tử mang nghĩa. Ô nhập là chữ mỗi dòng một cấp (`@CUS_MA_KH desc`), đọc ở đây như `columnTypes`. */
  sortLevels: {
    empty: function () { return []; },
    toText: function (value) { return (value || []).map(function (item) { return item.col + ' ' + item.level; }).join('\n'); },
    check: function (value) {
      if (typeof value === 'string') {
        value = settingsKindLines(value).map(function (line) {
          var match = /^(\S+)\s+(.+)$/.exec(line);
          return match ? { col: match[1], level: match[2] } : { col: line, level: '' };
        });
      }
      if (!Array.isArray(value)) { return { reason: 'phải là danh sách cấp sắp xếp.' }; }
      if (value.length > VIEW_SORT_MAX_LEVELS) { return { reason: 'tối đa ' + VIEW_SORT_MAX_LEVELS + ' cấp.' }; }
      var result = [], bad = [];
      value.forEach(function (item) {
        var col = settingsKindText(item && item.col), level = sortSpecLevel(item && item.level);
        if (!/^@(?:CUS|ACT)_/.test(col) || !level) { bad.push(col + ' ' + settingsKindText(item && item.level)); return; }
        result.push({ col: col, level: level });
      });
      return bad.length ? { reason: 'cấp cần mã cột @CUS_/@ACT_ và chiều tăng hoặc giảm: ' + bad.join('; ') + '.' } : { value: result };
    }
  },
  fieldDefaults: {
    toText: function (value) { return value; },
    needsCategory: true,
    empty: function () { return {}; },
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
