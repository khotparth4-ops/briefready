import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import {
  TBC,
  formatBrief,
  formatChecklist,
  formatFullReport,
} from "../../../shared/index.js";

const MULTILINE_KEYS = new Set(["deliverables", "pagesFeatures", "doneWhen", "outOfScope"]);

export default function BriefPanel({
  review,
  questionTone,
  onUpdateBriefField,
  onToggleChecklist,
  onEditChecklistText,
  onReorderChecklist,
  onAddChecklistEntry,
  onDeleteChecklistEntry,
  onLocateItem,
  onCopyText,
}) {
  const [copyFormat, setCopyFormat] = useState("markdown");
  const [newItemText, setNewItemText] = useState("");

  const brief = review?.brief || [];
  const checklist = review?.checklist || [];

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const clean = newItemText.trim();
    if (!clean) return;
    onAddChecklistEntry(clean);
    setNewItemText("");
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Copy toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E2DC] bg-white p-3.5 shadow-xs">
        <div
          className="inline-flex rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-0.5"
          role="group"
          aria-label="Copy output format"
        >
          <button
            type="button"
            onClick={() => setCopyFormat("markdown")}
            aria-pressed={copyFormat === "markdown"}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              copyFormat === "markdown"
                ? "bg-stone-900 text-white"
                : "text-stone-700 hover:text-stone-900"
            }`}
          >
            Markdown
          </button>
          <button
            type="button"
            onClick={() => setCopyFormat("whatsapp")}
            aria-pressed={copyFormat === "whatsapp"}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              copyFormat === "whatsapp"
                ? "bg-stone-900 text-white"
                : "text-stone-700 hover:text-stone-900"
            }`}
          >
            WhatsApp
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onCopyText(
                formatBrief(brief, copyFormat),
                `Brief (${copyFormat})`
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy Brief</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onCopyText(
                formatChecklist(checklist, copyFormat),
                `Checklist (${copyFormat})`
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy Checklist</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onCopyText(
                formatFullReport(review, {
                  format: copyFormat,
                  tone: questionTone,
                }),
                `Full report (${copyFormat})`
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy Everything</span>
          </button>
        </div>
      </div>

      {/* 10-field Editable Brief */}
      <section
        aria-labelledby="brief-fields-heading"
        className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3">
          <h3 id="brief-fields-heading" className="text-sm font-bold text-stone-900">
            Editable Project Brief
          </h3>
          <p className="mt-0.5 text-xs text-stone-600">
            Filled strictly from verified confirmed details. Anything not stated
            in the request defaults to “{TBC}”.
          </p>
        </div>

        <div className="flex flex-col gap-3.5">
          {brief.map((field) => {
            const isTbc = !field.value || field.value.trim() === TBC;
            const isMultiline = MULTILINE_KEYS.has(field.key);
            const firstItemId = field.fromItemIds?.[0];

            return (
              <div key={field.key} className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={`brief-field-${field.key}`}
                    className="text-xs font-bold text-stone-800"
                  >
                    {field.label}
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {field.provenance === "confirmed" && !isTbc && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>Confirmed quote</span>
                      </span>
                    )}
                    {field.provenance === "edited" && (
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                        edited by you
                      </span>
                    )}
                    {field.provenance === "user-added" && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        added by you, not from the client’s request
                      </span>
                    )}
                    {firstItemId && (
                      <button
                        type="button"
                        onClick={() => onLocateItem(firstItemId)}
                        className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                        aria-label={`Locate source quote for ${field.label}`}
                      >
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        <span>Quote</span>
                      </button>
                    )}
                  </div>
                </div>

                {isMultiline ? (
                  <textarea
                    id={`brief-field-${field.key}`}
                    rows={2}
                    value={field.value}
                    onChange={(e) =>
                      onUpdateBriefField(field.key, e.target.value)
                    }
                    className={`w-full resize-y rounded-lg border border-[#E5E2DC] px-3 py-2 text-sm leading-relaxed transition focus:border-stone-700 focus:bg-white ${
                      isTbc
                        ? "bg-[#F7F6F2]/70 italic text-stone-600"
                        : "bg-white text-stone-900"
                    }`}
                  />
                ) : (
                  <input
                    id={`brief-field-${field.key}`}
                    type="text"
                    value={field.value}
                    onChange={(e) =>
                      onUpdateBriefField(field.key, e.target.value)
                    }
                    className={`w-full rounded-lg border border-[#E5E2DC] px-3 py-2 text-sm transition focus:border-stone-700 focus:bg-white ${
                      isTbc
                        ? "bg-[#F7F6F2]/70 italic text-stone-600"
                        : "bg-white text-stone-900"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Deliverables Checklist */}
      <section
        aria-labelledby="deliverables-heading"
        className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 id="deliverables-heading" className="text-sm font-bold text-stone-900">
              Deliverables Checklist ({checklist.length})
            </h3>
            <p className="mt-0.5 text-xs text-stone-600">
              Only items backed by a verified quote show the Confirmed badge.
            </p>
          </div>
        </div>

        {checklist.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E5E2DC] bg-[#F7F6F2]/60 px-3 py-3 text-xs text-stone-600">
            No confirmed deliverables yet. Add one manually below or confirm a
            quoted item in the Review tab.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {checklist.map((entry, idx) => (
              <li
                key={entry.id}
                className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2]/50 p-2.5"
              >
                <input
                  id={`chk-done-${entry.id}`}
                  type="checkbox"
                  checked={Boolean(entry.done)}
                  onChange={() => onToggleChecklist(entry.id)}
                  className="h-4 w-4 shrink-0 rounded border-stone-400 accent-stone-900"
                  aria-label={`Mark "${entry.text}" complete`}
                />

                <div className="min-w-0 flex-1">
                  <label htmlFor={`chk-text-${entry.id}`} className="sr-only">
                    Deliverable item {idx + 1}
                  </label>
                  <input
                    id={`chk-text-${entry.id}`}
                    type="text"
                    value={entry.text}
                    onChange={(e) =>
                      onEditChecklistText(entry.id, e.target.value)
                    }
                    className={`w-full min-w-0 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm focus:border-stone-400 focus:bg-white ${
                      entry.done
                        ? "text-stone-600 line-through"
                        : "text-stone-900"
                    }`}
                  />
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 px-1.5">
                    {entry.verified ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>✓ Confirmed</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-stone-600">
                        Added by you (unquoted)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onReorderChecklist(idx, idx - 1)}
                    className="rounded p-1.5 text-stone-700 hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`Move "${entry.text}" up`}
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === checklist.length - 1}
                    onClick={() => onReorderChecklist(idx, idx + 1)}
                    className="rounded p-1.5 text-stone-700 hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`Move "${entry.text}" down`}
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteChecklistEntry(entry.id)}
                    className="rounded p-1.5 text-stone-600 hover:bg-rose-50 hover:text-rose-800"
                    aria-label={`Delete deliverable "${entry.text}"`}
                    title="Delete item"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Add manual deliverable */}
        <form onSubmit={handleAddSubmit} className="mt-3 flex flex-wrap gap-2">
          <label htmlFor="add-checklist-input" className="sr-only">
            Add a manual deliverable item
          </label>
          <input
            id="add-checklist-input"
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Add a deliverable item…"
            className="min-w-0 flex-1 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-600"
          />
          <button
            type="submit"
            disabled={!newItemText.trim()}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-900 bg-stone-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:border-stone-400 disabled:bg-stone-400"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>
      </section>
    </div>
  );
}
