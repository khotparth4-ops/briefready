import { useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  Gauge,
  Grid2x2,
  Plus,
  Scale,
  X,
} from "lucide-react";
import {
  PROJECT_TYPE_LABELS,
  buildDecisionHeatmap,
  buildGapCards,
  checkDeadlineReality,
  computeClarityScore,
} from "../../../shared/index.js";

export default function InsightsPanel({
  review,
  holidays,
  onAddHoliday,
  onRemoveHoliday,
  onJumpToItem,
  onAddQuestion,
}) {
  const [holidayInput, setHolidayInput] = useState("");

  const existingQuestionSet = useMemo(
    () =>
      new Set(
        (review?.questions || []).map((q) =>
          String(q.text || "").trim().toLowerCase()
        )
      ),
    [review?.questions]
  );

  const clarity = useMemo(() => computeClarityScore(review), [review]);
  const heatmap = useMemo(() => buildDecisionHeatmap(review), [review]);
  const deadline = useMemo(
    () => checkDeadlineReality(review, holidays),
    [review, holidays]
  );
  const gapCards = useMemo(
    () => buildGapCards(review?.vagueTerms || []),
    [review?.vagueTerms]
  );

  const scoreColors =
    clarity.level === "confirmed"
      ? {
          badge: "border-emerald-300 bg-emerald-50 text-emerald-800",
          bar: "bg-emerald-600",
        }
      : clarity.level === "unclear"
      ? {
          badge: "border-amber-300 bg-amber-50 text-amber-900",
          bar: "bg-amber-600",
        }
      : {
          badge: "border-rose-300 bg-rose-50 text-rose-800",
          bar: "bg-rose-600",
        };

  const deadlineStyle =
    deadline.status === "healthy"
      ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
      : deadline.status === "tight"
      ? "border-rose-300 bg-rose-50/70 text-rose-900"
      : "border-amber-300 bg-amber-50/70 text-amber-900";

  const handleAddHoliday = (e) => {
    e.preventDefault();
    const clean = holidayInput.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
    onAddHoliday(clean);
    setHolidayInput("");
  };

  const handleAddGapQuestion = (card) => {
    onAddQuestion(card.question);
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* 1. Clarity Score */}
      <section
        aria-labelledby="clarity-score-heading"
        className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id="clarity-score-heading"
            className="flex items-center gap-1.5 text-sm font-bold text-stone-900"
          >
            <Gauge className="h-4 w-4 text-stone-700" aria-hidden="true" />
            <span>Clarity Score</span>
          </h3>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${scoreColors.badge}`}
          >
            <span>{clarity.score} / 100</span>
            <span>·</span>
            <span>{clarity.label}</span>
          </span>
        </div>

        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-stone-200"
          role="progressbar"
          aria-valuenow={clarity.score}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Request clarity score"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${scoreColors.bar}`}
            style={{ width: `${clarity.score}%` }}
          />
        </div>

        <ul className="mt-3 flex flex-col gap-1 text-xs text-stone-700">
          {clarity.reasons.map((r, idx) => (
            <li key={idx} className="leading-relaxed">
              • {r}
            </li>
          ))}
        </ul>
      </section>

      {/* 2. Clickable Decision Heatmap */}
      <section
        aria-labelledby="decision-heatmap-heading"
        className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3
            id="decision-heatmap-heading"
            className="flex items-center gap-1.5 text-sm font-bold text-stone-900"
          >
            <Grid2x2 className="h-4 w-4 text-stone-700" aria-hidden="true" />
            <span>
              Decision Heatmap (
              {PROJECT_TYPE_LABELS[review?.projectType] || "General"})
            </span>
          </h3>
          <span className="text-xs text-stone-600">
            Click a cell to jump to Review
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {heatmap.map((cell) => {
            const cls =
              cell.status === "confirmed"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                : cell.status === "unclear"
                ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                : cell.status === "out of scope"
                ? "border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100"
                : "border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100";
            const sym =
              cell.status === "confirmed"
                ? "✓"
                : cell.status === "unclear"
                ? "?"
                : cell.status === "out of scope"
                ? "–"
                : "!";

            return (
              <button
                key={cell.key}
                type="button"
                disabled={!cell.itemId}
                onClick={() => cell.itemId && onJumpToItem(cell.itemId)}
                className={`flex min-w-0 flex-col items-start gap-0.5 rounded-lg border px-2.5 py-2 text-left transition disabled:cursor-default ${cls}`}
                aria-label={`${cell.label}: ${cell.status}. ${
                  cell.itemId ? "Click to jump to review item." : ""
                }`}
              >
                <span className="truncate w-full text-xs font-bold">
                  {sym} {cell.label}
                </span>
                <span className="text-[11px] capitalize opacity-90">
                  {cell.status}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Mon-Sat Holiday Deadline Reality Check */}
      <section
        aria-labelledby="deadline-check-heading"
        className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5"
      >
        <h3
          id="deadline-check-heading"
          className="mb-3 flex items-center gap-1.5 text-sm font-bold text-stone-900"
        >
          <CalendarClock className="h-4 w-4 text-stone-700" aria-hidden="true" />
          <span>Deadline Reality Check (Mon–Sat)</span>
        </h3>

        <div className={`rounded-lg border p-3 ${deadlineStyle}`}>
          <p className="text-xs font-bold">{deadline.headline}</p>
          <p className="mt-1 text-xs leading-relaxed opacity-95">
            {deadline.detail}
          </p>
        </div>

        {/* Editable holiday dates */}
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-semibold text-stone-700">
            Excluded public holidays ({holidays.length}):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {holidays.map((dateStr) => (
              <span
                key={dateStr}
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#F7F6F2] px-2 py-0.5 text-xs font-medium text-stone-800"
              >
                <span>{dateStr}</span>
                <button
                  type="button"
                  onClick={() => onRemoveHoliday(dateStr)}
                  className="rounded p-0.5 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
                  aria-label={`Remove holiday ${dateStr}`}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={handleAddHoliday} className="mt-2.5 flex flex-wrap gap-2">
            <label htmlFor="holiday-date-input" className="sr-only">
              Add a holiday date to exclude
            </label>
            <input
              id="holiday-date-input"
              type="date"
              value={holidayInput}
              onChange={(e) => setHolidayInput(e.target.value)}
              className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs text-stone-900"
            />
            <button
              type="submit"
              disabled={!holidayInput}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add holiday</span>
            </button>
          </form>
        </div>
      </section>

      {/* 4. Expectation Gap Cards (Strictly Non-Factual, Excluded from Brief) */}
      <section
        aria-labelledby="gap-cards-heading"
        className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3
            id="gap-cards-heading"
            className="flex items-center gap-1.5 text-sm font-bold text-stone-900"
          >
            <Scale className="h-4 w-4 text-stone-700" aria-hidden="true" />
            <span>Expectation Gap Cards ({gapCards.length})</span>
          </h3>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
            Possible readings, not facts · Never added to Brief
          </span>
        </div>

        {gapCards.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E5E2DC] bg-[#F7F6F2]/60 px-3 py-3 text-xs text-stone-600">
            No vague words or brand comparisons detected in this request.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {gapCards.map((card) => {
              const isAdded = existingQuestionSet.has(
                card.question.trim().toLowerCase()
              );
              return (
                <article
                  key={card.id}
                  className="rounded-lg border border-[#E5E2DC] bg-[#F7F6F2]/60 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-stone-900">
                      Phrase: “{card.term}”
                    </p>
                    <span className="text-[11px] font-semibold text-amber-900">
                      {card.disclaimer}
                    </span>
                  </div>

                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-md border border-[#E5E2DC] bg-white p-2.5">
                      <p className="text-[11px] font-bold text-stone-700">
                        Client might mean:
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-stone-800">
                        {card.readingA}
                      </p>
                    </div>
                    <div className="rounded-md border border-[#E5E2DC] bg-white p-2.5">
                      <p className="text-[11px] font-bold text-stone-700">
                        You might assume:
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-stone-800">
                        {card.readingB}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 flex-1 text-xs text-stone-700">
                      <span className="font-semibold text-stone-900">
                        Ask:
                      </span>{" "}
                      {card.question}
                    </p>
                    <button
                      type="button"
                      disabled={isAdded}
                      onClick={() => handleAddGapQuestion(card)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-semibold text-stone-800 transition hover:bg-stone-100 disabled:border-emerald-300 disabled:bg-emerald-50 disabled:text-emerald-800"
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add to questions</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
