import { ActionButton } from '../../components/Buttons';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { Select } from '../../components/Select';
import { labelOf } from '../../config/uiLabels';

/**
 * Bộ chỉnh "Kiểu cột tự thêm" (columnTypes) đồng bộ 2 tab Khách hàng / Giao dịch.
 * Tự động liệt kê mọi cột tự thêm (@) đang có trên sheet, mặc định là Văn bản (TEXT),
 * không có nút "Thêm cột" và tách riêng cột cũ không còn trên sheet để người dùng dọn bỏ.
 */
export function ColumnTypesEditor({
  activeEntity = 'customer',
  field = {},
  storedRows = [],
  draftRows = [],
  columnsPack = {},
  error = '',
  onChange,
  onActionLog
}) {
  const entityLabel = labelOf('entity', activeEntity);
  const allCols = (columnsPack && Array.isArray(columnsPack[activeEntity])) ? columnsPack[activeEntity] : [];
  const sheetCustoms = allCols.filter((c) => c.owner === 'custom');
  const sheetCustomCodes = new Set(sheetCustoms.map((c) => c.code));
  const allSheetCodes = new Set(allCols.map((c) => c.code));

  const storedMap = {};
  (Array.isArray(storedRows) ? storedRows : []).forEach((r) => {
    if (r && r.col) storedMap[r.col] = r.type || 'TEXT';
  });

  const draftList = Array.isArray(draftRows) ? draftRows : [];
  const draftMap = {};
  draftList.forEach((r) => {
    if (r && r.col) draftMap[r.col] = r.type || 'TEXT';
  });

  const typeOptions = (field.types || [
    { value: 'TEXT', label: 'TEXT' },
    { value: 'NUMBER', label: 'NUMBER' },
    { value: 'DATE', label: 'DATE' },
    { value: 'SELECT', label: 'SELECT' }
  ]).map((t) => ({ value: t.value, label: labelOf('columnType', t.value) }));

  const orphanedRows = draftList.filter((r) => r && r.col && !sheetCustomCodes.has(r.col));

  const updateColumnType = (code, nextType) => {
    const keepIfText = Object.prototype.hasOwnProperty.call(storedMap, code);
    const existsIdx = draftList.findIndex((r) => r && r.col === code);

    let nextRows;
    if (nextType === 'TEXT' && !keepIfText) {
      nextRows = draftList.filter((r) => r && r.col !== code);
    } else if (existsIdx >= 0) {
      nextRows = draftList.map((r, i) => (i === existsIdx ? { col: code, type: nextType } : r));
    } else {
      nextRows = draftList.concat([{ col: code, type: nextType }]);
    }
    onChange(nextRows);
  };

  const removeOrphan = (code) => {
    onChange(draftList.filter((r) => r && r.col !== code));
    if (onActionLog) onActionLog('settingsItemRemove', { value: `${activeEntity}:${code}` });
  };

  return (
    <div class="shin-section-bare">
      <p class="shin-field-note">
        Mọi cột @ tự thêm trên sheet {entityLabel} đều hiện sẵn bên dưới. Cột chưa khai báo mặc định là Văn bản.
      </p>

      {error && <p class="shin-field-error" role="alert">{error}</p>}

      {sheetCustoms.length === 0 && orphanedRows.length === 0 ? (
        <Card tone="soft">
          <p class="shin-field-note">
            Chưa có cột @ tự thêm nào trên sheet {entityLabel}. Thêm cột có mã @ ở hàng 1 của sheet rồi nạp lại để khai kiểu.
          </p>
        </Card>
      ) : (
        <div class="shin-item-list">
          {sheetCustoms.map((col) => {
            const currentType = draftMap[col.code] || 'TEXT';
            const storedType = storedMap[col.code] || 'TEXT';
            const isChanged = currentType !== storedType;
            const isDefaultText = !Object.prototype.hasOwnProperty.call(draftMap, col.code);
            const hasDistinctLabel = col.label && col.label !== col.code;

            return (
              <div key={col.code} class={`shin-item-card ${isChanged ? 'is-changed' : ''}`.trim()}>
                <div class="shin-row" style="justify-content:space-between;align-items:flex-start">
                  <div style="min-width:0;flex:1 1 auto">
                    <div style="font-size:12px;font-weight:700;word-break:break-word">{col.code}</div>
                    {hasDistinctLabel && (
                      <div class="shin-field-note">{col.label}</div>
                    )}
                  </div>
                  <div class="shin-cell-fit">
                    {isChanged ? (
                      <Badge label="Đã sửa" tone="info" />
                    ) : (
                      isDefaultText && <Badge label="Mặc định" tone="neutral" />
                    )}
                  </div>
                </div>
                <Select
                  id={`coltype-${activeEntity}-${col.code}`}
                  ariaLabel={`Kiểu dữ liệu của ${col.code}`}
                  value={currentType}
                  options={typeOptions}
                  onChange={(nextType) => updateColumnType(col.code, nextType)}
                />
              </div>
            );
          })}

          {orphanedRows.map((row) => {
            const isSystemCol = allSheetCodes.has(row.col);
            return (
              <div key={`orphan-${row.col}`} class="shin-item-card is-invalid">
                <div class="shin-row" style="justify-content:space-between">
                  <div style="display:flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap">
                    <strong style="font-size:12px">{row.col}</strong>
                    <Badge label={labelOf('columnType', row.type || 'TEXT')} tone="danger" />
                  </div>
                  <ActionButton icon="trash" iconOnly compact tooltip="Xóa khai báo thừa" onClick={() => removeOrphan(row.col)} />
                </div>
                <p class="shin-field-error">
                  {isSystemCol
                    ? `Cột ${row.col} thuộc hệ thống nên không dùng khai báo kiểu tự thêm.`
                    : `Cột ${row.col} không còn trên sheet ${entityLabel}, bấm thùng rác để xóa.`}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
