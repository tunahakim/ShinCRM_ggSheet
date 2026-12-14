import { ActionButton } from '../../components/Buttons';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { foldText } from '../../components/Combo';
import { ColumnCombo } from '../../components/ColumnCombo';
import { Field } from '../../components/Field';
import { HintIcon } from '../../components/HintIcon';
import { Select } from '../../components/Select';
import { labelOf } from '../../config/uiLabels';
import { buildColumnOptions } from './settingsHelpers';

/**
 * Bộ chỉnh "Sắp xếp chung" (sortLevels) cho Sheet quản trị.
 * Dựng phẳng trực tiếp trên nền thân (mỗi cấp là một thẻ trắng rời, không bọc Card ngoài),
 * ẩn các cột đã dùng ở cấp khác và chặn gõ tay trùng mã cột,
 * đổi thứ tự lên/xuống không gây hỏi chưa lưu và tự xóa mã cột cũ khi đổi Sheet.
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
  const sheets = (field.sheets || [{ value: 'customer', label: 'Customer' }, { value: 'activity', label: 'Activity' }])
    .map((s) => ({ value: s.value, label: labelOf('entity', s.value) }));
  const levels = (field.levels || [{ value: 'asc', label: 'asc' }, { value: 'desc', label: 'desc' }])
    .map((lv) => ({ value: lv.value, label: labelOf('sortLevel', lv.value) }));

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
    <div class="shin-section-bare">
      <div class="shin-section-head">
        <div class="shin-card-title-row">
          <h3 class="shin-card-title">{field.label}</h3>
          <HintIcon text={field.hint} />
          {changed && <Badge label="Đã sửa" tone="info" />}
        </div>
      </div>

      {error && <p class="shin-field-error" role="alert">{error}</p>}

      {rows.length === 0 ? (
        <Card tone="soft">
          <p class="shin-field-note">Chưa có cấp sắp xếp nào. Bấm nút bên dưới để thêm.</p>
        </Card>
      ) : (
        <div class="shin-item-list">
          {rows.map((row, idx) => {
            const colOptions = buildColumnOptions(columnsPack, row.sheet || 'customer', ['schema', 'custom']);
            const usedByOther = {};
            rows.forEach((other, otherIdx) => {
              if (otherIdx !== idx && other && other.col && !usedByOther[other.col]) {
                usedByOther[other.col] = otherIdx + 1;
              }
            });

            const availableOptions = colOptions.filter(
              (opt) => !usedByOther[opt.value] || opt.value === row.col
            );
            const dupLevel = row.col ? usedByOther[row.col] : 0;

            const getEmptyMessage = (typed) => {
              const needle = foldText(typed);
              if (!needle) return 'Đã dùng hết cột của sheet này ở các cấp trên.';
              const dupOpt = colOptions.find(
                (opt) => usedByOther[opt.value] && (
                  foldText(opt.label).includes(needle) || foldText(opt.columnLabel || '').includes(needle)
                )
              );
              if (dupOpt) {
                return `Cột ${dupOpt.label} đã được chọn ở cấp ${usedByOther[dupOpt.value]}.`;
              }
              return 'Không có kết quả khớp.';
            };

            return (
              <div key={idx} class={`shin-item-card ${changed ? 'is-changed' : ''}`.trim()}>
                <div class="shin-row">
                  <div class="shin-cell-fill">
                    <Select
                      ariaLabel={`Sheet cấp ${idx + 1}`}
                      value={row.sheet || 'customer'}
                      options={sheets}
                      onChange={(nextSheet) => updateRow(idx, { sheet: nextSheet, col: '' })}
                    />
                  </div>
                  <div class="shin-cell-fit" style="display:flex;gap:2px">
                    <ActionButton icon="arrowUp" iconOnly compact disabled={idx === 0} tooltip="Lên một cấp" onClick={() => moveRow(idx, -1)} />
                    <ActionButton icon="arrowDown" iconOnly compact disabled={idx === rows.length - 1} tooltip="Xuống một cấp" onClick={() => moveRow(idx, 1)} />
                    <ActionButton icon="trash" iconOnly compact tooltip="Xóa cấp" onClick={() => removeRow(idx)} />
                  </div>
                </div>
                <div class="shin-row" style="align-items:flex-start">
                  <div class="shin-cell-fill">
                    <ColumnCombo
                      id={`sort-col-${idx}`}
                      value={row.col || ''}
                      items={availableOptions}
                      error={dupLevel ? `Cột này đang trùng với cấp ${dupLevel}.` : ''}
                      getEmptyMessage={getEmptyMessage}
                      onSelect={(it) => updateRow(idx, { col: it.value })}
                    />
                  </div>
                  <div class="shin-cell-fill">
                    <Field id={`sort-dir-${idx}`} label="Chiều sắp xếp">
                      <Select
                        id={`sort-dir-${idx}`}
                        ariaLabel={`Chiều sắp xếp cấp ${idx + 1}`}
                        value={row.level || 'asc'}
                        options={levels}
                        onChange={(nextLevel) => updateRow(idx, { level: nextLevel })}
                      />
                    </Field>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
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
  );
}
