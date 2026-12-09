import { useEffect, useMemo, useRef, useState } from "react";
import type { Module } from "../content/types";
import { stepLabel } from "../content/label";
import { useT } from "../lib/i18n";
import { markParts, searchCourse } from "../lib/search";
import Icon from "./Icon";

interface Props {
  modules: Module[];
  onSelect: (stepId: string) => void;
  onClose: () => void;
}

function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {markParts(text, query).map((p, i) =>
        p.hit ? (
          <mark key={i} className="rounded bg-[var(--brand-50)] px-0.5 font-bold text-[var(--brand)]">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

// Search the whole course: type words, pick a result, and the course jumps to that step.
export default function SearchDialog({ modules, onSelect, onClose }: Props) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const hits = useMemo(() => searchCourse(modules, query), [modules, query]);

  useEffect(() => input.current?.focus(), []);
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && hits[active]) {
      onSelect(hits[active].stepId);
    }
  }

  return (
    <div className="dialog-backdrop fixed inset-0 z-50 flex items-start justify-center bg-slate-900/55 p-3 pt-[8vh] backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t("search")} onClick={(e) => e.stopPropagation()} className="dialog-panel flex max-h-[80dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b border-[var(--line)] px-4 py-3">
          <Icon name="search" className="h-5 w-5 shrink-0 text-[var(--brand)]" />
          <input
            ref={input}
            type="text"
            role="searchbox"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t("searchPlaceholder")}
            aria-label={t("search")}
            aria-controls="search-results"
            className="min-w-0 flex-1 bg-transparent py-1 text-base text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)]"
          />
          <button type="button" onClick={onClose} aria-label={t("close")} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--ink-3)] hover:bg-[var(--brand-50)]">
            <Icon name="x" />
          </button>
        </div>
        <div id="search-results" className="overflow-y-auto p-2" aria-live="polite">
          {query.trim().length < 2 ? (
            <p className="px-3 py-6 text-center text-sm text-[var(--ink-3)]">{t("searchHint")}</p>
          ) : hits.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[var(--ink-3)]">{t("searchNone")}</p>
          ) : (
            <ul role="listbox" aria-label={t("search")}>
              {hits.map((h, i) => (
                <li key={h.stepId} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => onSelect(h.stepId)}
                    className={`w-full rounded-2xl px-3 py-2.5 text-start transition-colors ${i === active ? "bg-[var(--brand-50)]" : "hover:bg-[var(--brand-50)]"}`}
                  >
                    <span className="block text-xs font-semibold text-[var(--ink-3)]">
                      {t("topic")} {Number(h.moduleId) + 1}: {h.moduleTitle}
                    </span>
                    <span className="block font-bold text-[var(--ink)]">
                      {t("step")} {stepLabel(h.stepId)}: <Marked text={h.stepTitle} query={query} />
                    </span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-[var(--ink-2)]">
                      <Marked text={h.snippet} query={query} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
