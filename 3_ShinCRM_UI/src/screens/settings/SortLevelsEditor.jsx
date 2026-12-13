import { ActionButton } from '../../components/Buttons';
import { Combo } from '../../components/Combo';
import { Field } from '../../components/Field';
import { labelOf } from '../../config/uiLabels';
import { buildColumnOptions } from './settingsHelpers';

/**
 * Bộ chỉnh "Sắp xếp chung" (sortLevels) cho Sheet quản trị.
 * Hỗ trợ đổi thứ tự lên/xuống trực tiếp trong trang không bị hỏi chưa lưu,
 * và tự xóa mã cột cũ khi đổi sang Sheet khác để tránh lưu lệch sheet.
 */
export function SortLevelsEditor({
  field,
  value = [],
  columnsPack,
  changed = false,
  error = '',
  onChange,
  onActionLog
}) {
  const rows = Array.isArray(value) ? value : [];
  const sheets = field.sheets || [{ value: 'customer', label: 'Customer' }, { value: 'activity', label: 'Activity' }];
  const levels = field.levels || [{ value: 'asc', label: 'asc' }, { value: 'desc', label: 'desc' }];

  const updateRow = (idx, patch) => {
    const next = rows.map((row, i) => (i === idx ? { ...row, ...patch } : row));
    onChange(next);
  };

  const moveRow = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= rows.length) return;
    const next = rows.slice();
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    onChange(next);
    if (onActionLog) onActionLog(dir < 0 ? 'settingsItemUp' : 'settingsItemDown', { value: idx });
  };

  const removeRow = (idx) => {
    onChange(rows.filter((_, i) => i !== idx));
    if (onActionLog) onActionLog('settingsItemRemove', { value: idx });
  };

  const addRow = () => {
    const template = field.newRow || { sheet: 'customer', col: '', level: 'asc' };
    onChange(rows.concat([{ ...template }]));
    if (onActionLog) onActionLog('settingsRowAdd', { value: field.name });
  };

  return (
    <Field label={field.label} hint={field.hint} changed={changed} error={error}>
      <div class="shin-repeat-list">
        {rows.length === 0 ? (
          <p class="shin-field-note">Chưa có cấp sắp xếp nào. Bấm nút bên dưới để thêm.</p>
        ) : (
          rows.map((row, idx) => {
            const colOptions = buildColumnOptions(columnsPack, row.sheet || 'customer', ['schema', 'custom']);
            return (
              <div key={idx} class="shin-repeat-item">
                <div class="shin-row">
                  <div class="shin-cell-fill">
                    <select
                      class="shin-select"
                      aria-label={`Sheet cấp ${idx + 1}`}
                      value={row.sheet || 'customer'}
                      onChange={(e) => {
                        const nextSheet = e.currentTarget.value;
                        updateRow(idx, { sheet: nextSheet, col: '' });
                      }}
                    >
                      {sheets.map((s) => (
                        <option key={s.value} value={s.value}>{labelOf('entity', s.value)}</option>
                      ))}
                    </select>
                  </div>
                  <div class="shin-cell-fit" style="display:flex;gap:2px">
                    <ActionButton icon="arrowUp" iconOnly compact disabled={idx === 0} tooltip="Lên một cấp" onClick={() => moveRow(idx, -1)} />
                    <ActionButton icon="arrowDown" iconOnly compact disabled={idx === rows.length - 1} tooltip="Xuống một cấp" onClick={() => moveRow(idx, 1)} />
                    <ActionButton icon="trash" iconOnly compact tooltip="Xóa cấp" onClick={() => removeRow(idx)} />
                  </div>
                </div>
                <div class="shin-row">
                  <div class="shin-cell-fill">
                    <Combo
                      id={`sort-col-${idx}`}
                      value={row.col || ''}
                      items={colOptions}
                      placeholder="--Chọn cột--"
                      onSelect={(it) => updateRow(idx, { col: it.value })}
                    />
                  </div>
                  <div class="shin-cell-fill">
                    <select
                      class="shin-select"
                      aria-label={`Chiều sắp xếp cấp ${idx + 1}`}
                      value={row.level || 'asc'}
                      onChange={(e) => updateRow(idx, { level: e.currentTarget.value })}
                    >
                      {levels.map((lv) => (
                        <option key={lv.value} value={lv.value}>{labelOf('sortLevel', lv.value)}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div>
          <ActionButton
            label="Thêm cấp"
            icon="plus"
            compact
            disabled={rows.length >= 10}
            tooltip={rows.length >= 10 ? 'Tối đa 10 cấp sắp xếp' : 'Thêm một cấp sắp xếp'}
            onClick={addRow}
          />
        </div>
      </div>
    </Field>
  );
}
