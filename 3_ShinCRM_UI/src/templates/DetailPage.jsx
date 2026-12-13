import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { ActionButton } from '../components/Buttons';

/**
 * Mẫu trang 2: Trang Xem chi tiết (DetailPage).
 * Dùng cho màn Xem khách (thẻ khách + ghi chú chỉ đọc + lịch sử) và các tab xem chỉ đọc của Kết quả FBM.
 */
export function DetailPage({
  summaryCard = null,
  sections = [],
  children
}) {
  return (
    <>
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

      {sections.map((sec) => (
        <Card
          key={sec.id || sec.title}
          title={sec.title}
          hint={sec.hint}
          tone={sec.tone || 'default'}
          actions={sec.actions}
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
      ))}

      {children}

      {!summaryCard && !sections.length && !children && (
        <Card tone="soft">
          <p class="shin-status-desc" style="text-align:center">Chưa có dữ liệu để hiển thị.</p>
          <ActionButton label="Làm mới" icon="refresh" compact />
        </Card>
      )}
    </>
  );
}
