import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { ActionButton } from '../components/Buttons';
import { HintIcon } from '../components/HintIcon';

/**
 * Mẫu trang 2: Trang Xem chi tiết (DetailPage).
 * Hỗ trợ khối thông tin chung khách hàng dạng nén (nút Sửa chỉ hiện khi rê chuột),
 * các thẻ chuẩn và mục trần (bare) dùng cho danh sách khối rời trên nền thân.
 */
export function DetailPage({
  customerBanner = null,
  summaryCard = null,
  sections = [],
  children
}) {
  return (
    <>
      {customerBanner && (
        <section class="shin-info-banner" aria-label="Thông tin khách hàng">
          <h3 class="shin-info-name">{customerBanner.title || '(chưa có tên)'}</h3>
          {(customerBanner.metaLines || []).filter((l) => l && l.text).map((line, idx) => (
            <p key={idx} class="shin-info-meta" title={line.tooltip || undefined}>
              {line.text}
            </p>
          ))}
          {((customerBanner.badges && customerBanner.badges.length > 0) || customerBanner.footerAction) && (
            <div class="shin-info-footer">
              <div class="shin-info-badges">
                {(customerBanner.badges || []).map((b, idx) => (
                  <Badge key={idx} label={b.label} tone={b.tone} />
                ))}
              </div>
              {customerBanner.footerAction && (
                <div class="shin-hover-actions" style="flex-shrink:0">
                  {customerBanner.footerAction}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {summaryCard && (
        <Card
          title={summaryCard.title}
          tone={summaryCard.tone || 'soft'}
          actions={summaryCard.actions}
        >
          {summaryCard.badges && summaryCard.badges.length > 0 && (
            <div class="shin-row" style="flex-wrap:wrap">
              {summaryCard.badges.map((b, idx) => (
                <Badge key={idx} label={b.label} tone={b.tone} />
              ))}
            </div>
          )}
          <div class="shin-kv">
            {(summaryCard.rows || []).map((r) => (
              <div key={r.label} class="shin-kv-line">
                <span class="shin-kv-label">{r.label}</span>
                <span class="shin-kv-val">{r.value}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {sections.map((sec) => {
        if (sec.bare) {
          return (
            <section key={sec.id || sec.title} class="shin-section-bare">
              <div class="shin-section-head">
                <div class="shin-card-title-row">
                  {sec.title && <h3 class="shin-card-title" title={sec.title}>{sec.title}</h3>}
                  <HintIcon text={sec.hint} />
                </div>
                {sec.actions && <div class="shin-card-actions">{sec.actions}</div>}
              </div>
              {sec.content}
            </section>
          );
        }

        return (
          <Card
            key={sec.id || sec.title}
            title={sec.title}
            hint={sec.hint}
            tone={sec.tone || 'default'}
            actions={sec.actions}
            revealActionsOnHover={sec.revealActionsOnHover}
            collapsible={sec.collapsible}
            defaultOpen={sec.defaultOpen}
          >
            {sec.note !== undefined ? (
              <div
                role={sec.onNoteClick ? 'button' : undefined}
                tabIndex={sec.onNoteClick ? 0 : undefined}
                style={sec.onNoteClick ? 'cursor:pointer' : undefined}
                onClick={sec.onNoteClick}
              >
                <p class={`shin-note-read ${sec.note ? '' : 'is-empty'}`}>
                  {sec.note || '(chưa có ghi chú)'}
                </p>
              </div>
            ) : sec.content}
          </Card>
        );
      })}

      {children}

      {!customerBanner && !summaryCard && !sections.length && !children && (
        <Card tone="soft">
          <p class="shin-status-desc" style="text-align:center">Chưa có dữ liệu để hiển thị.</p>
          <ActionButton label="Làm mới" icon="refresh" compact />
        </Card>
      )}
    </>
  );
}
