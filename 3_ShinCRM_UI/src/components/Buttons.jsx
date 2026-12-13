import { useRef, useState } from 'preact/hooks';
import { Icon } from './Icons';
import { FloatingPopup } from './FloatingPopup';

/**
 * Nút hành động bấm trực tiếp (ActionButton).
 * Bịt lỗi kiến trúc bằng cách từ chối mọi thuộc tính `menu` — nút có menu phải dùng MenuButton.
 */
export function ActionButton({
  label,
  icon,
  variant = 'default',
  compact = false,
  iconOnly = false,
  active = false,
  disabled = false,
  tooltip,
  onClick,
  menu,
  type = 'button'
}) {
  if (menu) {
    throw new Error('ActionButton không nhận menu; hãy dùng MenuButton để tránh nút vừa chạy hành động vừa mở menu.');
  }

  if (iconOnly) {
    return (
      <button
        type={type}
        class={`shin-icon-btn ${compact ? 'is-compact' : ''} ${active ? 'is-active' : ''}`.trim()}
        disabled={disabled}
        title={tooltip || label}
        aria-label={tooltip || label}
        onClick={onClick}
      >
        <Icon name={icon} size={compact ? 14 : 16} />
      </button>
    );
  }

  const variantClass = variant === 'primary'
    ? 'is-primary'
    : variant === 'danger'
      ? 'is-danger'
      : variant === 'ghost'
        ? 'is-ghost'
        : '';

  return (
    <button
      type={type}
      class={`shin-btn ${variantClass} ${compact ? 'is-compact' : ''}`.trim()}
      disabled={disabled}
      title={tooltip || undefined}
      onClick={onClick}
    >
      {icon && <Icon name={icon} size={compact ? 14 : 15} />}
      {label && <span>{label}</span>}
    </button>
  );
}

/**
 * Nút mở menu thả xuống (MenuButton).
 * Luôn hiển thị mũi tên nhỏ ▾ kể cả khi chỉ có biểu tượng để người dùng nhận ra nút có menu.
 */
export function MenuButton({
  label,
  icon,
  items = [],
  iconOnly = false,
  compact = false,
  disabled = false,
  tooltip,
  onSelect
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        class={iconOnly ? `shin-icon-btn ${open ? 'is-active' : ''}` : `shin-btn ${compact ? 'is-compact' : ''}`}
        disabled={disabled}
        title={tooltip || label}
        aria-label={tooltip || label}
        aria-expanded={open ? 'true' : 'false'}
        onClick={() => setOpen((prev) => !prev)}
      >
        {icon && <Icon name={icon} size={iconOnly ? 16 : 14} />}
        {!iconOnly && label && <span>{label}</span>}
        <Icon name="chevronDown" size={11} />
      </button>

      <FloatingPopup
        anchorEl={btnRef.current}
        open={open}
        onClose={() => setOpen(false)}
        placement="bottom-end"
      >
        {items.map((item) => {
          const mark = item.toggle
            ? (item.checked ? '✓' : '')
            : (item.selected ? '●' : '');
          return (
            <button
              key={item.id || item.label}
              type="button"
              class={`shin-popup-item ${item.selected || item.checked ? 'is-active' : ''}`}
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                if (onSelect) onSelect(item);
              }}
            >
              <span class="shin-popup-item-main">
                <span>{item.label}</span>
                {item.meta && <span class="shin-popup-item-meta">{item.meta}</span>}
              </span>
              {mark && <span style="font-size:11px;font-weight:700">{mark}</span>}
            </button>
          );
        })}
      </FloatingPopup>
    </>
  );
}
