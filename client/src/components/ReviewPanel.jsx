import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  HelpCircle,
  MapPin,
  Pencil,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";

const STATUS_META = {
  confirmed: {
    label: "Confirmed",
    symbol: "✓",
    badgeClass: "border-emerald-300 bg-emerald-50 text-emerald-800",
    headingClass: "text-emerald-900",
    Icon: CheckCircle2,
  },
  unclear: {
    label: "Unclear",
    symbol: "?",
    badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
    headingClass: "text-amber-900",
    Icon: HelpCircle,
  },
  missing: {
    label: "Missing",
    symbol: "!",
    badgeClass: "border-rose-300 bg-rose-50 text-rose-800",
    headingClass: "text-rose-900",
    Icon: AlertCircle,
  },
};

function priorityLabel(p) {
  if (p === 1) return "P1 · Must ask";
  if (p === 2) return "P2 · Important";
  return "P3 · Helpful";
}

function ReviewItemCard({
  item,
  isSelected,
  onLocate,
  onUpdateItem,
  onDeleteItem,
}) {
  const [editing, setEditing] = useState(false);
  const [draftSummary, setDraftSummary] = useState(item.summary);
  const [guardMsg, setGuardMsg] = useState("");
  const editBtnRef = useRef(null);

  useEffect(() => {
    setDraftSummary(item.summary);
  }, [item.summary]);

  const meta = STATUS_META[item.status] || STATUS_META.unclear;
  const canConfirm = Boolean(item.verified && item.quote && item.quote.text);

  const restoreEditFocus = () => {
    requestAnimationFrame(() => editBtnRef.current?.focus());
  };

  const handleSaveSummary = () => {
    const clean = draftSummary.trim();
    if (clean && clean !== item.summary) {
      onUpdateItem(item.id, { summary: clean });
    }
    setEditing(false);
    restoreEditFocus();
  };

  const handleCancelEdit = () => {
    setDraftSummary(item.summary);
    setEditing(false);
    restoreEditFocus();
  };

  const handleStatusChange = (nextStatus) => {
    if (nextStatus === "confirmed" && !canConfirm) {
      setGuardMsg(
        "Cannot mark Confirmed without a verified quote from the original request."
      );
      return;
    }
    setGuardMsg("");
    onUpdateItem(item.id, { status: nextStatus });
  };

  return (
    <article
      id={`review-item-${item.id}`}
      className={`rounded-xl border bg-white p-3.5 transition sm:p-4 ${
        isSelected
          ? "border-stone-900 ring-2 ring-stone-900/20"
          : "border-[#E5E2DC]"
      }`}
    >
      {/* Top metadata row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
          >
            <span aria-hidden="true">{meta.symbol}</span>
            <span>{meta.label}</span>
          </span>
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
            {item.category}
          </span>
          {item.status !== "confirmed" && (
            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
              {priorityLabel(item.priority)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {!editing && (
            <button
              ref={editBtnRef}
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-md p-1.5 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
              aria-label={`Edit summary for ${item.summary}`}
              title="Edit summary"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDeleteItem(item.id)}
            className="rounded-md p-1.5 text-stone-600 transition hover:bg-rose-50 hover:text-rose-800"
            aria-label={`Remove item: ${item.summary}`}
            title="Remove item"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Summary (editable) */}
      <div className="mt-2">
        {editing ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={`edit-summary-${item.id}`} className="sr-only">
              Edit finding summary
            </label>
            <input
              id={`edit-summary-${item.id}`}
              type="text"
              value={draftSummary}
              onChange={(e) => setDraftSummary(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveSummary();
                if (e.key === "Escape") {
                  handleCancelEdit();
                }
              }}
              className="w-full rounded-lg border border-stone-400 bg-white px-2.5 py-1.5 text-sm text-stone-900"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveSummary}
                className="inline-flex items-center gap-1 rounded-md bg-stone-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-stone-800"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm font-semibold text-stone-900 break-words">
            {item.summary}
          </p>
        )}
      </div>

      {/* Quote & verification status */}
      {item.verified && item.quote ? (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="break-words text-xs font-medium text-stone-900">
              “{item.quote.text}”
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800">
              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>checked against your text</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLocate(item.id)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E5E2DC] bg-white px-2 py-1 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
            aria-label={`Locate quote "${item.quote.text}" in original request`}
          >
            <MapPin className="h-3 w-3" aria-hidden="true" />
            <span>Locate</span>
          </button>
        </div>
      ) : (
        item.status !== "missing" && (
          <div className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>AI suggestion, not found in your text</span>
          </div>
        )
      )}

      {/* Reason / why it matters */}
      {item.reason && (
        <p className="mt-2 text-xs leading-relaxed text-stone-700">
          {item.reason}
        </p>
      )}

      {/* Status editor (quote-guarded) */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DC] pt-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={`status-select-${item.id}`}
            className="text-xs font-medium text-stone-700"
          >
            Status:
          </label>
          <select
            id={`status-select-${item.id}`}
            value={item.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="rounded-md border border-[#E5E2DC] bg-white px-2 py-1 text-xs font-semibold text-stone-900"
          >
            <option value="confirmed" disabled={!canConfirm}>
              ✓ Confirmed{!canConfirm ? " (needs verified quote)" : ""}
            </option>
            <option value="unclear">? Unclear</option>
            <option value="missing">! Missing</option>
          </select>
        </div>

        {!canConfirm && item.status !== "confirmed" && (
          <span className="text-[11px] text-stone-600">
            Confirmed requires a verified quote
          </span>
        )}
      </div>

      {guardMsg && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-800">
          {guardMsg}
        </p>
      )}
    </article>
  );
}

