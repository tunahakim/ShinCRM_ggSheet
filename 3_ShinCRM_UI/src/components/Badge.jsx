/** Nhãn trạng thái nhỏ gọn (chip) dùng thống nhất theo 5 tông chuẩn. */
export function Badge({ label, tone = 'neutral' }) {
  if (!label) return null;
  return <span class={`shin-badge is-${tone}`}>{label}</span>;
}
