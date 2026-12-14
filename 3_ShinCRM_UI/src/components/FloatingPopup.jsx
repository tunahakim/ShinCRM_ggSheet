import { useEffect, useRef } from 'preact/hooks';
import { computePosition, offset, flip, shift, size, autoUpdate } from '@floating-ui/dom';

let popupIdCounter = 0;

/**
 * Công cụ định vị nổi duy nhất dùng @floating-ui/dom cho Tooltip, Menu, Select và Combo.
 * Giữ trọn hành vi của code cũ: chỉ một popup mở tại một thời điểm, tính chiều rộng theo
 * vùng hiển thị (content / anchor / region / tooltip), tự lật/cuộn và ẩn khi neo cuộn khuất.
 */
export function FloatingPopup({
  anchorEl,
  open,
  onClose,
  placement = 'bottom-start',
  widthMode = 'content',
  matchAnchorWidth = false,
  minWidth = 0,
  maxHeight = 220,
  boundary = null,
  role,
  className = '',
  children
}) {
  const popupRef = useRef(null);
  const idRef = useRef(++popupIdCounter);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const resolvedWidthMode = matchAnchorWidth ? 'anchor' : widthMode;

  useEffect(() => {
    if (!open || !anchorEl || !popupRef.current) return undefined;
    const floatingEl = popupRef.current;
    const myId = idRef.current;
    const bodyRegion = anchorEl.closest ? anchorEl.closest('.shin-body') : null;
    const shellRegion = anchorEl.closest ? anchorEl.closest('.shin-shell') : null;
    const boundaryEl = boundary || bodyRegion || shellRegion || undefined;

    // Đảm bảo tại một thời điểm chỉ có duy nhất một popup mở.
    document.dispatchEvent(new CustomEvent('shin:popup-open', { detail: { id: myId } }));

    const update = () => {
      const aRect = anchorEl.getBoundingClientRect();
      if (bodyRegion) {
        const bRect = bodyRegion.getBoundingClientRect();
        if (aRect.bottom <= bRect.top || aRect.top >= bRect.bottom) {
          floatingEl.style.visibility = 'hidden';
          return;
        }
      }
      floatingEl.style.visibility = 'visible';

      const boundaryWidth = boundaryEl
        ? boundaryEl.clientWidth
        : (typeof window !== 'undefined' ? window.innerWidth : 300);
      const maxWidth = Math.max(120, Math.round(boundaryWidth) - 8);
      const minW = Math.min(maxWidth, Math.max(Math.round(aRect.width), Number(minWidth) || 0));

      if (resolvedWidthMode === 'region') {
        floatingEl.style.width = maxWidth + 'px';
        floatingEl.style.minWidth = maxWidth + 'px';
        floatingEl.style.maxWidth = maxWidth + 'px';
      } else if (resolvedWidthMode === 'anchor') {
        const w = Math.min(maxWidth, Math.round(aRect.width));
        floatingEl.style.width = w + 'px';
        floatingEl.style.minWidth = w + 'px';
        floatingEl.style.maxWidth = maxWidth + 'px';
      } else if (resolvedWidthMode === 'tooltip') {
        floatingEl.style.width = 'max-content';
        floatingEl.style.minWidth = '0px';
        floatingEl.style.maxWidth = Math.min(260, maxWidth) + 'px';
      } else {
        floatingEl.style.width = 'max-content';
        floatingEl.style.minWidth = minW + 'px';
        floatingEl.style.maxWidth = maxWidth + 'px';
      }

      const middleware = [
        offset(4),
        flip({ boundary: boundaryEl, padding: 4 }),
        size({
          boundary: boundaryEl,
          padding: 4,
          apply({ availableHeight }) {
            const clamped = Math.min(maxHeight, Math.max(40, Math.floor(availableHeight)));
            floatingEl.style.maxHeight = clamped + 'px';
          }
        }),
        shift({ boundary: boundaryEl, padding: 4 })
      ];

      computePosition(anchorEl, floatingEl, {
        strategy: 'fixed',
        placement,
        middleware
      }).then(({ x, y }) => {
        floatingEl.style.left = Math.round(x) + 'px';
        floatingEl.style.top = Math.round(y) + 'px';
      });
    };

    const stopAuto = autoUpdate(anchorEl, floatingEl, update);

    const onOtherPopupOpen = (event) => {
      if (event.detail && event.detail.id !== myId && onCloseRef.current) {
        onCloseRef.current('other');
      }
    };
    const onPointerDown = (event) => {
      if (floatingEl.contains(event.target) || anchorEl.contains(event.target)) return;
      if (onCloseRef.current) onCloseRef.current('outside');
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && onCloseRef.current) {
        event.stopPropagation();
        onCloseRef.current('escape');
      }
    };

    document.addEventListener('shin:popup-open', onOtherPopupOpen);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      stopAuto();
      document.removeEventListener('shin:popup-open', onOtherPopupOpen);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, anchorEl, placement, resolvedWidthMode, minWidth, maxHeight, boundary]);

  if (!open || !anchorEl) return null;

  return (
    <div ref={popupRef} role={role} class={`shin-popup ${className}`.trim()}>
      {children}
    </div>
  );
}
