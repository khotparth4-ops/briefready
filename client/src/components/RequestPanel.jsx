import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Flag,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { SAMPLE_REQUESTS } from "../../../shared/index.js";

const MAX_CHARS = 5000;

/**
 * Builds non-overlapping character segments across `original` so every character
 * is rendered verbatim in order with the highest-priority highlight annotation.
 * Priority: redFlag (4) > confirmed (3) > unclear (2) > vagueTerm (1).
 */
function buildAnnotatedSegments(original, items, vagueTerms, redFlags) {
  if (!original) return [];
  const len = original.length;

  /** @type {Array<{ start: number, end: number, kind: string, priority: number, itemId?: string, redFlagId?: string, tooltip: string, isRedFlag?: boolean }>} */
  const spans = [];

  for (const vt of vagueTerms || []) {
    if (
      typeof vt.start === "number" &&
      typeof vt.end === "number" &&
      vt.start >= 0 &&
      vt.end > vt.start &&
      vt.end <= len
    ) {
      spans.push({
        start: vt.start,
        end: vt.end,
        kind: "vague",
        priority: 1,
        // Repeats of a word share one review row, so every copy links to it.
        itemId: (items || []).find(
          (i) => i.status === "unclear" && i.quote?.text.toLowerCase() === vt.term.toLowerCase()
        )?.id,
        tooltip: `Vague term "${vt.term}": ${vt.why}`,
      });
    }
  }

  for (const item of items || []) {
    if (
      item.verified &&
      item.quote &&
      typeof item.quote.start === "number" &&
      typeof item.quote.end === "number" &&
      item.quote.start >= 0 &&
      item.quote.end > item.quote.start &&
      item.quote.end <= len
    ) {
      if (item.status === "unclear") {
        spans.push({
          start: item.quote.start,
          end: item.quote.end,
          kind: "unclear",
          priority: 2,
          itemId: item.id,
          tooltip: `Unclear: ${item.summary}${item.reason ? ` — ${item.reason}` : ""}`,
        });
        const cq = item.conflictQuote;
        if (cq && cq.start >= 0 && cq.end > cq.start && cq.end <= len) {
          spans.push({ ...spans[spans.length - 1], start: cq.start, end: cq.end });
        }
      } else if (item.status === "confirmed") {
        spans.push({
          start: item.quote.start,
          end: item.quote.end,
          kind: "confirmed",
          priority: 3,
          itemId: item.id,
          tooltip: `Confirmed: ${item.summary}`,
        });
      }
    }
  }

  for (const rf of redFlags || []) {
    if (
      typeof rf.start === "number" &&
      typeof rf.end === "number" &&
      rf.start >= 0 &&
      rf.end > rf.start &&
      rf.end <= len
    ) {
      spans.push({
        start: rf.start,
        end: rf.end,
        kind: "redflag",
        priority: 4,
        redFlagId: rf.id,
        isRedFlag: true,
        tooltip: `Red flag (${rf.label}): ${rf.risk}`,
      });
    }
  }

  if (spans.length === 0) {
    return [{ start: 0, end: len, text: original, span: null }];
  }

  // Collect all unique boundary points
  const pointSet = new Set([0, len]);
  for (const s of spans) {
    pointSet.add(s.start);
    pointSet.add(s.end);
  }
  const points = Array.from(pointSet).sort((a, b) => a - b);

  const segments = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const segStart = points[i];
    const segEnd = points[i + 1];
    if (segEnd <= segStart) continue;

    // Pick highest-priority covering span while preserving all covered itemIds
    let best = null;
    const coveredItemIds = [];
    for (const s of spans) {
      if (s.start <= segStart && s.end >= segEnd) {
        if (s.itemId && !coveredItemIds.includes(s.itemId)) {
          coveredItemIds.push(s.itemId);
        }
        if (!best || s.priority > best.priority) {
          best = s;
        }
      }
    }

    segments.push({
      start: segStart,
      end: segEnd,
      text: original.slice(segStart, segEnd),
      span: best,
      itemIds: coveredItemIds,
      isStartOfSpan: best ? best.start === segStart : false,
    });
  }

  return segments;
}

