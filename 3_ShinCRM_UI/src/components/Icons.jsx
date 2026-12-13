/**
 * Bộ biểu tượng SVG nội tuyến dùng chung toàn bộ Sidebar.
 * Mỗi biểu tượng kích thước chuẩn 16x16 để thẳng hàng trên thanh công cụ và nút bấm.
 */
const ICON_PATHS = {
  search: 'M11 6a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-1.1 4.6 3.7 3.7-1.1 1.1-3.7-3.7',
  refresh: 'M13.5 8a5.5 5.5 0 1 1-1.6-3.9l1.6-1.6V7H9l1.8-1.8A4 4 0 1 0 12 8h1.5Z',
  sync: 'M3.5 6.5A5 5 0 0 1 12.2 4l1.3-1.3V6H10l1.2-1.2A3.5 3.5 0 0 0 5 6.5H3.5Zm9 3A5 5 0 0 1 3.8 12L2.5 13.3V10H6l-1.2 1.2A3.5 3.5 0 0 0 11 9.5h1.5Z',
  more: 'M4 8a1.25 1.25 0 1 1-2.5 0A1.25 1.25 0 0 1 4 8Zm5.25 0a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Zm5.25 0a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Z',
  addUser: 'M6 7.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 1.5c-2.7 0-5 1.3-5 3v1.5h8V12c0-.6.2-1.2.5-1.7A6.2 6.2 0 0 0 6 9Zm6.5 0v2h-2v1.5h2v2H14v-2h2V11h-2V9h-1.5Z',
  pencil: 'm11.8 2.2 2 2-8.2 8.2-2.6.6.6-2.6 8.2-8.2Zm-1 1-1.3 1.3 2 2 1.3-1.3-2-2Z',
  plus: 'M8 2.5v11M2.5 8h11',
  trash: 'M5.5 2.5h5l.5 1.5h3v1.5h-1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-8H2V4h3l.5-1.5ZM5 6v6h1.5V6H5Zm4.5 0v6H11V6H9.5Z',
  back: 'M10 3 5 8l5 5',
  chevronRight: 'M6 3.5 10.5 8 6 12.5',
  chevronDown: 'M3.5 6 8 10.5 12.5 6',
  close: 'M4 4l8 8M12 4l-8 8',
  check: 'M3 8.2 6.4 11.5 13 4.5',
  bolt: 'M9 1.5 3.5 9h4l-1 5.5L12.5 7h-4l.5-5.5Z',
  table: 'M2.5 3.5h11v9h-11v-9Zm1.5 3v4.5h3.2V6.5H4Zm4.7 0v4.5h3.3V6.5H8.7Z',
  undo: 'M5 5.5H2V2.5M2.3 5.3A5.2 5.2 0 1 1 3 11.8',
  eye: 'M1.5 8s2.4-4 6.5-4 6.5 4 6.5 4-2.4 4-6.5 4-6.5-4-6.5-4Zm6.5 2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  eyeOff: 'M2.5 2.5 13.5 13.5M6.3 6.3a2 2 0 0 0 2.7 2.7M4 4.8C2.4 6 1.5 8 1.5 8s2.4 4 6.5 4c1.3 0 2.4-.4 3.4-.9M7.2 4.1c.3 0 .5-.1.8-.1 4.1 0 6.5 4 6.5 4s-.7 1.2-2 2.3',
  alert: 'M8 2.2 14.2 13H1.8L8 2.2Zm-.7 4.3v3.2h1.4V6.5H7.3Zm0 4.3v1.3h1.4v-1.3H7.3Z'
};

/** Vẽ biểu tượng SVG nội tuyến theo tên. Tên không tồn tại sẽ ném lỗi ngay để tránh nút rỗng. */
export function Icon({ name, size = 16, label }) {
  const d = ICON_PATHS[name];
  if (!d) {
    throw new Error('Không có biểu tượng tên "' + name + '" trong bộ Icons.');
  }
  const strokeOnly = name === 'plus' || name === 'back' || name === 'chevronRight' || name === 'chevronDown' || name === 'close' || name === 'check' || name === 'undo' || name === 'eye' || name === 'eyeOff';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill={strokeOnly ? 'none' : 'currentColor'}
      stroke={strokeOnly ? 'currentColor' : 'none'}
      stroke-width={strokeOnly ? '1.6' : undefined}
      stroke-linecap={strokeOnly ? 'round' : undefined}
      stroke-linejoin={strokeOnly ? 'round' : undefined}
      aria-hidden={label ? undefined : 'true'}
      aria-label={label || undefined}
      style="flex-shrink:0;display:block"
    >
      <path d={d} />
    </svg>
  );
}
