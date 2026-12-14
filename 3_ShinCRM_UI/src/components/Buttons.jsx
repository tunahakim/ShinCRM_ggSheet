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
 * Luôn hiển thị mũi tên nhỏ để người dùng nhận ra nút có menu, giữ hành vi popup thống nhất.
 */
export function MenuButton({
  label,
  icon,
  items = [],
  iconOnly = false,
  compact = false,
  disabled = false,
  placement = 'bottom-end',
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
        <Icon name="chevronDown" size={12} />
      </button>

      <FloatingPopup
        anchorEl={btnRef.current}
        open={open}
        onClose={() => setOpen(false)}
        placement={placement}
        widthMode="content"
        role="menu"
      >
        {items.map((item) => {
          const isActive = item.toggle ? Boolean(item.checked) : Boolean(item.selected);
          const hasMeta = Boolean(item.meta);
          return (
            <button
              key={item.id || item.label}
              type="button"
              role={item.toggle ? 'menuitemcheckbox' : 'menuitem'}
              aria-checked={item.toggle ? (item.checked ? 'true' : 'false') : undefined}
              class={`shin-popup-item ${hasMeta ? 'has-meta' : ''} ${isActive ? 'is-selected' : ''}`.trim()}
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                if (onSelect) onSelect(item);
              }}
            >
              <span class="shin-popup-item-main">
                <span class="shin-popup-item-label">{item.label}</span>
                {hasMeta && <span class="shin-popup-item-meta">{item.meta}</span>}
              </span>
              {isActive && (
                <span class="shin-popup-check" aria-hidden="true">
                  <Icon name="check" size={13} />
                </span>
              )}
            </button>
          );
        })}
      </FloatingPopup>
    </>
  );
}
