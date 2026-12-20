// The toolbar search: one field with a search glyph, filtering the list as you type. "/" focuses it from anywhere (the key
// table owns the key; the screen registers its focus function here), Esc clears it and leaves it (D-200: bare letters are
// dead while a field has focus, so typing "/" inside it writes a slash).
import { useEffect, useRef } from "react";
import { Icon, IconButton } from "@kit/components";
import { searchFocus } from "./session";

export function SearchField({ value, onChange, label, placeholder }: { value: string; onChange(value: string): void; label: string; placeholder: string }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    searchFocus.current = () => input.current?.focus();
    return () => {
      searchFocus.current = null;
    };
  }, []);
  return (
    <div className="searchfield" role="search">
      <Icon glyph="search" size="md" />
      <input
        ref={input}
        className="field"
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          // Esc goes up one layer: first the text, then the field (D-128).
          e.stopPropagation();
          if (value) onChange("");
          else input.current?.blur();
        }}
      />
      {value ? <IconButton glyph="close" label="Zoekopdracht wissen" size="md" className="searchfield-clear" onClick={() => { onChange(""); input.current?.focus(); }} /> : null}
    </div>
  );
}
