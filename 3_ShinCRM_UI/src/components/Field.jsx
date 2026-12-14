import { HintIcon } from './HintIcon';

/**
 * Vỏ ô nhập chuẩn (Field) và các điều khiển cơ bản: chữ, nhiều dòng, số, ngày, công tắc.
 * Hỗ trợ đủ trạng thái: bắt buộc (*), lỗi dưới ô, tự điền recent (carried), đã sửa (changed),
 * và dịu màu khi công tắc cha tắt nhưng vẫn cho nhập sẵn thông số.
 */
export function Field({
  id,
  label,
  hint,
  required = false,
  error = '',
  carried = false,
  changed = false,
  parentOff = false,
  parentOffNote = 'Đang tắt — thay đổi sẽ có hiệu lực khi bật lại.',
  note = '',
  children
}) {
  const stateClasses = [
    'shin-field',
    carried ? 'is-carried' : '',
    changed ? 'is-changed' : '',
    error ? 'is-invalid' : '',
    parentOff ? 'is-parent-off' : ''
  ].filter(Boolean).join(' ');

  return (
    <div class={stateClasses}>
      {label && (
        <div class="shin-field-label-row">
          <label class="shin-field-label-main" for={id} title={label}>
            <span class="shin-field-label-text">{label}</span>
            {required && <span class="shin-required" title="Bắt buộc">*</span>}
            <HintIcon text={hint} />
          </label>
          {carried && !error && <span class="shin-badge is-warning">Tự điền</span>}
        </div>
      )}
      {children}
      {error && <p class="shin-field-error" role="alert">{error}</p>}
      {!error && parentOff && parentOffNote && <p class="shin-field-note">{parentOffNote}</p>}
      {!error && !parentOff && note && <p class="shin-field-note">{note}</p>}
    </div>
  );
}

/** Ô nhập một dòng. */
export function TextInput({ id, value = '', placeholder = '', readOnly = false, disabled = false, onInput, onChange, inputRef }) {
  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      class="shin-input"
      value={value}
      placeholder={placeholder}
      readOnly={readOnly}
      disabled={disabled}
      onInput={(e) => onInput && onInput(e.currentTarget.value)}
      onChange={(e) => onChange && onChange(e.currentTarget.value)}
    />
  );
}

/** Ô nhập nhiều dòng tự giãn theo chữ tới trần chiều cao rồi cuộn nội bộ. */
export function TextArea({ id, value = '', placeholder = '', readOnly = false, disabled = false, rows = 3, onInput }) {
  const handleInput = (e) => {
    const el = e.currentTarget;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 185) + 'px';
    if (onInput) onInput(el.value);
  };

  return (
    <textarea
      id={id}
      class="shin-textarea"
      rows={rows}
      value={value}
      placeholder={placeholder}
      readOnly={readOnly}
      disabled={disabled}
      onInput={handleInput}
    />
  );
}

/** Ô nhập số (hiển thị phân cách hoặc gõ trực tiếp, gửi chuỗi sạch lên cửa ghi GAS kiểm). */
export function NumberInput({ id, value = '', placeholder = '', readOnly = false, disabled = false, onInput }) {
  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      class="shin-input"
      value={value}
      placeholder={placeholder}
      readOnly={readOnly}
      disabled={disabled}
      onInput={(e) => onInput && onInput(e.currentTarget.value)}
    />
  );
}

/** Ô chọn ngày (precision="day") hoặc ngày-giờ (precision="minute"). */
export function DateInput({ id, value = '', precision = 'day', readOnly = false, disabled = false, onInput }) {
  return (
    <input
      id={id}
      type={precision === 'minute' ? 'datetime-local' : 'date'}
      class="shin-input"
      value={value}
      readOnly={readOnly}
      disabled={disabled}
      onInput={(e) => onInput && onInput(e.currentTarget.value)}
    />
  );
}

/** Công tắc bật/tắt chuẩn thẳng cột bên phải. */
export function ToggleSwitch({ id, label, hint, checked = false, disabled = false, onChange }) {
  return (
    <div class="shin-toggle-row">
      <label class="shin-field-label-main" for={id}>
        <span>{label}</span>
        <HintIcon text={hint} />
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked ? 'true' : 'false'}
        class={`shin-switch ${checked ? 'is-on' : ''}`}
        disabled={disabled}
        onClick={() => !disabled && onChange && onChange(!checked)}
      >
        <span class="shin-switch-thumb" />
      </button>
    </div>
  );
}
