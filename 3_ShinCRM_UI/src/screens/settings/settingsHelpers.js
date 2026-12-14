import { labelOf } from '../../config/uiLabels';

/** Tạo bản sao sâu an toàn cho đối tượng thuần JSON của cài đặt. */
export function cloneJson(value) {
  return JSON.parse(JSON.stringify(value === undefined ? null : value));
}

/** Xây dựng bản đồ trang và bảng phần cài đặt từ `SIDEBAR_SERVER_DATA.settings`. */
export function buildSettingsIndex(serverSettings) {
  const pages = {};
  const sections = {};
  (serverSettings && Array.isArray(serverSettings.pages) ? serverSettings.pages : []).forEach((p) => {
    pages[p.name] = p;
  });
  (serverSettings && Array.isArray(serverSettings.sections) ? serverSettings.sections : []).forEach((s) => {
    sections[s.name] = s;
  });
  return { root: (serverSettings && serverSettings.root) || 'home', pages, sections };
}

/**
 * Danh sách cột cho ô chọn mã cột (hỗ trợ cả cột schema và cột custom).
 * Theo đúng yêu cầu hiển thị 2 dòng cho giá trị chuyên môn: dòng trên là mã cột ở hàng 1,
 * dòng dưới là nhãn lấy ở hàng 2.
 */
export function buildColumnOptions(columnsPack, entity, owners = ['schema', 'custom']) {
  const list = (columnsPack && Array.isArray(columnsPack[entity])) ? columnsPack[entity] : [];
  return list
    .filter((c) => owners.indexOf(c.owner) >= 0)
    .map((c) => {
      const sheetLabel = c.label && c.label !== c.code ? c.label : '';
      const customTag = c.owner === 'custom' ? (sheetLabel ? ' · Tự thêm' : 'Tự thêm') : '';
      return {
        value: c.code,
        label: c.code,
        columnLabel: sheetLabel,
        meta: sheetLabel + customTag
      };
    });
}

/** Kiểm tra hai giá trị cài đặt có giống nhau hoàn toàn không. */
export function isValueEqual(a, b) {
  return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
}

/** Lấy danh sách khóa phần cần lưu và khóa trường đã đổi trên trang hiện tại. */
export function diffPageDraft(page, index, storedValues, draftValues) {
  const changedSections = [];
  const changedFields = {};
  (page && Array.isArray(page.sections) ? page.sections : []).forEach((secName) => {
    const sec = index.sections[secName];
    if (!sec) return;
    const baseSec = (storedValues && storedValues[secName]) || {};
    const curSec = (draftValues && draftValues[secName]) || {};
    let secDirty = false;
    (sec.fields || []).forEach((field) => {
      if (!isValueEqual(baseSec[field.name], curSec[field.name])) {
        secDirty = true;
        changedFields[`${secName}.${field.name}`] = true;
      }
    });
    if (secDirty) changedSections.push(secName);
  });
  return { isDirty: changedSections.length > 0, changedSections, changedFields };
}

/** Tính dòng tóm tắt ngắn gọn sau khi lưu giả lập trên trang thử. */
export function summarizeSection(section, values) {
  if (!section || !values) return '';
  const parts = [];
  (section.fields || []).forEach((f) => {
    const val = values[f.name];
    if (f.kind === 'text' && val) parts.push(`${f.label}: ${val}`);
    if (f.kind === 'number' && val !== '' && val !== undefined) parts.push(`${f.label}: ${val}`);
    if (f.kind === 'select' && val && val !== 'off') parts.push(`${f.label}: ${labelOf('logTrace', val)}`);
    if (f.kind === 'sortLevels' && Array.isArray(val) && val.length) parts.push(`${f.label}: ${val.length} cấp`);
    if (f.kind === 'columnTypes' && Array.isArray(val) && val.length) {
      parts.push(`${labelOf('entity', f.entity || f.name)}: ${val.length} cột`);
    }
    if (f.kind === 'fieldDefaults' && val && typeof val === 'object') {
      const counts = Object.keys(val)
        .filter((ent) => val[ent] && Object.keys(val[ent]).length > 0)
        .map((ent) => `${labelOf('entity', ent)}: ${Object.keys(val[ent]).length}`);
      if (counts.length) parts.push(counts.join(' · '));
    }
  });
  return parts.join(' · ');
}
