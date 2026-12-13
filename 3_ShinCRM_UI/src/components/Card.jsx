import { useState } from 'preact/hooks';
import { Icon } from './Icons';
import { HintIcon } from './HintIcon';

/**
 * Thẻ nội dung chuẩn (Card).
 * Khi collapsible=true, bấm vào bất kỳ vị trí nào trên hàng tiêu đề (không chỉ mũi tên) đều đóng/mở nhóm.
 * Hỗ trợ revealActionsOnHover để chỉ hiện nút góc phải khi rê chuột hoặc focus vào thẻ.
 */
export function Card({
  title,
  hint,
  tone = 'default',
  actions = null,
  revealActionsOnHover = false,
  collapsible = false,
  defaultOpen = true,
  lockedOpen = false,
  children
}) {
  const [open, setOpen] = useState(defaultOpen);
  const isOpen = collapsible ? (lockedOpen || open) : true;
  const canToggle = collapsible && !lockedOpen;
  const toneClass = tone === 'default' ? '' : `is-${tone}`;

  const toggleOpen = () => {
    if (canToggle) setOpen((prev) => !prev);
  };

  return (
    <section class={`shin-card ${toneClass}`.trim()}>
      {(title || actions || collapsible) && (
        <div
          class={`shin-card-head ${collapsible ? 'is-collapsible' : ''} ${lockedOpen ? 'is-locked' : ''}`.trim()}
          role={canToggle ? 'button' : undefined}
          tabIndex={canToggle ? 0 : undefined}
          aria-expanded={collapsible ? (isOpen ? 'true' : 'false') : undefined}
          title={lockedOpen ? 'Nhóm đang có ô lỗi nên tự giữ mở' : undefined}
          onClick={toggleOpen}
          onKeyDown={(e) => {
            if (canToggle && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              toggleOpen();
            }
          }}
        >
          <div class="shin-card-title-row">
            {collapsible && (
              <span class="shin-card-chevron" aria-hidden="true">
                <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={14} />
              </span>
            )}
            {title && <h3 class="shin-card-title" title={title}>{title}</h3>}
            {hint && (
              <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                <HintIcon text={hint} />
              </span>
            )}
          </div>
          {actions && (
            <div
              class={`shin-card-actions ${revealActionsOnHover ? 'shin-hover-actions' : ''}`.trim()}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {actions}
            </div>
          )}
        </div>
      )}
      {isOpen && <div class="shin-card-body">{children}</div>}
    </section>
  );
}
