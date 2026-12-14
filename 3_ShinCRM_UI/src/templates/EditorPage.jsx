import { Card } from '../components/Card';
import { HintIcon } from '../components/HintIcon';

/**
 * Mẫu trang 4: Trang Biểu mẫu / Sửa (EditorPage).
 * Dùng cho 3 Form nhập liệu, các trang sửa Cài đặt lõi, các trang sửa Cài đặt FBM,
 * màn Tài khoản FBM và màn Giải xung đột. Thanh hành động chính [Hủy] [Lưu] gắn ở đáy AppShell.
 */
export function EditorPage({
  summaryBanner = null,
  errorSummary = [],
  groups = [],
  children
}) {
  return (
    <>
      {summaryBanner}

      {errorSummary.length > 0 && (
        <div class="shin-inline-error-banner" role="alert">
          <strong>Cần sửa {errorSummary.length} chỗ trước khi lưu:</strong>
          {errorSummary.map((line, idx) => (
            <span key={idx}>• {line}</span>
          ))}
        </div>
      )}

      {groups.map((group) => {
        if (group.bare) {
          return (
            <section key={group.id || group.title || 'bare'} class="shin-section-bare">
              {(group.title || group.hint || group.actions) && (
                <div class="shin-section-head">
                  <div class="shin-card-title-row">
                    {group.title && <h3 class="shin-card-title" title={group.title}>{group.title}</h3>}
                    <HintIcon text={group.hint} />
                  </div>
                  {group.actions && <div class="shin-card-actions">{group.actions}</div>}
                </div>
              )}
              {group.content}
            </section>
          );
        }

        return (
          <Card
            key={group.id || group.title || 'main'}
            title={group.title}
            hint={group.hint}
            tone={group.tone || 'default'}
            actions={group.actions}
            collapsible={group.collapsible}
            defaultOpen={group.defaultOpen}
            lockedOpen={group.lockedOpen}
          >
            <div class="shin-row-group">
              {group.content}
            </div>
          </Card>
        );
      })}

      {children}
    </>
  );
}
