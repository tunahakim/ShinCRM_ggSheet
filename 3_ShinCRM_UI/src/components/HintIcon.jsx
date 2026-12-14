import { useRef, useState } from 'preact/hooks';
import { FloatingPopup } from './FloatingPopup';
import { Icon } from './Icons';

/** Nút hướng dẫn (biểu tượng chữ i trong vòng tròn) dùng chung cho tiêu đề thẻ (Card) và nhãn trường nhập (Field). */
export function HintIcon({ text }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);

  if (!text) return null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        class="shin-hint-btn"
        aria-label="Hướng dẫn"
        aria-expanded={open ? 'true' : 'false'}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        <Icon name="info" size={14} />
      </button>
      <FloatingPopup
        anchorEl={btnRef.current}
        open={open}
        onClose={() => setOpen(false)}
        placement="bottom-start"
        widthMode="tooltip"
        className="shin-tooltip-box"
      >
        {text}
      </FloatingPopup>
    </>
  );
}
