import { ActionButton } from './Buttons';

/**
 * Thanh tiến trình mảnh và dải chữ trạng thái nằm sát đáy Header.
 * Ưu tiên hiển thị: việc bận có khóa > đếm ngược Hoàn tác xóa (có nút Hoàn tác) > việc bận chạy nền.
 */
export function StatusStrip({
  loading = false,
  busyLockText = '',
  undoDelete = null,
  backgroundText = '',
  onUndoDelete
}) {
  const showTrack = loading || Boolean(busyLockText) || Boolean(backgroundText);
  const mode = busyLockText
    ? 'busy'
    : (undoDelete ? 'undo' : (backgroundText ? 'busy' : ''));
  const text = busyLockText
    || (undoDelete ? `Đã xóa ${undoDelete.count} giao dịch — ${undoDelete.seconds} giây` : '')
    || backgroundText;

  return (
    <>
      <div class={`shin-progress-track ${showTrack ? 'is-active' : ''}`} aria-hidden="true">
        {showTrack && <div class="shin-progress-bar" />}
      </div>
      {mode && (
        <div class={`shin-status-strip is-${mode}`}>
          <p class="shin-status-text" title={text}>{text}</p>
          {undoDelete && (
            <ActionButton
              label="Hoàn tác"
              icon="undo"
              compact
              onClick={() => onUndoDelete && onUndoDelete()}
            />
          )}
        </div>
      )}
    </>
  );
}
