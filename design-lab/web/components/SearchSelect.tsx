'use client';

/**
 * Type-to-search picker for long lists (countries, states). Replaces the
 * native <select>, whose popup on some systems opens under the pointer and
 * picks an option as soon as the click is released.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';

export function SearchSelect({
  label, value, options, onChange, placeholder = 'Select', invalid, describedBy, autoComplete,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  autoComplete?: string;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const starts = options.filter((o) => o.toLowerCase().startsWith(q));
    const has = options.filter((o) => !o.toLowerCase().startsWith(q) && o.toLowerCase().includes(q));
    return [...starts, ...has];
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) close(); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const openList = () => {
    if (open) return;
    setQuery('');
    const at = Math.max(0, options.indexOf(value));
    setActive(at);
    setOpen(true);
  };
  const close = () => { setOpen(false); setQuery(''); };
  const pick = (v: string) => { onChange(v); close(); input.current?.focus(); };

  return (
    <div className="search-select" ref={wrap} data-open={open || undefined}>
      <input
        ref={input}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? `${id}-o-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete={autoComplete ?? 'off'}
        placeholder={value || placeholder}
        value={open ? query : value}
        onChange={(e) => { setQuery(e.target.value); setActive(0); if (!open) setOpen(true); }}
        onClick={openList}
        onFocus={openList}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) openList(); else setActive((i) => Math.min(shown.length - 1, i + 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
          else if (e.key === 'Enter') { if (open && shown[active]) { e.preventDefault(); pick(shown[active]); } }
          else if (e.key === 'Escape') { if (open) { e.preventDefault(); close(); } }
          else if (e.key === 'Tab') close();
        }}
      />
      <span className="search-select-chevron" aria-hidden="true" />
      {open ? (
        <ul ref={list} id={listId} role="listbox" aria-label={label} className="search-select-list">
          {shown.length ? shown.map((o, i) => (
            <li key={o} id={`${id}-o-${i}`} role="option" data-index={i} aria-selected={o === value}
              data-active={i === active || undefined}
              onPointerDown={(e) => e.preventDefault()}
              onPointerEnter={() => setActive(i)}
              onClick={() => pick(o)}>
              {o}
            </li>
          )) : <li className="search-select-empty" aria-disabled="true">No matches</li>}
        </ul>
      ) : null}
    </div>
  );
}