export default function RequestPanel({
  requestText,
  onChangeText,
  onSelectSample,
  maskPii,
  onToggleMaskPii,
  rulesOnly,
  onToggleRulesOnly,
  isLoading,
  loadingStep,
  error,
  onAnalyze,
  onCancel,
  onClearText,
  review,
  selectedItemId,
  locateRequestNonce,
  onSelectHighlight,
  onSelectRedFlag,
}) {
  const annotatedRef = useRef(null);
  const [activeVagueTip, setActiveVagueTip] = useState("");
  const charCount = requestText.length;
  const isOverLimit = charCount > MAX_CHARS;

  useEffect(() => {
    setActiveVagueTip("");
  }, [review]);

  const segments = useMemo(() => {
    if (!review) return [];
    return buildAnnotatedSegments(
      review.original,
      review.items,
      review.vagueTerms,
      review.redFlags
    );
  }, [review]);

  // Scroll & pulse the matching highlight only when explicitly located from Review/Brief
  useEffect(() => {
    if (!selectedItemId || !locateRequestNonce || !annotatedRef.current) return;
    const escaped =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(selectedItemId)
        : selectedItemId.replace(/"/g, '\\"');
    const el = annotatedRef.current.querySelector(
      `[data-item-id="${escaped}"], [data-item-ids~="${escaped}"]`
    );
    if (!el) return;

    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("hl-pulse");
    // Force reflow so pulse restarts cleanly on repeated clicks
    void el.offsetWidth;
    el.classList.add("hl-pulse");
  }, [selectedItemId, locateRequestNonce]);

  const handleMarkKeyDown = (e, span) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (span.redFlagId) {
        onSelectRedFlag?.(span.redFlagId);
      } else if (span.itemId) {
        onSelectHighlight?.(span.itemId);
      }
    }
  };

  return (
    <section
      aria-labelledby="request-panel-heading"
      className="flex min-w-0 flex-col gap-4"
    >
      {/* Input Card */}
      <div className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="request-panel-heading"
            className="text-sm font-bold text-stone-900"
          >
            Original Client Request
          </h2>
          <span
            className={`text-xs font-medium ${
              isOverLimit ? "text-rose-800 font-semibold" : "text-stone-600"
            }`}
          >
            {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars (max 5,000)
          </span>
        </div>

        <label htmlFor="request-input" className="sr-only">
          Paste client WhatsApp message or email
        </label>
        <textarea
          id="request-input"
          rows={6}
          value={requestText}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder="Paste a messy WhatsApp message or client email (English, Hindi, or Hinglish)…"
          className="w-full resize-y rounded-lg border border-[#E5E2DC] bg-[#F7F6F2]/60 p-3 text-sm leading-relaxed text-stone-900 placeholder:text-stone-600 focus:border-stone-700 focus:bg-white"
          aria-describedby="request-privacy-note"
        />

        {/* Sample requests */}
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-semibold text-stone-700">
            Try a sample request:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample)}
                title={sample.description}
                className="rounded-md border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1 text-xs font-medium text-stone-800 transition hover:border-stone-400 hover:bg-stone-200/70"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Options */}
        <div className="mt-4 flex flex-col gap-2 border-t border-[#E5E2DC] pt-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label
              htmlFor="pii-toggle"
              className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-800"
            >
              <input
                id="pii-toggle"
                type="checkbox"
                checked={maskPii}
                onChange={(e) => onToggleMaskPii(e.target.checked)}
                className="h-4 w-4 rounded border-stone-400 accent-stone-900"
              />
              <span>Mask emails &amp; phone numbers before AI</span>
            </label>

            <label
              htmlFor="rules-only-toggle"
              className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-800"
            >
              <input
                id="rules-only-toggle"
                type="checkbox"
                checked={rulesOnly}
                onChange={(e) => onToggleRulesOnly(e.target.checked)}
                className="h-4 w-4 rounded border-stone-400 accent-stone-900"
              />
              <span>Rules-only (offline, no AI)</span>
            </label>
          </div>

          <p
            id="request-privacy-note"
            className="flex items-start gap-1.5 text-xs text-stone-600"
          >
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-600" aria-hidden="true" />
            <span>
              {rulesOnly
                ? "Draft saved only on this device. Rules-only mode runs locally and never sends text to an AI service."
                : "Draft saved only on this device. Request text is sent to Google Gemini only to analyze it and is never logged on our server."}
            </span>
          </p>
        </div>

        {/* Validation error / over-limit alert */}
        {(error || isOverLimit) && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {error ||
                "Request exceeds the 5,000-character limit — shorten it to analyze."}
            </span>
          </div>
        )}

        {/* Action buttons & Stepped loader */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAnalyze}
            disabled={isLoading || !requestText.trim() || isOverLimit}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-400"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{loadingStep || "Reading request…"}</span>
              </>
            ) : (
              <>
                {rulesOnly ? (
                  <Search className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Review request</span>
              </>
            )}
          </button>

          {isLoading ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>Cancel</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClearText}
              disabled={!requestText && !review}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Clear request text and saved review"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Annotated Original Text Card (visible after review) */}
      {review && (
        <div className="rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xs sm:p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-stone-900">
              Annotated Original Text
            </h3>
            <span className="text-xs text-stone-600">
              Click any highlight to locate in Review
            </span>
          </div>

          {/* Legend */}
          <div
            className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-stone-700"
            aria-label="Highlight color legend"
          >
            <span className="inline-flex items-center gap-1">
              <span className="hl-mark hl-confirmed px-1 text-[11px] font-semibold">
                ✓ Confirmed
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="hl-mark hl-unclear px-1 text-[11px] font-semibold">
                ? Unclear
              </span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="hl-mark hl-vague px-1 text-[11px] font-semibold">
                Vague word
              </span>
            </span>
            {review.redFlags?.length > 0 && (
              <span className="inline-flex items-center gap-1">
                <span className="hl-mark hl-redflag px-1 text-[11px] font-semibold">
                  ⚑ Red flag
                </span>
              </span>
            )}
          </div>

          <div
            ref={annotatedRef}
            className="whitespace-pre-wrap break-words rounded-lg border border-[#E5E2DC] bg-[#F7F6F2]/70 p-3.5 text-sm leading-7 text-stone-900"
          >
            {segments.map((seg, idx) => {
              if (!seg.span) {
                return <span key={idx}>{seg.text}</span>;
              }

              const { span } = seg;
              const isSelected =
                Boolean(selectedItemId) &&
                (span.itemId === selectedItemId ||
                  (seg.itemIds && seg.itemIds.includes(selectedItemId)));
              const isInteractive = Boolean(span.itemId || span.redFlagId);
              const kindClass =
                span.kind === "confirmed"
                  ? "hl-confirmed"
                  : span.kind === "unclear"
                  ? "hl-unclear"
                  : span.kind === "redflag"
                  ? "hl-redflag"
                  : "hl-vague";

              if (!isInteractive) {
                return (
                  <mark
                    key={idx}
                    role="button"
                    tabIndex={0}
                    title={span.tooltip}
                    aria-label={`${span.tooltip}. Press Enter to view explanation.`}
                    onClick={() =>
                      setActiveVagueTip((prev) =>
                        prev === span.tooltip ? "" : span.tooltip
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveVagueTip((prev) =>
                          prev === span.tooltip ? "" : span.tooltip
                        );
                      }
                    }}
                    className={`hl-mark ${kindClass}`}
                  >
                    {seg.text}
                  </mark>
                );
              }

              return (
                <mark
                  key={idx}
                  role="button"
                  tabIndex={0}
                  data-item-id={span.itemId || undefined}
                  data-item-ids={
                    seg.itemIds && seg.itemIds.length > 0
                      ? seg.itemIds.join(" ")
                      : undefined
                  }
                  data-redflag-id={span.redFlagId || undefined}
                  title={span.tooltip}
                  aria-label={`${span.tooltip}. Press Enter to inspect.`}
                  onClick={() => {
                    if (span.redFlagId) {
                      onSelectRedFlag?.(span.redFlagId);
                    } else if (span.itemId) {
                      onSelectHighlight?.(span.itemId);
                    }
                  }}
                  onKeyDown={(e) => handleMarkKeyDown(e, span)}
                  className={`hl-mark ${kindClass} ${
                    isSelected ? "hl-active" : ""
                  }`}
                >
                  {span.isRedFlag && seg.isStartOfSpan && (
                    <Flag
                      className="mr-0.5 inline h-3 w-3 align-[-2px]"
                      aria-hidden="true"
                    />
                  )}
                  {seg.text}
                </mark>
              );
            })}
          </div>

          {activeVagueTip && (
            <div
              role="status"
              className="mt-2.5 flex items-start justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              <span>{activeVagueTip}</span>
              <button
                type="button"
                onClick={() => setActiveVagueTip("")}
                className="shrink-0 font-semibold underline hover:text-stone-900"
                aria-label="Dismiss vague word explanation"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
