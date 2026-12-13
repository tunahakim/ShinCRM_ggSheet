import { useRef, useState } from 'preact/hooks';
import { FloatingPopup } from './FloatingPopup';

/** Nút hướng dẫn ⓘ dùng chung cho cả tiêu đề thẻ (Card) và nhãn trường nhập (Field). */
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
        ⓘ
      </button>
      <FloatingPopup
        anchorEl={btnRef.current}
        open={open}
        onClose={() => setOpen(false)}
        placement="bottom-start"
        className="shin-tooltip-box"
      >
        {text}
      </FloatingPopup>
    </>
  );
}
