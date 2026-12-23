"use client";

import { Plus } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Label, Menu } from "../ui/ui";

const PARTS = /(\{\{[^{}]+\}\})/;

function pill(name: string) {
  const el = document.createElement("span");
  el.className = "data-pill";
  el.contentEditable = "false";
  el.dataset.token = name;
  el.textContent = name;
  return el;
}

const toNodes = (value: string): Node[] =>
  value
    .split(PARTS)
    .filter(Boolean)
    .map((part) => (PARTS.test(part) ? pill(part.slice(2, -2)) : document.createTextNode(part)));

/** Turn what is on screen back into text, with each pill written as {{Name}}. */
function toValue(root: Node): string {
  let out = "";
  root.childNodes.forEach((n) => {
    if (n instanceof HTMLElement && n.dataset.token) out += `{{${n.dataset.token}}}`;
    else if (n.nodeName === "BR") out += n === root.lastChild ? "" : "\n";
    else if (n.nodeName === "DIV") out += `${out ? "\n" : ""}${toValue(n)}`;
    else out += n.nodeType === Node.TEXT_NODE ? (n.nodeValue ?? "") : toValue(n);
  });
  return out;
}

/**
 * A text box where values from earlier steps appear as small grey pills.
 * It keeps its own contents, so give it a `key` when the step changes.
 */
export function TokenField({ label, value, tokens, multiline, onChange }: { label: string; value: string; tokens: string[]; multiline?: boolean; onChange: (v: string) => void }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const caret = useRef<Range | null>(null);
  const [initial] = useState(value);

  useEffect(() => {
    box.current?.replaceChildren(...toNodes(initial));
  }, [initial]);

  const emit = () => box.current && onChange(toValue(box.current));
  const remember = () => {
    const sel = window.getSelection();
    if (sel?.rangeCount && box.current?.contains(sel.getRangeAt(0).commonAncestorContainer)) caret.current = sel.getRangeAt(0).cloneRange();
  };

  const insert = (name: string) => {
    const el = box.current;
    if (!el) return;
    let range = caret.current;
    if (!range || !el.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
    }
    range.deleteContents();
    const space = document.createTextNode(" ");
    range.insertNode(space);
    range.insertNode(pill(name));
    const before = document.createRange();
    before.selectNodeContents(el);
    before.setEnd(range.startContainer, range.startOffset);
    // The pill ends up inside the range, so read what sits in front of it.
    if (/\S$/.test(before.toString())) range.insertNode(document.createTextNode(" "));
    range.setStartAfter(space);
    range.collapse(true);
    el.focus({ preventScroll: true });
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    caret.current = range.cloneRange();
    emit();
  };

  return (
    <div>
      <Label id={id}>{label}</Label>
      <div className="relative">
        <div
          ref={box}
          contentEditable="plaintext-only"
          suppressContentEditableWarning
          role="textbox"
          aria-multiline={multiline || undefined}
          aria-labelledby={id}
          tabIndex={0}
          onInput={emit}
          onBlur={remember}
          onKeyUp={remember}
          onPointerUp={remember}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !multiline) e.preventDefault();
          }}
          className={`field leading-6 break-words whitespace-pre-wrap ${multiline ? "max-h-56 min-h-24 overflow-y-auto" : "min-h-[42px] pr-10 touch:pr-12"}`}
        />
        {!multiline && tokens.length > 0 && (
          <div className="absolute top-1 right-1 touch:top-0 touch:right-0">
            <Menu label={`Insert data into ${label}`} trigger={<Plus className="size-4" />} items={tokens.map((t) => ({ label: t, onSelect: () => insert(t) }))} />
          </div>
        )}
      </div>
      {multiline && tokens.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-xs text-muted">Insert:</span>
          {tokens.map((t) => (
            <button key={t} type="button" aria-label={`Insert ${t} into ${label}`} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(t)} className="rounded border border-line-strong bg-soft px-2 py-1 text-xs font-medium text-ink-80 transition-colors touch:min-h-11 touch:min-w-11 hover:border-ink">
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
