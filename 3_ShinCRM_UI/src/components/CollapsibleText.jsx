import { useEffect, useRef, useState } from 'preact/hooks';

/**
 * Khối văn bản tự thu gọn theo số dòng (quy tắc Tài liệu 04 Phần 5).
 * Không tràn thì không hiện nút nào; đang thu gọn và tràn thì hiện "Xem thêm" ở cuối;
 * đang mở rộng thì bỏ cuộn nội bộ và hiện nút "Thu gọn" ở cả đầu và cuối khối.
 */
export function CollapsibleText({
  text = '',
  collapsedLines = 3,
  emptyText = '',
  className = ''
}) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const textRef = useRef(null);
  const expandedRef = useRef(false);
  expandedRef.current = expanded;

  const rawText = String(text || '');

  useEffect(() => {
    setExpanded(false);
  }, [rawText, collapsedLines]);

  useEffect(() => {
    const el = textRef.current;
    if (!el || !rawText || expanded) return undefined;

    const measure = () => {
      // Chỉ đo khi đang ở trạng thái thu gọn; tránh ResizeObserver ghi đè false lúc vừa bấm mở rộng.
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

  if (!rawText) {
    return emptyText ? <p class={`shin-collapse-empty ${className}`.trim()}>{emptyText}</p> : null;
  }

  return (
    <div class="shin-collapse-block">
      {expanded && overflows && (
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
