import { useMemo, useRef, useState } from 'preact/hooks';
import { FloatingPopup } from './FloatingPopup';
import { Badge } from './Badge';

/** Chuẩn hóa tiếng Việt không dấu để lọc danh sách theo chữ gõ tự nhiên. */
function foldText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/**
 * Ô chọn gõ-để-lọc dùng chung cho Tìm khách, Danh mục Category và Chọn cột.
 * Hỗ trợ đầy đủ phím mũi tên, Enter, Esc, không chặn bộ gõ tiếng Việt (IME).
 */
export function Combo({
  id,
  value = '',
  items = [],
  placeholder = '--Chọn--',
  maxRows = 20,
  allowFreeText = false,
  disabled = false,
  readOnly = false,
  onSelect,
  onInputText,
  inputRef: externalRef
}) {
  const internalRef = useRef(null);
  const inputElRef = externalRef || internalRef;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedItem = items.find((it) => it.value === value);
  const inputValue = query !== null ? query : (selectedItem ? selectedItem.label : value);

  const { visible, totalMatches } = useMemo(() => {
    const q = foldText(query !== null ? query : '');
    if (!q) {
      return { visible: items.slice(0, maxRows), totalMatches: items.length };
    }
    const exact = [];
    const partial = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const lbl = foldText(it.label);
      const meta = foldText(it.meta || '');
      const val = foldText(it.value || '');
      if (lbl === q || val === q) {
        exact.push(it);
      } else if (lbl.includes(q) || meta.includes(q) || val.includes(q)) {
        partial.push(it);
      }
    }
    const all = exact.concat(partial);
    return { visible: all.slice(0, maxRows), totalMatches: all.length };
  }, [items, query, maxRows]);

  const commitItem = (item) => {
    setOpen(false);
    setQuery(null);
    if (onSelect) onSelect(item);
  };

  const handleKeyDown = (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else if (visible.length) {
        setActiveIndex((prev) => (prev + 1) % visible.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open && visible.length) {
        setActiveIndex((prev) => (prev - 1 + visible.length) % visible.length);
      }
    } else if (e.key === 'Enter' && open && visible[activeIndex]) {
      e.preventDefault();
      commitItem(visible[activeIndex]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setQuery(null);
    }
  };

  return (
    <>
      <input
        ref={inputElRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open ? 'true' : 'false'}
        aria-autocomplete="list"
        class="shin-input"
        value={inputValue}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        autocomplete="off"
        spellcheck={false}
        onFocus={(e) => {
          if (readOnly || disabled) return;
          setQuery('');
          setActiveIndex(0);
          setOpen(true);
          e.currentTarget.select();
        }}
        onBlur={() => {
          if (allowFreeText && query !== null && onInputText) {
            onInputText(query);
          }
          setTimeout(() => setQuery(null), 120);
        }}
        onInput={(e) => {
          const next = e.currentTarget.value;
          setQuery(next);
          setActiveIndex(0);
          setOpen(true);
          if (allowFreeText && onInputText) onInputText(next);
        }}
        onKeyDown={handleKeyDown}
      />

      <FloatingPopup
        anchorEl={inputElRef.current}
        open={open && !readOnly && !disabled}
        onClose={() => {
          setOpen(false);
          setQuery(null);
        }}
        placement="bottom-start"
        matchAnchorWidth={true}
      >
        {visible.length === 0 ? (
          <div class="shin-popup-item-meta" style="padding:6px 8px">Không có kết quả khớp.</div>
        ) : (
          visible.map((item, idx) => (
            <button
              key={item.value + ':' + idx}
              type="button"
              class={`shin-popup-item ${idx === activeIndex ? 'is-active' : ''} ${item.deleted ? 'is-deleted' : ''}`.trim()}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => commitItem(item)}
            >
              <span class="shin-popup-item-main">
                <span>{item.label}</span>
                {item.meta && <span class="shin-popup-item-meta">{item.meta}</span>}
              </span>
              {item.deleted && <Badge label="Đã xóa" tone="danger" />}
              {!item.deleted && item.value === value && <span style="font-size:11px;font-weight:700">●</span>}
            </button>
          ))
        )}
        {totalMatches > visible.length && (
          <div class="shin-popup-item-meta" style="padding:4px 8px;border-top:1px solid var(--shin-border)">
            Còn {totalMatches - visible.length} mục nữa — gõ thêm để thu hẹp.
          </div>
        )}
      </FloatingPopup>
    </>
  );
}
