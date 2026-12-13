import { useImperativeHandle, useRef, useState } from 'preact/hooks';
import { Field } from './Field';
import { Icon } from './Icons';

/**
 * Ô mật khẩu FBM độc lập: tự giữ chữ đang gõ trong trạng thái nội bộ của component,
 * TUYỆT ĐỐI không đẩy mật khẩu vào kho chung (Store / screenState).
 * Chỉ trao mật khẩu qua `controllerRef.current.takePassword()` đúng lúc bấm Lưu hoặc Đăng nhập thử.
 */
export function PasswordField({
  id,
  label = 'Mật khẩu FBM',
  hint,
  hasSaved = false,
  usernameChanged = false,
  editing = true,
  disabled = false,
  error = '',
  controllerRef,
  onDirtyChange
}) {
  const [typed, setTyped] = useState('');
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const inputRef = useRef(null);

  const showMask = hasSaved && !usernameChanged && !focused && typed === '';

  useImperativeHandle(controllerRef, () => ({
    takePassword: () => (typed ? typed : ''),
    hasTypedPassword: () => typed.length > 0,
    isMaskActive: () => showMask,
    clearPassword: () => {
      setTyped('');
      setRevealed(false);
      if (onDirtyChange) onDirtyChange(false);
    }
  }), [typed, showMask, onDirtyChange]);

  const displayValue = showMask ? '********' : typed;
  const placeholder = !editing && !hasSaved
    ? 'Chưa lưu'
    : (hasSaved && !usernameChanged ? 'Nhập mật khẩu mới' : 'Nhập mật khẩu FBM');

  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      note={showMask ? 'Đang giữ mật khẩu đã lưu trên Extension (không hiện lại).' : ''}
    >
      <div class="shin-row">
        <div class="shin-cell-fill">
          <input
            ref={inputRef}
            id={id}
            type={revealed && !showMask ? 'text' : 'password'}
            class="shin-input"
            autocomplete="new-password"
            readOnly={!editing}
            disabled={disabled}
            value={displayValue}
            placeholder={placeholder}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onInput={(e) => {
              const next = e.currentTarget.value;
              setTyped(next);
              if (onDirtyChange) onDirtyChange(next.length > 0);
            }}
          />
        </div>
        {editing && !showMask && (
          <div class="shin-cell-fit">
            <button
              type="button"
              class="shin-icon-btn"
              title={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              aria-label={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setRevealed((prev) => !prev)}
            >
              <Icon name={revealed ? 'eyeOff' : 'eye'} size={15} />
            </button>
          </div>
        )}
      </div>
    </Field>
  );
}
