import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  EllipsisVertical,
  Eye,
  EyeOff,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Settings,
  Table2,
  Trash2,
  TriangleAlert,
  Undo2,
  UserPlus,
  X,
  Zap
} from 'lucide-preact';

/**
 * Bảng ánh xạ biểu tượng chuẩn `lucide-preact` (Vite tự tree-shake khi đóng gói).
 * Toàn bộ biểu tượng dùng chung tỷ lệ nét và độ sắc nét ở cỡ 12-16px.
 */
const LUCIDE_ICONS = {
  search: Search,
  refresh: RotateCw,
  sync: ArrowLeftRight,
  more: EllipsisVertical,
  addUser: UserPlus,
  pencil: Pencil,
  plus: Plus,
  trash: Trash2,
  back: ChevronLeft,
  chevronRight: ChevronRight,
  chevronDown: ChevronDown,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  close: X,
  check: Check,
  bolt: Zap,
  table: Table2,
  undo: Undo2,
  rotateCcw: RotateCcw,
  eye: Eye,
  eyeOff: EyeOff,
  alert: TriangleAlert,
  settings: Settings,
  info: Info
};

/** Vẽ biểu tượng SVG chuẩn Lucide theo tên. Tên không tồn tại sẽ ném lỗi ngay để tránh nút rỗng. */
export function Icon({ name, size = 16, label }) {
  const IconComp = LUCIDE_ICONS[name];
  if (!IconComp) {
    throw new Error('Không có biểu tượng tên "' + name + '" trong bộ Icons.');
  }
  return (
    <IconComp
      size={size}
      strokeWidth={size <= 14 ? 2 : 1.85}
      aria-hidden={label ? undefined : 'true'}
      aria-label={label || undefined}
      style={{ flexShrink: 0, display: 'block' }}
    />
  );
}
