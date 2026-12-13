import { Badge } from '../components/Badge';
import { Icon } from '../components/Icons';

/**
 * Mẫu trang 3: Trang Danh mục (MenuListPage).
 * Dùng chung cho trang gốc Cài đặt lõi, trang Ngầm định và trang danh mục Cài đặt phiên FBM.
 */
export function MenuListPage({ intro = '', items = [] }) {
  return (
    <div class="shin-menu-list">
      {intro && <p class="shin-field-note">{intro}</p>}
      {items.map((item) => (
        <button
          key={item.id || item.title}
          type="button"
          class="shin-menu-item"
          disabled={item.disabled}
          onClick={() => item.onClick && item.onClick(item)}
        >
          <span class="shin-menu-item-body">
            <span class="shin-menu-item-title-row">
              <span>{item.title}</span>
              {item.badge && <Badge label={item.badge} tone={item.badgeTone || 'neutral'} />}
            </span>
            {item.summary && <span class="shin-menu-item-desc">{item.summary}</span>}
          </span>
          <Icon name="chevronRight" size={16} />
        </button>
      ))}
    </div>
  );
}