export default function ReviewPanel({
  review,
  selectedItemId,
  selectedRedFlagId,
  reviewScrollNonce,
  onLocateItem,
  onUpdateItem,
  onDeleteItem,
  onCopyText,
}) {
  const items = review?.items || [];
  const redFlags = review?.redFlags || [];
  const injectionWarnings = review?.injectionWarnings || [];

  const confirmed = items.filter((i) => i.status === "confirmed");
  const unclear = items.filter((i) => i.status === "unclear");
  const missing = items.filter((i) => i.status === "missing");

  useEffect(() => {
    if (!selectedItemId || !reviewScrollNonce) return;
    const el = document.getElementById(`review-item-${selectedItemId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedItemId, reviewScrollNonce]);

  useEffect(() => {
    if (!selectedRedFlagId || !reviewScrollNonce) return;
    const el = document.getElementById(`redflag-card-${selectedRedFlagId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedRedFlagId, reviewScrollNonce]);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Summary counts bar */}
      <div
        className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E2DC] bg-white p-3.5 shadow-xs"
        aria-label="Review summary counts"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          <span aria-hidden="true">✓</span>
          <span>{confirmed.length} confirmed</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
          <span aria-hidden="true">?</span>
          <span>{unclear.length} unclear</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800">
          <span aria-hidden="true">!</span>
          <span>{missing.length} missing</span>
        </span>
        {redFlags.length > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400 bg-rose-100 px-3 py-1 text-xs font-bold text-rose-900">
            <Flag className="h-3 w-3" aria-hidden="true" />
            <span>
              {redFlags.length} red flag{redFlags.length === 1 ? "" : "s"}
            </span>
          </span>
        )}
      </div>

      {/* Text in the request that tries to instruct the tool (prompt injection) */}
      {injectionWarnings.length > 0 && (
        <section
          role="alert"
          aria-labelledby="injection-warning-heading"
          className="rounded-xl border border-amber-400 bg-amber-50 p-3.5"
        >
          <h3
            id="injection-warning-heading"
            className="flex items-center gap-1.5 text-xs font-bold text-amber-950"
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>
              This request contains text that gives instructions to the tool. We ignored it.
            </span>
          </h3>
          <p className="mt-1.5 text-xs text-amber-950">
            Nothing in these sentences was treated as a confirmed client fact. Check with the client
            before acting on them:
          </p>
          <ul className="mt-1.5 flex flex-col gap-1">
            {injectionWarnings.map((w) => (
              <li
                key={w.start}
                className="rounded-md border border-amber-300 bg-white px-2 py-1 text-xs text-stone-800"
              >
                “{w.text}”
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Red-Flag Counter-Reply Alerts */}
      {redFlags.length > 0 && (
        <section aria-labelledby="red-flags-heading" className="flex flex-col gap-2.5">
          <h3
            id="red-flags-heading"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-900"
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scope &amp; Payment Red Flags ({redFlags.length})</span>
          </h3>
          {redFlags.map((rf) => (
            <div
              key={rf.id}
              id={`redflag-card-${rf.id}`}
              className={`rounded-xl border bg-rose-50/70 p-3.5 ${
                selectedRedFlagId === rf.id
                  ? "border-rose-800 ring-2 ring-rose-800/20"
                  : "border-rose-300"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-rose-900">
                  ⚑ {rf.label}: “{rf.phrase}”
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(rf.counterReply, `Counter-reply for "${rf.label}"`)
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-900 transition hover:bg-rose-100"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy polite reply</span>
                </button>
              </div>
              <p className="mt-1 text-xs text-stone-800">{rf.risk}</p>
              <p className="mt-2 rounded-md border border-rose-200 bg-white px-2.5 py-2 text-xs italic text-stone-800">
                Suggested reply: “{rf.counterReply}”
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Confirmed section */}
      <section aria-labelledby="group-confirmed-heading" className="flex flex-col gap-2.5">
        <h3
          id="group-confirmed-heading"
          className="text-xs font-bold uppercase tracking-wide text-emerald-900"
        >
          ✓ Confirmed in request ({confirmed.length})
        </h3>
        {confirmed.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E5E2DC] bg-white px-4 py-3 text-xs text-stone-600">
            No confirmed facts with verified quotes yet. Unconfirmed details stay
            “To be confirmed” in the Brief.
          </p>
        ) : (
          confirmed.map((item) => (
            <ReviewItemCard
              key={item.id}
              item={item}
              isSelected={selectedItemId === item.id}
              onLocate={onLocateItem}
              onUpdateItem={onUpdateItem}
              onDeleteItem={onDeleteItem}
            />
          ))
        )}
      </section>

      {/* Unclear section */}
      <section aria-labelledby="group-unclear-heading" className="flex flex-col gap-2.5">
        <h3
          id="group-unclear-heading"
          className="text-xs font-bold uppercase tracking-wide text-amber-900"
        >
          ? Unclear / needs confirmation ({unclear.length})
        </h3>
        {unclear.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E5E2DC] bg-white px-4 py-3 text-xs text-stone-600">
            No unclear or vague points detected.
          </p>
        ) : (
          unclear.map((item) => (
            <ReviewItemCard
              key={item.id}
              item={item}
              isSelected={selectedItemId === item.id}
              onLocate={onLocateItem}
              onUpdateItem={onUpdateItem}
              onDeleteItem={onDeleteItem}
            />
          ))
        )}
      </section>

      {/* Missing section */}
      <section aria-labelledby="group-missing-heading" className="flex flex-col gap-2.5">
        <h3
          id="group-missing-heading"
          className="text-xs font-bold uppercase tracking-wide text-rose-900"
        >
          ! Missing decisions ({missing.length})
        </h3>
        {missing.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E5E2DC] bg-white px-4 py-3 text-xs text-stone-600">
            All template decisions for this project type are covered!
          </p>
        ) : (
          missing.map((item) => (
            <ReviewItemCard
              key={item.id}
              item={item}
              isSelected={selectedItemId === item.id}
              onLocate={onLocateItem}
              onUpdateItem={onUpdateItem}
              onDeleteItem={onDeleteItem}
            />
          ))
        )}
      </section>
    </div>
  );
}
