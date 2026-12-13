import { Badge } from './Badge';

/** Thanh tab ngang tối ưu cho bề rộng 300px, hỗ trợ đếm số hoặc chấm cảnh báo trên từng tab. */
export function Tabs({ tabs = [], activeKey, onChange }) {
  return (
    <div class="shin-tabs" role="tablist">
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive ? 'true' : 'false'}
            class={`shin-tab-btn ${isActive ? 'is-active' : ''}`}
            disabled={tab.disabled}
            onClick={() => onChange && onChange(tab.key)}
          >
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{tab.label}</span>
            {tab.badge ? <Badge label={String(tab.badge)} tone={tab.badgeTone || 'warning'} /> : null}
          </button>
        );
      })}
    </div>
  );
}
