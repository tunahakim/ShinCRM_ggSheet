import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { FloatingPopup } from './FloatingPopup';
import { Badge } from './Badge';
import { Icon } from './Icons';

/** Chuẩn hóa tiếng Việt không dấu để lọc danh sách theo chữ gõ tự nhiên. */
export function foldText(text) {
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
 * Giữ hành vi lọc từ code cũ: mở ô đã có giá trị khớp sẽ hiện toàn bộ danh sách với mục
 * hiện tại lên đầu, hỗ trợ lọc cả nhãn (dòng 1) lẫn mô tả (dòng 2), giữ an toàn bộ gõ IME.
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
  widthMode = 'content',
  hideCaret = false,
  getEmptyMessage,
  onSelect,
  onInputText,
  inputRef: externalRef
}) {
  const internalRef = useRef(null);
  const inputElRef = externalRef || internalRef;
  const itemRefs = useRef([]);
  const composingRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(null);
  const [filterMode, setFilterMode] = useState('open');
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedItem = items.find((it) => String(it.value) === String(value));
  const displayValue = selectedItem ? selectedItem.label : value;
  const inputValue = query !== null ? query : displayValue;

  const { visible, totalMatches } = useMemo(() => {
    const raw = query !== null ? query : '';
    const needle = foldText(raw);
    const isExactMatch = Boolean(needle) && items.some(
      (it) => foldText(it.label) === needle || foldText(it.value) === needle
    );

    const effectiveQuery = filterMode === 'open' && (!needle || isExactMatch) ? '' : needle;

    const matched = items.filter((it) => {
      if (!effectiveQuery) return true;
      const lbl = foldText(it.label);
      const meta = foldText(it.meta || '');
      const val = foldText(it.value || '');
      return lbl.includes(effectiveQuery) || meta.includes(effectiveQuery) || val.includes(effectiveQuery);
    });

    const ordered = matched.slice();
    if (needle) {
      const exactIdx = ordered.findIndex(
        (it) => foldText(it.label) === needle || foldText(it.value) === needle
      );
      if (exactIdx > 0) {
        const [hit] = ordered.splice(exactIdx, 1);
        ordered.unshift(hit);
      }
    }

    return { visible: ordered.slice(0, maxRows), totalMatches: ordered.length };
  }, [items, query, filterMode, maxRows]);

  useEffect(() => {
    if (open && itemRefs.current[activeIndex]) {
      itemRefs.current[activeIndex].scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex, visible.length]);

  const commitItem = (item) => {
    setOpen(false);
    setQuery(null);
    setFilterMode('open');
    if (onSelect) onSelect(item);
  };

  const handleKeyDown = (e) => {
    if (e.isComposing || composingRef.current || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setFilterMode('open');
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
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (visible[activeIndex]) commitItem(visible[activeIndex]);
    } else if (e.key === 'Tab' && open) {
      setOpen(false);
      if (!allowFreeText) setQuery(null);
      setFilterMode('open');
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setQuery(null);
      setFilterMode('open');
    }
  };

  const titleHint = selectedItem && selectedItem.meta
    ? `${selectedItem.label} — ${selectedItem.meta}`
    : undefined;

  return (
    <div class={`shin-combo ${hideCaret ? '' : 'has-caret'}`.trim()}>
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
        title={titleHint}
        disabled={disabled}
        readOnly={readOnly}
        autocomplete="off"
        spellcheck={false}
        onFocus={(e) => {
          if (readOnly || disabled) return;
          const target = e.currentTarget;
          setQuery(displayValue);
          setFilterMode('open');
          setActiveIndex(0);
          setOpen(true);
          setTimeout(() => {
            if (document.activeElement === target && target.select) {
              target.select();
            }
          }, 40);
        }}
        onBlur={() => {
          if (allowFreeText && query !== null && onInputText) {
            onInputText(query);
          }
          setTimeout(() => {
            setOpen(false);
            setQuery(null);
            setFilterMode('open');
          }, 150);
        }}
        onCompositionStart={() => {
          composingRef.current = true;
        }}
        onCompositionEnd={(e) => {
          composingRef.current = false;
          const next = e.currentTarget.value;
          setQuery(next);
          setFilterMode('search');
          setActiveIndex(0);
          setOpen(true);
          if (allowFreeText && onInputText) onInputText(next);
        }}
        onInput={(e) => {
          const next = e.currentTarget.value;
          setQuery(next);
          if (!composingRef.current) {
            setFilterMode('search');
            setActiveIndex(0);
            setOpen(true);
            if (allowFreeText && onInputText) onInputText(next);
          }
        }}
        onKeyDown={handleKeyDown}
      />

      {!hideCaret && (
        <span class="shin-combo-caret" aria-hidden="true">
          <Icon name="chevronDown" size={13} />
        </span>
      )}

      <FloatingPopup
        anchorEl={inputElRef.current}
        open={open && !readOnly && !disabled}
        onClose={() => {
          setOpen(false);
          setQuery(null);
          setFilterMode('open');
        }}
        placement="bottom-start"
        widthMode={widthMode}
        role="listbox"
      >
        {visible.length === 0 ? (
          <div class="shin-popup-hint">
            {(getEmptyMessage && getEmptyMessage(query !== null ? query : '')) || 'Không có kết quả khớp.'}
          </div>
        ) : (
          visible.map((item, idx) => {
            const hasMeta = Boolean(item.meta);
            const isSelected = String(item.value) === String(value);
            return (
              <button
                key={String(item.value) + ':' + idx}
                ref={(el) => { itemRefs.current[idx] = el; }}
                type="button"
                role="option"
                aria-selected={isSelected ? 'true' : 'false'}
                class={`shin-popup-item ${hasMeta ? 'has-meta' : ''} ${idx === activeIndex ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''} ${item.deleted ? 'is-deleted' : ''}`.trim()}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => commitItem(item)}
              >
                <span class="shin-popup-item-main">
                  <span class="shin-popup-item-label">{item.label}</span>
                  {hasMeta && <span class="shin-popup-item-meta">{item.meta}</span>}
                </span>
                {item.deleted && <Badge label="Đã xóa" tone="danger" />}
                {!item.deleted && isSelected && (
                  <span class="shin-popup-check" aria-hidden="true">
                    <Icon name="check" size={13} />
                  </span>
                )}
              </button>
            );
          })
        )}
        {totalMatches > visible.length && (
          <div class="shin-popup-hint is-more">
            Còn {totalMatches - visible.length} mục nữa — gõ thêm để thu hẹp.
          </div>
        )}
      </FloatingPopup>
    </div>
  );
}
