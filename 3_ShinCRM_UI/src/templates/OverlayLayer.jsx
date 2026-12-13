import { Dialog } from '../components/Dialog';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { ActionButton } from '../components/Buttons';

/**
 * Mẫu trang 6: Lớp đè chuẩn (OverlayLayer).
 * Dùng chung cho hai loại lớp đè: (a) Hộp thoại quyết định (Chưa lưu, Xung đột, Bận, Xác nhận)
 * và (b) Hộp danh sách Thông báo mở từ dòng báo đáy.
 */
export function OverlayLayer({
  mode = 'none',
  dialogProps = null,
  notices = [],
  onCloseNotices,
  onDismissNotice,
  onNoticeAction
}) {
  if (mode === 'dialog' && dialogProps) {
    return <Dialog open={true} {...dialogProps} />;
  }

  if (mode === 'notices') {
    const levelLabel = { error: 'Lỗi', warning: 'Cảnh báo', info: 'Thông tin', success: 'Hoàn tất' };
    const levelTone = { error: 'danger', warning: 'warning', info: 'info', success: 'success' };

    return (
      <Dialog
        open={true}
        title={`Thông báo (${notices.length})`}
        onResolve={() => onCloseNotices && onCloseNotices()}
        actions={[{ label: 'Đóng', value: 'cancel', variant: 'primary' }]}
      >
        {notices.length === 0 ? (
          <p class="shin-status-desc">Hiện không có thông báo nào.</p>
        ) : (
          notices.map((item) => (
            <Card
              key={item.key}
              title={item.title}
              tone={item.level === 'error' ? 'danger' : (item.level === 'warning' ? 'warning' : 'soft')}
              actions={(
                <div class="shin-row">
                  <Badge label={levelLabel[item.level] || 'Thông báo'} tone={levelTone[item.level] || 'neutral'} />
                  {item.dismissible !== false && (
                    <ActionButton
                      icon="close"
                      iconOnly
                      tooltip="Bỏ thông báo này"
                      onClick={() => onDismissNotice && onDismissNotice(item)}
                    />
                  )}
                </div>
              )}
            >
              {(item.lines || []).map((l, idx) => (
                <p key={idx} class="shin-status-desc">{l}</p>
              ))}
              {item.hint && <p class="shin-field-note">{item.hint}</p>}
              {item.actions && item.actions.length > 0 && (
                <div class="shin-row" style="flex-wrap:wrap">
                  {item.actions.map((act) => (
                    <ActionButton
                      key={act.label}
                      label={act.label}
                      variant="primary"
                      compact
                      onClick={() => onNoticeAction && onNoticeAction(act)}
                    />
                  ))}
                </div>
              )}
            </Card>
          ))
        )}
      </Dialog>
    );
  }

  return null;
}
