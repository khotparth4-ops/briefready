import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileText,
  Gauge,
  MessageSquare,
} from "lucide-react";
import {
  DEFAULT_HOLIDAYS,
  TBC,
  buildBriefFromReview,
  buildChecklistFromReview,
  buildQuestionsFromReview,
} from "../../shared/index.js";
import { analyzeRequest, checkHealth } from "./api/analyze.js";
import Header from "./components/Header.jsx";
import RequestPanel from "./components/RequestPanel.jsx";
import ReviewPanel from "./components/ReviewPanel.jsx";
import BriefPanel from "./components/BriefPanel.jsx";
import QuestionsPanel from "./components/QuestionsPanel.jsx";
import InsightsPanel from "./components/InsightsPanel.jsx";

const STORAGE_KEY = "briefready_draft_v2";

function loadSavedDraft() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const saved = useRef(loadSavedDraft()).current;
  const [requestText, setRequestText] = useState(
    typeof saved?.requestText === "string" ? saved.requestText : ""
  );
  const [maskPii, setMaskPii] = useState(
    typeof saved?.maskPii === "boolean" ? saved.maskPii : true
  );
  const [rulesOnly, setRulesOnly] = useState(
    typeof saved?.rulesOnly === "boolean" ? saved.rulesOnly : false
  );
  const [questionTone, setQuestionTone] = useState(
    ["friendly", "formal", "hinglish"].includes(saved?.questionTone)
      ? saved.questionTone
      : "friendly"
  );
  const [holidays, setHolidays] = useState(
    Array.isArray(saved?.holidays) ? saved.holidays : [...DEFAULT_HOLIDAYS]
  );
  const [review, setReview] = useState(
    saved?.review && Array.isArray(saved.review.items) ? saved.review : null
  );

  const [health, setHealth] = useState(null);
  const [fallbackReason, setFallbackReason] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");

  // Navigation & focus state
  const [desktopTab, setDesktopTab] = useState("review"); // review | brief | questions | insights
  const [mobileTab, setMobileTab] = useState("original"); // original | review | brief
  const [mobileBriefSubTab, setMobileBriefSubTab] = useState("brief"); // brief | questions | insights
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(min-width: 900px)").matches
      : true
  );

  const [selectedItemId, setSelectedItemId] = useState(null);
  const [selectedRedFlagId, setSelectedRedFlagId] = useState(null);
  const [locateRequestNonce, setLocateRequestNonce] = useState(0);
  const [reviewScrollNonce, setReviewScrollNonce] = useState(0);

  // Live polite announcements & copy toast
  const [announcement, setAnnouncement] = useState("");
  const [toast, setToast] = useState("");

  const abortRef = useRef(null);
  const stepTimersRef = useRef([]);
  const toastTimerRef = useRef(null);
  const resultsHeadingRef = useRef(null);

  const announce = useCallback((msg, showToast = false) => {
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(msg));
    if (showToast) {
      setToast(msg);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(""), 2400);
    }
  }, []);

  // Check backend health on mount
  useEffect(() => {
    const controller = new AbortController();
    checkHealth({ signal: controller.signal })
      .then((res) => setHealth(res))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Track desktop (>=900px) breakpoint so ARIA tabpanel/labelledby matches visible tabs
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(min-width: 900px)");
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  // Persist draft locally on this device
  useEffect(() => {
    try {
      const payload = {
        requestText,
        maskPii,
        rulesOnly,
        questionTone,
        holidays,
        review,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [requestText, maskPii, rulesOnly, questionTone, holidays, review]);

  const clearStepTimers = () => {
    for (const id of stepTimersRef.current) clearTimeout(id);
    stepTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearStepTimers();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const handleAnalyze = async () => {
    const trimmed = requestText.trim();
    if (!trimmed) {
      setError("Please paste a client request before analyzing.");
      return;
    }
    if (trimmed.length > 5000) {
      setError("Request must be 5,000 characters or fewer.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError("");
    setFallbackReason(null);
    setIsLoading(true);
    setLoadingStep("Reading request…");
    announce("Analyzing request: reading request…");
    clearStepTimers();

    stepTimersRef.current.push(
      setTimeout(() => {
        if (abortRef.current !== controller) return;
        setLoadingStep("Checking quotes…");
        announce("Checking quotes against your original text…");
      }, 450),
      setTimeout(() => {
        if (abortRef.current !== controller) return;
        setLoadingStep("Building brief…");
        announce("Building brief and client questions…");
      }, 1100)
    );

    try {
      const result = await analyzeRequest(trimmed, {
        rulesOnly,
        maskPii,
        signal: controller.signal,
      });

      if (abortRef.current !== controller) return;

      clearStepTimers();
      setIsLoading(false);
      setLoadingStep("");
      setReview(result.review);
      setFallbackReason(result.fallbackReason || null);
      setSelectedItemId(null);
      setSelectedRedFlagId(null);
      setDesktopTab("review");
      setMobileTab("review");

      const items = result.review.items || [];
      const c = items.filter((i) => i.status === "confirmed").length;
      const u = items.filter((i) => i.status === "unclear").length;
      const m = items.filter((i) => i.status === "missing").length;
      announce(
        `Review complete: ${c} confirmed, ${u} unclear, ${m} missing.${
          result.fallbackReason ? ` ${result.fallbackReason}` : ""
        }`
      );

      // Move keyboard focus to results heading
      requestAnimationFrame(() => {
        resultsHeadingRef.current?.focus();
      });
    } catch (err) {
      if (abortRef.current !== controller) return;

      clearStepTimers();
      setIsLoading(false);
      setLoadingStep("");
      if (err?.name === "AbortError") {
        announce("Analysis cancelled.");
        return;
      }
      setError(err?.message || "Something went wrong while reviewing the request.");
    }
  };

  const handleCancel = () => {
    const active = abortRef.current;
    abortRef.current = null;
    active?.abort();
    clearStepTimers();
    setIsLoading(false);
    setLoadingStep("");
    announce("Analysis cancelled.");
  };

  const handleStartNew = () => {
    abortRef.current?.abort();
    clearStepTimers();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setRequestText("");
    setReview(null);
    setFallbackReason(null);
    setError("");
    setIsLoading(false);
    setLoadingStep("");
    setSelectedItemId(null);
    setSelectedRedFlagId(null);
    setDesktopTab("review");
    setMobileTab("original");
    setMobileBriefSubTab("brief");
    announce("Started a new review and cleared saved draft.");
  };

  const handleSelectSample = (sample) => {
    setRequestText(sample.text);
    setError("");
    announce(`Loaded sample: ${sample.label}.`);
  };

  // Helper: sync derived brief/checklist/questions when ReviewItems change, preserving manual edits
  const applyItemsChange = (nextItems) => {
    setReview((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: nextItems,
        brief: buildBriefFromReview(nextItems, prev.projectType, prev.brief),
        checklist: buildChecklistFromReview(nextItems, prev.checklist),
        questions: buildQuestionsFromReview(nextItems, prev.questions),
      };
    });
  };

  const handleUpdateItem = (itemId, patch) => {
    if (!review) return;
    const nextItems = review.items.map((item) => {
      if (item.id !== itemId) return item;
      // Enforce quote-guard invariant in state layer as well
      if (
        patch.status === "confirmed" &&
        !(item.verified && item.quote && item.quote.text)
      ) {
        return item;
      }
      if (patch.status === "missing") {
        const next = { ...item, ...patch, verified: false };
        delete next.quote;
        return next;
      }
      return { ...item, ...patch };
    });
    applyItemsChange(nextItems);
  };

  const handleDeleteItem = (itemId) => {
    if (!review) return;
    const nextItems = review.items.filter((i) => i.id !== itemId);
    if (selectedItemId === itemId) setSelectedItemId(null);
    applyItemsChange(nextItems);
    announce("Removed review item.");
  };

  // Brief field editing with provenance flags
  const handleUpdateBriefField = (fieldKey, nextValue) => {
    setReview((prev) => {
      if (!prev) return prev;
      const nextBrief = prev.brief.map((field) => {
        if (field.key !== fieldKey) return field;
        const trimmed = nextValue.trim();
        const hadConfirmedSource = (field.fromItemIds || []).length > 0;

        if (!trimmed || trimmed === TBC) {
          return {
            ...field,
            value: nextValue,
            provenance: hadConfirmedSource ? "edited" : undefined,
          };
        }
        return {
          ...field,
          value: nextValue,
          provenance: hadConfirmedSource ? "edited" : "user-added",
        };
      });
      return { ...prev, brief: nextBrief };
    });
  };

  // Checklist actions
  const handleToggleChecklist = (entryId) => {
    setReview((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checklist: prev.checklist.map((e) =>
          e.id === entryId ? { ...e, done: !e.done } : e
        ),
      };
    });
  };

  const handleEditChecklistText = (entryId, text) => {
    setReview((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checklist: prev.checklist.map((e) => {
          if (e.id !== entryId) return e;
          const backing = e.fromItemId
            ? prev.items.find((it) => it.id === e.fromItemId)
            : null;
          const verifiedSourceText =
            backing?.quote?.text || backing?.summary || "";
          const stillMatchesVerified =
            Boolean(backing?.verified && backing?.status === "confirmed") &&
            text.trim() === verifiedSourceText.trim();
          return { ...e, text, verified: stillMatchesVerified };
        }),
      };
    });
  };

  const handleReorderChecklist = (fromIdx, toIdx) => {
    setReview((prev) => {
      if (!prev) return prev;
      const list = [...prev.checklist];
      if (toIdx < 0 || toIdx >= list.length) return prev;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return { ...prev, checklist: list };
    });
  };

  const handleAddChecklistEntry = (text) => {
    setReview((prev) => {
      if (!prev) return prev;
      const entry = {
        id: `chk-manual-${Date.now()}`,
        text,
        done: false,
        verified: false,
      };
      return { ...prev, checklist: [...prev.checklist, entry] };
    });
    announce("Added deliverable to checklist.");
  };

  const handleDeleteChecklistEntry = (entryId) => {
    setReview((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        checklist: prev.checklist.filter((e) => e.id !== entryId),
      };
    });
    announce("Removed checklist item.");
  };

  // Question actions
  const handleUpdateQuestion = (qId, text) => {
    setReview((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === qId ? { ...q, text } : q
        ),
      };
    });
  };

  const handleDeleteQuestion = (qId) => {
    setReview((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        questions: prev.questions.filter((q) => q.id !== qId),
      };
    });
    announce("Removed question.");
  };

  const handleAddQuestion = (text) => {
    const clean = String(text || "").trim();
    if (!clean) return;
    setReview((prev) => {
      if (!prev) return prev;
      const exists = prev.questions.some(
        (q) => q.text.trim().toLowerCase() === clean.toLowerCase()
      );
      if (exists) return prev;
      const next = {
        id: `q-custom-${Date.now()}`,
        text: clean,
        priority: 2,
      };
      return { ...prev, questions: [...prev.questions, next] };
    });
    announce("Added question to client list.", true);
  };

  // Holidays actions
  const handleAddHoliday = (dateStr) => {
    setHolidays((prev) =>
      prev.includes(dateStr) ? prev : [...prev, dateStr].sort()
    );
  };

  const handleRemoveHoliday = (dateStr) => {
    setHolidays((prev) => prev.filter((d) => d !== dateStr));
  };

  // Bidirectional click-to-locate
  const handleSelectHighlight = (itemId) => {
    setSelectedItemId(itemId);
    setSelectedRedFlagId(null);
    setReviewScrollNonce((n) => n + 1);
    setDesktopTab("review");
    setMobileTab("review");
  };

  const handleSelectRedFlag = (redFlagId) => {
    setSelectedRedFlagId(redFlagId);
    setSelectedItemId(null);
    setReviewScrollNonce((n) => n + 1);
    setDesktopTab("review");
    setMobileTab("review");
  };

  const handleLocateItem = (itemId) => {
    setSelectedItemId(itemId);
    setLocateRequestNonce((n) => n + 1);
    if (window.innerWidth < 900) {
      setMobileTab("original");
    }
  };

  const handleJumpToItem = (itemId) => {
    setSelectedItemId(itemId);
    setReviewScrollNonce((n) => n + 1);
    setDesktopTab("review");
    setMobileTab("review");
  };

  // WAI-ARIA arrow-key + Home/End keyboard navigation for tablists
  const handleTabListKeyDown = (e, tabIds, currentId, onSelect, idPrefix) => {
    const idx = tabIds.indexOf(currentId);
    if (idx === -1) return;
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabIds.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (idx - 1 + tabIds.length) % tabIds.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabIds.length - 1;
    if (nextIdx === -1) return;

    e.preventDefault();
    const nextId = tabIds[nextIdx];
    onSelect(nextId);
    requestAnimationFrame(() => {
      document.getElementById(`${idPrefix}${nextId}`)?.focus();
    });
  };

  // Clipboard copy with aria-live feedback
  const handleCopyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      announce(`Copied: ${label}`, true);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      let copied = false;
      try {
        copied = Boolean(document.execCommand("copy"));
      } catch {
        copied = false;
      }
      document.body.removeChild(ta);
      if (copied) {
        announce(`Copied: ${label}`, true);
      } else {
        announce("Could not copy automatically. Please copy manually.", true);
      }
    }
  };

  const itemsCount = review?.items?.length || 0;
  const questionsCount = review?.questions?.length || 0;

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-stone-900 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Shared sticky top bar so mobile 3-tab bar never slides behind a wrapped header */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur">
        <Header review={review} health={health} onStartNew={handleStartNew} />

        {/* Mobile <900px 3-tab bar: Original / Review / Brief */}
        <nav
          aria-label="Mobile workspace sections"
          className="border-b border-[#E5E2DC] bg-white px-3 py-2 desk:hidden"
        >
          <div
            role="tablist"
            aria-label="Mobile view tabs"
            className="grid grid-cols-3 gap-1 rounded-lg bg-[#F7F6F2] p-1"
            onKeyDown={(e) =>
              handleTabListKeyDown(
                e,
                ["original", "review", "brief"],
                mobileTab,
                setMobileTab,
                "mobile-tab-"
              )
            }
          >
            {[
              {
                id: "original",
                label: "Original",
                controls: "mobile-panel-original",
              },
              {
                id: "review",
                label: `Review${review ? ` (${itemsCount})` : ""}`,
                controls: review
                  ? "desktop-panel-review"
                  : "mobile-panel-results-empty",
              },
              {
                id: "brief",
                label: "Brief",
                controls: review
                  ? `desktop-panel-${mobileBriefSubTab}`
                  : "mobile-panel-results-empty",
              },
            ].map((tab) => (
              <button
                key={tab.id}
                id={`mobile-tab-${tab.id}`}
                type="button"
                role="tab"
                tabIndex={mobileTab === tab.id ? 0 : -1}
                aria-selected={mobileTab === tab.id}
                aria-controls={tab.controls}
                onClick={() => setMobileTab(tab.id)}
                className={`rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                  mobileTab === tab.id
                    ? "bg-stone-900 text-white shadow-xs"
                    : "text-stone-700 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </nav>
      </div>

      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-6"
      >
        {/* Fallback / Offline Notice Banner */}
        {fallbackReason && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{fallbackReason}</span>
          </div>
        )}

        {/* 2-Column Desktop (>=900px) / Tabbed Mobile (<900px) */}
        <div className="grid grid-cols-1 gap-6 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] desk:items-start">
          {/* Left Column: Original Request + Inline Annotated Text */}
          <div
            id="mobile-panel-original"
            role={isDesktop ? undefined : "tabpanel"}
            aria-labelledby={isDesktop ? undefined : "mobile-tab-original"}
            className={`min-w-0 desk:sticky desk:top-[76px] ${
              mobileTab === "original" ? "block" : "hidden desk:block"
            }`}
          >
            <RequestPanel
              requestText={requestText}
              onChangeText={(val) => {
                setRequestText(val);
                if (error) setError("");
              }}
              onSelectSample={handleSelectSample}
              maskPii={maskPii}
              onToggleMaskPii={setMaskPii}
              rulesOnly={rulesOnly}
              onToggleRulesOnly={setRulesOnly}
              isLoading={isLoading}
              loadingStep={loadingStep}
              error={error}
              onAnalyze={handleAnalyze}
              onCancel={handleCancel}
              onClearText={handleStartNew}
              review={review}
              selectedItemId={selectedItemId}
              locateRequestNonce={locateRequestNonce}
              onSelectHighlight={handleSelectHighlight}
              onSelectRedFlag={handleSelectRedFlag}
            />
          </div>

          {/* Right Column: Review / Brief & Checklist / Questions / Insights */}
          <div
            className={`min-w-0 ${
              mobileTab !== "original" ? "block" : "hidden desk:block"
            }`}
          >
            {/* Focus target heading when analysis finishes */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2
                ref={resultsHeadingRef}
                tabIndex={-1}
                className="rounded text-base font-bold text-stone-900 focus:outline-2 focus:outline-offset-2 focus:outline-stone-900"
              >
                {review ? "Scope Review & Editable Brief" : "Review Results"}
              </h2>
            </div>

            {!review ? (
              <div
                id="mobile-panel-results-empty"
                role={isDesktop ? undefined : "tabpanel"}
                aria-labelledby={
                  isDesktop
                    ? undefined
                    : mobileTab === "brief"
                    ? "mobile-tab-brief"
                    : "mobile-tab-review"
                }
                className="rounded-xl border border-dashed border-[#E5E2DC] bg-white p-8 text-center"
              >
                <p className="text-sm font-semibold text-stone-900">
                  Paste a client request on the left and click “Review request”
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                  BriefReady checks every confirmed detail against exact quotes
                  in your original text, flags vague words and missing decisions,
                  and builds an editable brief with zero invented facts.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop >=900px 4-tab bar */}
                <div
                  role="tablist"
                  aria-label="Review output sections"
                  className="mb-4 hidden flex-wrap gap-1 rounded-xl border border-[#E5E2DC] bg-white p-1.5 shadow-xs desk:flex"
                  onKeyDown={(e) =>
                    handleTabListKeyDown(
                      e,
                      ["review", "brief", "questions", "insights"],
                      desktopTab,
                      setDesktopTab,
                      "desktop-tab-"
                    )
                  }
                >
                  {[
                    {
                      id: "review",
                      label: `Review (${itemsCount})`,
                      Icon: ClipboardList,
                    },
                    {
                      id: "brief",
                      label: "Brief & Checklist",
                      Icon: FileText,
                    },
                    {
                      id: "questions",
                      label: `Questions (${questionsCount})`,
                      Icon: MessageSquare,
                    },
                    {
                      id: "insights",
                      label: "Insights",
                      Icon: Gauge,
                    },
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      id={`desktop-tab-${id}`}
                      type="button"
                      role="tab"
                      tabIndex={desktopTab === id ? 0 : -1}
                      aria-selected={desktopTab === id}
                      aria-controls={`desktop-panel-${id}`}
                      onClick={() => setDesktopTab(id)}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        desktopTab === id
                          ? "bg-stone-900 text-white"
                          : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {/* Mobile <900px Brief sub-tab bar (when mobileTab === 'brief') */}
                {mobileTab === "brief" && (
                  <div
                    role="tablist"
                    aria-label="Brief output views"
                    className="mb-4 flex gap-1 rounded-xl border border-[#E5E2DC] bg-white p-1 desk:hidden"
                    onKeyDown={(e) =>
                      handleTabListKeyDown(
                        e,
                        ["brief", "questions", "insights"],
                        mobileBriefSubTab,
                        setMobileBriefSubTab,
                        "mobile-subtab-"
                      )
                    }
                  >
                    {[
                      { id: "brief", label: "Brief" },
                      { id: "questions", label: `Questions (${questionsCount})` },
                      { id: "insights", label: "Insights" },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        id={`mobile-subtab-${sub.id}`}
                        type="button"
                        role="tab"
                        tabIndex={mobileBriefSubTab === sub.id ? 0 : -1}
                        aria-selected={mobileBriefSubTab === sub.id}
                        aria-controls={`desktop-panel-${sub.id}`}
                        onClick={() => setMobileBriefSubTab(sub.id)}
                        className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                          mobileBriefSubTab === sub.id
                            ? "bg-stone-900 text-white"
                            : "text-stone-700 hover:bg-stone-100"
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Panel 1: Review */}
                <div
                  id="desktop-panel-review"
                  role="tabpanel"
                  aria-labelledby={
                    isDesktop ? "desktop-tab-review" : "mobile-tab-review"
                  }
                  className={
                    desktopTab === "review"
                      ? mobileTab === "review"
                        ? "block"
                        : "hidden desk:block"
                      : mobileTab === "review"
                      ? "block desk:hidden"
                      : "hidden"
                  }
                >
                  <ReviewPanel
                    review={review}
                    selectedItemId={selectedItemId}
                    selectedRedFlagId={selectedRedFlagId}
                    reviewScrollNonce={reviewScrollNonce}
                    onLocateItem={handleLocateItem}
                    onUpdateItem={handleUpdateItem}
                    onDeleteItem={handleDeleteItem}
                    onCopyText={handleCopyText}
                  />
                </div>

                {/* Panel 2: Brief & Deliverables Checklist */}
                <div
                  id="desktop-panel-brief"
                  role="tabpanel"
                  aria-labelledby={
                    isDesktop ? "desktop-tab-brief" : "mobile-subtab-brief"
                  }
                  className={
                    desktopTab === "brief"
                      ? mobileTab === "brief" && mobileBriefSubTab === "brief"
                        ? "block"
                        : "hidden desk:block"
                      : mobileTab === "brief" && mobileBriefSubTab === "brief"
                      ? "block desk:hidden"
                      : "hidden"
                  }
                >
                  <BriefPanel
                    review={review}
                    questionTone={questionTone}
                    onUpdateBriefField={handleUpdateBriefField}
                    onToggleChecklist={handleToggleChecklist}
                    onEditChecklistText={handleEditChecklistText}
                    onReorderChecklist={handleReorderChecklist}
                    onAddChecklistEntry={handleAddChecklistEntry}
                    onDeleteChecklistEntry={handleDeleteChecklistEntry}
                    onLocateItem={handleLocateItem}
                    onCopyText={handleCopyText}
                  />
                </div>

                {/* Panel 3: Client Questions */}
                <div
                  id="desktop-panel-questions"
                  role="tabpanel"
                  aria-labelledby={
                    isDesktop
                      ? "desktop-tab-questions"
                      : "mobile-subtab-questions"
                  }
                  className={
                    desktopTab === "questions"
                      ? mobileTab === "brief" &&
                        mobileBriefSubTab === "questions"
                        ? "block"
                        : "hidden desk:block"
                      : mobileTab === "brief" &&
                        mobileBriefSubTab === "questions"
                      ? "block desk:hidden"
                      : "hidden"
                  }
                >
                  <QuestionsPanel
                    questions={review.questions}
                    tone={questionTone}
                    onChangeTone={setQuestionTone}
                    onUpdateQuestion={handleUpdateQuestion}
                    onDeleteQuestion={handleDeleteQuestion}
                    onAddQuestion={handleAddQuestion}
                    onCopyText={handleCopyText}
                  />
                </div>

                {/* Panel 4: Insights */}
                <div
                  id="desktop-panel-insights"
                  role="tabpanel"
                  aria-labelledby={
                    isDesktop
                      ? "desktop-tab-insights"
                      : "mobile-subtab-insights"
                  }
                  className={
                    desktopTab === "insights"
                      ? mobileTab === "brief" &&
                        mobileBriefSubTab === "insights"
                        ? "block"
                        : "hidden desk:block"
                      : mobileTab === "brief" &&
                        mobileBriefSubTab === "insights"
                      ? "block desk:hidden"
                      : "hidden"
                  }
                >
                  <InsightsPanel
                    review={review}
                    holidays={holidays}
                    onAddHoliday={handleAddHoliday}
                    onRemoveHoliday={handleRemoveHoliday}
                    onJumpToItem={handleJumpToItem}
                    onAddQuestion={handleAddQuestion}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Screen-reader polite live region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Visible copy/action toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 inline-flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="break-words">{toast}</span>
        </div>
      )}
    </div>
  );
}
