import { ActionButton } from '../../components/Buttons';
import { Combo } from '../../components/Combo';
import { Field } from '../../components/Field';
import { labelOf } from '../../config/uiLabels';
import { buildColumnOptions } from './settingsHelpers';

/**
 * Bộ chỉnh "Kiểu cột tự thêm" (columnTypes) cho Customer hoặc Activity.
 * Hiển thị tên tiếng Việt cho kiểu dữ liệu và cảnh báo rõ nếu cột không còn tồn tại trên sheet.
 */
export function ColumnTypesEditor({
  field,
  value = [],
  columnsPack,
  changed = false,
  error = '',
  onChange,
  onActionLog
}) {
  const rows = Array.isArray(value) ? value : [];
  const entity = field.entity || 'customer';
  const types = field.types || [
    { value: 'TEXT', label: 'TEXT' },
    { value: 'NUMBER', label: 'NUMBER' },
    { value: 'DATE', label: 'DATE' },
    { value: 'SELECT', label: 'SELECT' }
  ];
  const customOptions = buildColumnOptions(columnsPack, entity, ['custom']);
  const allSheetCodes = new Set(buildColumnOptions(columnsPack, entity, ['schema', 'module', 'custom']).map((c) => c.value));

  const updateRow = (idx, patch) => {
    onChange(rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const removeRow = (idx) => {
    onChange(rows.filter((_, i) => i !== idx));
    if (onActionLog) onActionLog('settingsItemRemove', { value: `${entity}:${idx}` });
  };

  const addRow = () => {
    const template = field.newRow || { col: '', type: 'TEXT' };
    onChange(rows.concat([{ ...template }]));
    if (onActionLog) onActionLog('settingsRowAdd', { value: field.name });
  };

  return (
    <Field label={labelOf('entity', entity)} hint={field.hint} changed={changed} error={error}>
      <div class="shin-repeat-list">
        {rows.length === 0 ? (
          <p class="shin-field-note">Chưa khai kiểu cho cột tự thêm nào ở {labelOf('entity', entity)}.</p>
        ) : (
          rows.map((row, idx) => {
            const missingOnSheet = Boolean(row.col && !allSheetCodes.has(row.col));
            return (
              <div key={idx} class={`shin-repeat-item ${missingOnSheet ? 'is-invalid' : ''}`.trim()}>
                <div class="shin-row">
                  <div class="shin-cell-fill">
                    <Combo
                      id={`coltype-${entity}-${idx}`}
                      value={row.col || ''}
                      items={customOptions}
                      allowFreeText
                      placeholder="--Chọn cột--"
                      onInputText={(txt) => updateRow(idx, { col: txt })}
                      onSelect={(it) => updateRow(idx, { col: it.value })}
                    />
                  </div>
                  <div class="shin-cell-fit">
                    <ActionButton icon="trash" iconOnly compact tooltip="Xóa dòng" onClick={() => removeRow(idx)} />
                  </div>
                </div>
                <select
                  class="shin-select"
                  aria-label={`Kiểu dữ liệu dòng ${idx + 1}`}
                  value={row.type || 'TEXT'}
                  onChange={(e) => updateRow(idx, { type: e.currentTarget.value })}
                >
                  {types.map((t) => (
                    <option key={t.value} value={t.value}>{labelOf('columnType', t.value)}</option>
                  ))}
                </select>
                {missingOnSheet && (
                  <p class="shin-field-error">
                    ⚠ Cột {row.col} không còn trên sheet {labelOf('entity', entity)}, nên xóa dòng này.
                  </p>
                )}
              </div>
            );
          })
        )}
        <div>
          <ActionButton label="Thêm cột" icon="plus" compact onClick={addRow} />
        </div>
      </div>
    </Field>
  );
}
