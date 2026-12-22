'use client';

import { useEffect, useRef, useState } from 'react';
import { isISODate } from '@/lib/format';
import { toAsciiDigits } from '@/lib/phone';

/** "2026-12-21" → "21/12/2026" */
const toDMY = (iso: string) => (isISODate(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');

/** "21/12/2026", "21-12-26", "২১.১২.২০২৬" → "2026-12-21" (ভুল হলে null) */
function parseDMY(text: string): string | null {
  const m = /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{2}|\d{4})$/.exec(toAsciiDigits(text).trim());
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const iso = `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return isISODate(iso) ? iso : null;
}

type Props = {
  /** নিয়ন্ত্রিত ব্যবহার: ISO তারিখ */
  value?: string;
  onChange?: (iso: string) => void;
  /** GET ফর্মে: এই নামে লুকানো ঘরে ISO তারিখ যাবে */
  name?: string;
  defaultValue?: string;
  title?: string;
  className?: string;
};

/** সবসময় দিন/মাস/বছর দেখায়; 📅 বাটনে ক্যালেন্ডার খোলে */
export default function DateInput({ value, onChange, name, defaultValue = '', title, className = '' }: Props) {
  const controlled = value !== undefined;
  const [iso, setIso] = useState(controlled ? value : defaultValue);
  const [text, setText] = useState(toDMY(controlled ? value! : defaultValue));
  const picker = useRef<HTMLInputElement>(null);

  // বাইরে থেকে মান বদলালে (যেমন শেষ তারিখ নিজে বসলে) লেখাও বদলাবে
  useEffect(() => {
    if (controlled && value !== iso) {
      setIso(value!);
      setText(toDMY(value!));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function commit(next: string) {
    setIso(next);
    onChange?.(next);
  }

  function onType(t: string) {
    setText(t);
    const parsed = parseDMY(t);
    if (parsed) commit(parsed);
    else if (!t.trim()) commit('');
  }

  function openPicker() {
    const el = picker.current;
    if (!el) return;
    try {
      el.showPicker();
    } catch {
      el.focus();
      el.click();
    }
  }

  const invalid = text.trim() !== '' && !parseDMY(text);

  return (
    <div className={`input-group ${className}`} title={title}>
      <input
        type="text"
        inputMode="numeric"
        className={`form-control ${invalid ? 'is-invalid' : ''}`}
        placeholder="দিন/মাস/বছর"
        value={text}
        onChange={(e) => onType(e.target.value)}
        onBlur={() => setText(iso ? toDMY(iso) : '')}
      />
      <button type="button" className="btn btn-light border" onClick={openPicker} aria-label="ক্যালেন্ডার" tabIndex={-1}>
        📅
      </button>
      <input
        ref={picker}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={iso}
        onChange={(e) => {
          commit(e.target.value);
          setText(toDMY(e.target.value));
        }}
        style={{ position: 'absolute', right: 0, bottom: 0, width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
      />
      {name && <input type="hidden" name={name} value={iso} />}
    </div>
  );
}
