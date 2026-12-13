import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { UI_CONFIG } from '../config/uiConfig';

/**
 * Khối văn bản tự thu gọn theo số dòng (quy tắc Tài liệu 04 Phần 5).
 * Không tràn thì không hiện nút nào; đang thu gọn và tràn thì hiện "Xem thêm" ở cuối;
 * khi mở rộng chỉ hiện thêm nút "Thu gọn" ở đầu khối nếu chiều cao vượt ngưỡng `topCollapseMinHeight`.
 */
export function CollapsibleText({
  text = '',
  collapsedLines = 3,
  topCollapseMinHeight = UI_CONFIG.COLLAPSE_TOP_BUTTON_MIN_HEIGHT,
  emptyText = '',
  className = ''
}) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const [showTopCollapse, setShowTopCollapse] = useState(false);
  const textRef = useRef(null);
  const expandedRef = useRef(false);
  expandedRef.current = expanded;

  const rawText = String(text || '');

  useEffect(() => {
    setExpanded(false);
    setShowTopCollapse(false);
  }, [rawText, collapsedLines]);

  useEffect(() => {
    const el = textRef.current;
    if (!el || !rawText || expanded) return undefined;

    const measure = () => {
      if (expandedRef.current) return;
      setOverflows(el.scrollHeight > el.clientHeight + 1);
    };
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [rawText, collapsedLines, expanded]);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!expanded || !el) {
      setShowTopCollapse(false);
      return;
    }
    setShowTopCollapse(el.scrollHeight >= topCollapseMinHeight);
  }, [expanded, rawText, topCollapseMinHeight]);

  if (!rawText) {
    return emptyText ? <p class={`shin-collapse-empty ${className}`.trim()}>{emptyText}</p> : null;
  }

  return (
    <div class="shin-collapse-block">
      {expanded && overflows && showTopCollapse && (
        <button type="button" class="shin-collapse-btn" onClick={() => setExpanded(false)}>
          Thu gọn
        </button>
      )}
      <p
        ref={textRef}
        class={`shin-collapse-text ${!expanded ? 'is-clamped' : ''} ${className}`.trim()}
        style={!expanded ? { '-webkit-line-clamp': String(collapsedLines) } : undefined}
      >
        {rawText}
      </p>
      {overflows && (
        <button type="button" class="shin-collapse-btn" onClick={() => setExpanded((prev) => !prev)}>
          {expanded ? 'Thu gọn' : 'Xem thêm'}
        </button>
      )}
    </div>
  );
}
