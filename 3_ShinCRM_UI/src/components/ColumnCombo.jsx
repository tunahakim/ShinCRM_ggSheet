import { Combo } from './Combo';
import { Field } from './Field';

/**
 * Ô chọn mã cột dùng chung cho mọi màn hình có nhập mã cột:
 * - Khi chưa chọn: nhãn phía trên là "Mã cột", chữ mờ trong ô là "Chọn cột".
 * - Khi đã chọn: nhãn phía trên tự đổi thành tên cột ở hàng 2 (nếu có), trong ô giữ đúng mã cột (@...).
 */
export function ColumnCombo({
  id,
  value = '',
  items = [],
  fallbackLabel = 'Mã cột',
  placeholder = 'Chọn cột',
  hint = '',
  required = false,
  changed = false,
  error = '',
  disabled = false,
  readOnly = false,
  getEmptyMessage,
  onSelect
}) {
  const matched = value ? items.find((it) => String(it.value) === String(value)) : null;
  const resolvedLabel = (matched && (
    matched.columnLabel || (matched.meta && matched.meta !== matched.label ? matched.meta : '')
  )) || fallbackLabel;

  return (
    <Field
      id={id}
      label={resolvedLabel}
      hint={hint}
      required={required}
      changed={changed}
      error={error}
    >
      <Combo
        id={id}
        value={value}
        items={items}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        getEmptyMessage={getEmptyMessage}
        onSelect={onSelect}
      />
    </Field>
  );
}
