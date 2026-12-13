import { Card } from '../components/Card';
import { ActionButton } from '../components/Buttons';

/**
 * Mẫu trang 5: Trang Trạng thái / Chặn (StatusPage).
 * Dùng cho màn vượt trần ngân sách ô, lỗi khởi động (bootError), chưa chọn khách và danh sách rỗng.
 */
export function StatusPage({
  tone = 'warning',
  title,
  description,
  table = null,
  hint = '',
  actions = []
}) {
  return (
    <div class="shin-status-page">
      <Card tone={tone}>
        <h3 class="shin-status-heading">{title}</h3>
        {description && <p class="shin-status-desc">{description}</p>}

        {table && table.rows && table.rows.length > 0 && (
          <table class="shin-table">
            <thead>
              <tr>
                {table.columns.map((col) => <th key={col}>{col}</th>)}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, cIdx) => <td key={cIdx}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {hint && <p class="shin-field-note">{hint}</p>}

        {actions.length > 0 && (
          <div class="shin-row" style="flex-wrap:wrap">
            {actions.map((act) => (
              <ActionButton
                key={act.label}
                label={act.label}
                icon={act.icon}
                variant={act.variant || 'default'}
                onClick={act.onClick}
              />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
