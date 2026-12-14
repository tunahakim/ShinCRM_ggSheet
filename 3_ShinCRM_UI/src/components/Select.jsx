import { useEffect, useRef, useState } from 'preact/hooks';
import { FloatingPopup } from './FloatingPopup';
import { Icon } from './Icons';

/**
 * Điều khiển chọn một giá trị (Select) thay thế hoàn toàn `<select>` gốc của trình duyệt.
 * Chữ luôn nằm chính giữa theo chiều dọc, mở popup nổi đồng bộ hành vi 1 dòng hoặc 2 dòng
 * và hỗ trợ điều hướng bàn phím đầy đủ.
 */
export function Select({
  id,
  value = '',
  options = [],
  placeholder = '--Chọn--',
  disabled = false,
  widthMode = 'content',
  ariaLabel,
  onChange
}) {
  const btnRef = useRef(null);
  const itemRefs = useRef([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedIndex = options.findIndex((o) => String(o.value) === String(value));
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

  useEffect(() => {
    if (open && itemRefs.current[activeIndex]) {
      itemRefs.current[activeIndex].scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  const openList = () => {
    if (disabled || !options.length) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const commit = (opt) => {
    setOpen(false);
    if (opt && !opt.disabled && onChange) {
      onChange(opt.value, opt);
    }
    if (btnRef.current) btnRef.current.focus();
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openList();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (options.length) setActiveIndex((prev) => (prev + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (options.length) setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (options[activeIndex]) commit(options[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      if (btnRef.current) btnRef.current.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <>
      <button
        ref={btnRef}
        id={id}
        type="button"
        class={`shin-select-trigger ${open ? 'is-open' : ''}`.trim()}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open ? 'true' : 'false'}
        aria-label={ariaLabel}
        title={selected ? (selected.meta ? `${selected.label} — ${selected.meta}` : selected.label) : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
      >
        <span class={`shin-select-label ${!selected ? 'is-placeholder' : ''}`.trim()}>
          {selected ? selected.label : placeholder}
        </span>
        <span class="shin-select-caret" aria-hidden="true">
          <Icon name="chevronDown" size={13} />
        </span>
      </button>

      <FloatingPopup
        anchorEl={btnRef.current}
        open={open && !disabled}
        onClose={() => setOpen(false)}
        placement="bottom-start"
        widthMode={widthMode}
        role="listbox"
      >
        {options.map((opt, idx) => {
          const isSelected = String(opt.value) === String(value);
          const isActive = idx === activeIndex;
          const hasMeta = Boolean(opt.meta);
          return (
            <button
              key={String(opt.value) + ':' + idx}
              ref={(el) => { itemRefs.current[idx] = el; }}
              type="button"
              role="option"
              aria-selected={isSelected ? 'true' : 'false'}
              disabled={opt.disabled}
              class={`shin-popup-item ${hasMeta ? 'has-meta' : ''} ${isActive ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''}`.trim()}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => commit(opt)}
            >
              <span class="shin-popup-item-main">
                <span class="shin-popup-item-label">{opt.label}</span>
                {hasMeta && <span class="shin-popup-item-meta">{opt.meta}</span>}
              </span>
              {isSelected && (
                <span class="shin-popup-check" aria-hidden="true">
                  <Icon name="check" size={13} />
                </span>
              )}
            </button>
          );
        })}
      </FloatingPopup>
    </>
  );
}
