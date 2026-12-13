import { useEffect, useRef } from 'preact/hooks';
import { computePosition, offset, flip, shift, size, autoUpdate } from '@floating-ui/dom';

/**
 * Công cụ định vị nổi duy nhất dùng @floating-ui/dom cho Tooltip ⓘ, Menu thả xuống và Combo.
 * Tự động lật hướng khi gần đáy và co bề rộng để không bao giờ tràn khỏi khung Sidebar 300px.
 */
export function FloatingPopup({
  anchorEl,
  open,
  onClose,
  placement = 'bottom-start',
  matchAnchorWidth = false,
  className = '',
  children
}) {
  const popupRef = useRef(null);

  useEffect(() => {
    if (!open || !anchorEl || !popupRef.current) return undefined;
    const floatingEl = popupRef.current;

    const update = () => {
      const middleware = [
        offset(4),
        flip({ padding: 6 }),
        shift({ padding: 6 })
      ];
      if (matchAnchorWidth) {
        middleware.push(size({
          padding: 6,
          apply({ rects, availableHeight }) {
            floatingEl.style.width = rects.reference.width + 'px';
            floatingEl.style.maxHeight = Math.min(220, Math.max(96, availableHeight)) + 'px';
          }
        }));
      }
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

    const onPointerDown = (event) => {
      if (floatingEl.contains(event.target) || anchorEl.contains(event.target)) return;
      if (onClose) onClose('outside');
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && onClose) {
        event.stopPropagation();
        onClose('escape');
      }
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      stopAuto();
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, anchorEl, placement, matchAnchorWidth, onClose]);

  if (!open || !anchorEl) return null;

  return (
    <div ref={popupRef} class={`shin-popup ${className}`.trim()}>
      {children}
    </div>
  );
}
