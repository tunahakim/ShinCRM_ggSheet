import { useEffect, useState } from 'preact/hooks';
import { ActionButton } from './Buttons';

/**
 * Hộp thoại nổi duy nhất của Sidebar (quyết định chưa lưu, xung đột, bận, xác nhận, danh sách thông báo).
 * Đóng bằng nút ✕, bấm nền ngoài hoặc phím Esc luôn trả kết quả `cancel` để không bao giờ chạy nhầm hành động.
 */
export function Dialog({
  open,
  title,
  message,
  lines = [],
  details = [],
  actions = [],
  onResolve,
  children
}) {
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    setShowDetails(false);
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (onResolve) onResolve('cancel');
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onResolve]);

  if (!open) return null;

  return (
    <div
      class="shin-dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && onResolve) onResolve('cancel');
      }}
    >
      <div class="shin-dialog">
        <div class="shin-dialog-head">
          <h3 class="shin-dialog-title">{title}</h3>
          <ActionButton icon="close" iconOnly tooltip="Đóng" onClick={() => onResolve && onResolve('cancel')} />
        </div>

        <div class="shin-dialog-body">
          {message && <p style="margin:0">{message}</p>}
          {lines.map((line, i) => (
            <p key={i} style="margin:0;color:var(--shin-text-muted);font-size:12px">{line}</p>
          ))}
          {children}
          {details.length > 0 && (
            <div>
              <ActionButton
                label={showDetails ? 'Ẩn chi tiết' : 'Xem chi tiết'}
                variant="ghost"
                compact
                onClick={() => setShowDetails((prev) => !prev)}
              />
              {showDetails && (
                <div style="margin-top:6px;padding:8px;background:var(--shin-surface);border-radius:6px;font-size:11px;color:var(--shin-text-muted)">
                  {details.map((d, i) => <div key={i}>{d}</div>)}
                </div>
              )}
            </div>
          )}
        </div>

        {actions.length > 0 && (
          <div class="shin-dialog-actions">
            {actions.map((act) => (
              <ActionButton
                key={act.value}
                label={act.label}
                variant={act.variant || 'default'}
                onClick={() => onResolve && onResolve(act.value)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
