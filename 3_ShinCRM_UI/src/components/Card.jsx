import { useState } from 'preact/hooks';
import { Icon } from './Icons';
import { HintIcon } from './HintIcon';

/**
 * Thẻ nội dung chuẩn (Card).
 * Hỗ trợ tiêu đề, hướng dẫn ⓘ, cụm hành động góc phải, chế độ thu gọn và khóa mở khi có ô lỗi bên trong.
 */
export function Card({
  title,
  hint,
  tone = 'default',
  actions = null,
  collapsible = false,
  defaultOpen = true,
  lockedOpen = false,
  children
}) {
  const [open, setOpen] = useState(defaultOpen);
  const isOpen = collapsible ? (lockedOpen || open) : true;
  const toneClass = tone === 'default' ? '' : `is-${tone}`;

  return (
    <section class={`shin-card ${toneClass}`.trim()}>
      {(title || actions || collapsible) && (
        <div class="shin-card-head">
          <div class="shin-card-title-row">
            {collapsible && (
              <button
                type="button"
                class="shin-icon-btn"
                disabled={lockedOpen}
                aria-expanded={isOpen ? 'true' : 'false'}
                title={lockedOpen ? 'Nhóm đang có ô lỗi nên tự giữ mở' : (isOpen ? 'Thu gọn' : 'Mở rộng')}
                onClick={() => !lockedOpen && setOpen((prev) => !prev)}
              >
                <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={14} />
              </button>
            )}
            {title && <h3 class="shin-card-title" title={title}>{title}</h3>}
            <HintIcon text={hint} />
          </div>
          {actions && <div class="shin-card-actions">{actions}</div>}
        </div>
      )}
      {isOpen && <div class="shin-card-body">{children}</div>}
    </section>
  );
}
