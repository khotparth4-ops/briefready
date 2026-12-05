import { FileCheck2, RotateCcw, ShieldCheck, Sparkles, WifiOff } from "lucide-react";

/**
 * Top application header with brand identity, active analysis mode badge,
 * and "Start new" reset control.
 */
export default function Header({ review, health, onStartNew }) {
  const renderModeBadge = () => {
    if (review) {
      if (review.mode === "ai") {
        return (
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
            title="Extracted with Google Gemini and verified against your original text"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>AI + Quote Verified</span>
          </span>
        );
      }
      return (
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
          title="Analyzed with the deterministic offline rules engine"
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Rules-only</span>
        </span>
      );
    }

    if (health?.offline) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Offline rules-only ready</span>
        </span>
      );
    }

    if (health?.hasApiKey) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Gemini AI ready</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Rules-only mode</span>
      </span>
    );
  };

  return (
    <header className="border-b border-[#E5E2DC] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href="/" className="flex min-w-0 items-center gap-2.5 rounded-lg" aria-label="BriefReady home">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-900 text-white">
            <FileCheck2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-stone-900 sm:text-lg">
              BriefReady
            </h1>
            <p className="truncate text-xs text-stone-600">
              Evidence-backed project brief review — zero invented facts
            </p>
          </div>
        </a>

        <div className="flex flex-wrap items-center gap-2">
          {renderModeBadge()}
          <a
            href="/login"
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
          >
            Sign in
          </a>
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-100"
            aria-label="Start a new review and clear saved draft"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Start new</span>
          </button>
        </div>
      </div>
    </header>
  );
}
