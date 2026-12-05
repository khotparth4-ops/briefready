import { useState } from "react";
import { ChevronDown, ChevronUp, Copy, Plus, Trash2 } from "lucide-react";
import { formatQuestions } from "../../../shared/index.js";

const TONES = [
  { id: "friendly", label: "Friendly" },
  { id: "formal", label: "Formal" },
  { id: "hinglish", label: "Hinglish" },
];

const INITIAL_VISIBLE = 8;

function priorityBadge(p) {
  if (p === 1) {
    return {
      text: "P1 · Must ask",
      cls: "border-rose-300 bg-rose-50 text-rose-800",
    };
  }
  if (p === 2) {
    return {
      text: "P2 · Important",
      cls: "border-amber-300 bg-amber-50 text-amber-900",
    };
  }
  return {
    text: "P3 · Helpful",
    cls: "border-stone-300 bg-stone-100 text-stone-700",
  };
}

export default function QuestionsPanel({
  questions,
  tone,
  onChangeTone,
  onUpdateQuestion,
  onDeleteQuestion,
  onAddQuestion,
  onCopyText,
}) {
  const [copyFormat, setCopyFormat] = useState("whatsapp");
  const [showAll, setShowAll] = useState(false);
  const [newQuestion, setNewQuestion] = useState("");

  const list = Array.isArray(questions) ? questions : [];
  const visibleQuestions = showAll ? list : list.slice(0, INITIAL_VISIBLE);
  const hiddenCount = Math.max(0, list.length - INITIAL_VISIBLE);

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const clean = newQuestion.trim();
    if (!clean) return;
    onAddQuestion(clean);
    setNewQuestion("");
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Tone + Copy toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E2DC] bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-700">Tone:</span>
          <div
            className="inline-flex rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-0.5"
            role="group"
            aria-label="Client question tone"
          >
            {TONES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTone(t.id)}
                aria-pressed={tone === t.id}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  tone === t.id
                    ? "bg-stone-900 text-white"
                    : "text-stone-700 hover:text-stone-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            className="inline-flex rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-0.5"
            role="group"
            aria-label="Questions copy format"
          >
            <button
              type="button"
              onClick={() => setCopyFormat("markdown")}
              aria-pressed={copyFormat === "markdown"}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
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
              className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                copyFormat === "whatsapp"
                  ? "bg-stone-900 text-white"
                  : "text-stone-700 hover:text-stone-900"
              }`}
            >
              WhatsApp
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onCopyText(
                formatQuestions(list, { tone, format: copyFormat }),
                `Client questions (${tone}, ${copyFormat})`
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy Questions</span>
          </button>
        </div>
      </div>

      {/* Prioritized Questions List */}
      <section
        aria-labelledby="questions-list-heading"
        className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 id="questions-list-heading" className="text-sm font-bold text-stone-900">
              Questions to Ask the Client ({list.length})
            </h3>
            <p className="mt-0.5 text-xs text-stone-600">
              Sorted by priority. Edit any wording or remove what you already know.
            </p>
          </div>
        </div>

        {list.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E5E2DC] bg-[#F7F6F2]/60 px-3 py-3 text-xs text-stone-600">
            No open questions! You can add a custom question below if needed.
          </p>
        ) : (
          <ol className="flex flex-col gap-2.5">
            {visibleQuestions.map((q, idx) => {
              const badge = priorityBadge(q.priority);
              return (
                <li
                  key={q.id}
                  className="flex min-w-0 flex-col gap-2 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2]/50 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stone-900 text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteQuestion(q.id)}
                      className="rounded p-1 text-stone-600 hover:bg-rose-50 hover:text-rose-800"
                      aria-label={`Remove question ${idx + 1}`}
                      title="Remove question"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <label htmlFor={`question-input-${q.id}`} className="sr-only">
                    Question {idx + 1}
                  </label>
                  <input
                    id={`question-input-${q.id}`}
                    type="text"
                    value={q.text}
                    onChange={(e) => onUpdateQuestion(q.id, e.target.value)}
                    className="w-full min-w-0 rounded-md border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-sm text-stone-900 focus:border-stone-700"
                  />
                </li>
              );
            })}
          </ol>
        )}

        {/* Top-8 + More questions toggle */}
        {hiddenCount > 0 && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              aria-expanded={showAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-200/70"
            >
              {showAll ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Show top {INITIAL_VISIBLE}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>More questions (+{hiddenCount})</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Add custom question */}
        <form onSubmit={handleAddSubmit} className="mt-4 flex flex-wrap gap-2 border-t border-[#E5E2DC] pt-3">
          <label htmlFor="add-question-input" className="sr-only">
            Add a custom client question
          </label>
          <input
            id="add-question-input"
            type="text"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="Add a custom question for the client…"
            className="min-w-0 flex-1 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-600"
          />
          <button
            type="submit"
            disabled={!newQuestion.trim()}
            className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-400"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>
      </section>

      {/* Formatted Message Preview */}
      {list.length > 0 && (
        <section
          aria-labelledby="questions-preview-heading"
          className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs"
        >
          <h3
            id="questions-preview-heading"
            className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-700"
          >
            Message Preview ({tone} · {copyFormat})
          </h3>
          <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-3 font-sans text-xs leading-relaxed text-stone-800">
            {formatQuestions(list, { tone, format: copyFormat })}
          </pre>
        </section>
      )}
    </div>
  );
}
