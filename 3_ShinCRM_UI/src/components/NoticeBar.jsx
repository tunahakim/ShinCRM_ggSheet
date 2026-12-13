import { ActionButton } from './Buttons';
import { Icon } from './Icons';

/**
 * Dòng thông báo đáy cố định của Sidebar (luôn hiện trên mọi màn kể cả đồng bộ FBM).
 * Hiển thị thông báo ưu tiên cao nhất kèm số đếm "+N", bấm vào dòng để mở Hộp danh sách Thông báo.
 */
export function NoticeBar({ notices = [], onOpenNotices, onAction }) {
  if (!notices.length) return null;
  const top = notices[0];
  const level = top.level || 'warning';
  const restCount = notices.length - 1;
  const quickAction = top.actions && top.actions[0];

  return (
    <div
      class={`shin-notice-bar is-${level}`}
      role="button"
      tabIndex={0}
      title="Bấm để xem toàn bộ thông báo"
      onClick={() => onOpenNotices && onOpenNotices()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (onOpenNotices) onOpenNotices();
        }
      }}
    >
      <Icon name="alert" size={14} />
      <span class="shin-notice-line">
        {top.title}{restCount > 0 ? ` · +${restCount}` : ''}
      </span>
      {quickAction && (
        <span onClick={(e) => e.stopPropagation()}>
          <ActionButton
            label={quickAction.label}
            compact
            onClick={() => onAction && onAction(quickAction)}
          />
        </span>
      )}
    </div>
  );
}
