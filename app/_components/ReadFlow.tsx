"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { MESSAGES } from "@/i18n";
import { EXPLAIN_MESSAGES } from "@/i18n/explain";
import { detectLang, errorKeys, submitRead } from "@/lib/client/read";
import type { ErrorKind, ReadResult, ReadSource } from "@/lib/client/read";
import { resizeToJpegBase64 } from "@/lib/client/image";
import { clauseQuotes, dangerRows, submitExplain, unknownRows, type Conclusion } from "@/lib/client/explain";
import type { ExplainResult } from "@/lib/client/explain";
import type { Item, Lang } from "@/lib/types";
import { SAMPLE_IMAGES } from "./samples";
import { AppHeader } from "./AppHeader";
import { DangerScreen } from "./DangerScreen";
import { StepProgress } from "./StepProgress";
import { ExplainScreen } from "./ExplainScreen";
import { ReviewScreen } from "./ReviewScreen";
import { ShootScreen } from "./ShootScreen";
import { StartScreen } from "./StartScreen";

type Step = "start" | "shoot" | "review" | "danger" | "explain";
type Photo = { url: string; base64: string };

const CAPTURE_ENABLED = process.env.NEXT_PUBLIC_ENABLE_CAPTURE === "1";
const noopSubscribe = () => () => {};

// Kết luận chữ của lần đọc, gửi cùng bảng để máy chủ xét mệnh đề nặng (INV-4).
function conclusionsOf(result: { conclusion: string }): Conclusion[] {
  return result.conclusion.trim() ? [{ pageId: "page-1", text: result.conclusion }] : [];
}

export function ReadFlow() {
  // Ngôn ngữ chỉ giữ trong bộ nhớ trang; không lưu gì xuống máy.
  const detected = useSyncExternalStore(noopSubscribe, () => detectLang(navigator.language), () => "vi" as Lang);
  const [chosen, setChosen] = useState<Lang | null>(null);
  const lang = chosen ?? detected;
  const t = MESSAGES[lang];

  const [step, setStep] = useState<Step>("start");
  const [ageOk, setAgeOk] = useState(false);
  const [freeConsent, setFreeConsent] = useState(false);
  const [sampleId, setSampleId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorKind | null>(null);
  const [result, setResult] = useState<ReadResult | null>(null);
  const [quotaHit, setQuotaHit] = useState(false);
  const [explained, setExplained] = useState<ExplainResult | null>(null);
  const [explainFailed, setExplainFailed] = useState(false);
  const [checked, setChecked] = useState<Item[] | null>(null); // bảng người dùng đã dò lại
  const [readNo, setReadNo] = useState(0);

  const photoUrl = useRef<string | null>(null);
  const pickVersion = useRef(0);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(
    () => () => {
      if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    },
    [],
  );

  function dropPhoto() {
    if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
    photoUrl.current = null;
    setPhoto(null);
  }

  async function pickPhoto(blob: Blob) {
    setError(null);
    const version = ++pickVersion.current;
    try {
      const base64 = await resizeToJpegBase64(blob);
      if (version !== pickVersion.current) return; // chọn khác trong lúc thu nhỏ
      dropPhoto();
      photoUrl.current = URL.createObjectURL(blob);
      setPhoto({ url: photoUrl.current, base64 });
      setSampleId(null);
    } catch {
      setError("IMAGE_TYPE");
    }
  }

  const source: ReadSource | null = photo
    ? { kind: "image", mime: "image/jpeg", base64: photo.base64 }
    : sampleId
      ? { kind: "sample", sampleId }
      : null;

  async function run(live: boolean) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setExplainFailed(false);
    setExplained(null);
    const outcome = await submitRead({ lang, source, live, ageOk, freeConsent, busy: false, pageId: "page-1" });
    setBusy(false);
    if ("blocked" in outcome) return;
    if (outcome.ok) {
      setResult(outcome.result);
      setChecked(null);
      setReadNo((n) => n + 1);
      setStep("review");
      return;
    }
    if (outcome.kind === "QUOTA_EXHAUSTED") setQuotaHit(true);
    setError(outcome.kind);
  }

  async function explain(items: Item[] | null = checked) {
    if (busy || !result || !items) return;
    setChecked(items);
    setBusy(true);
    setError(null);
    setExplainFailed(false);
    setExplained(null);
    const outcome = await submitExplain({ lang, items, conclusions: conclusionsOf(result) });
    setBusy(false);
    if (outcome.ok) {
      setExplained(outcome.result);
      setStep(outcome.result.level === "critical" ? "danger" : "explain");
      return;
    }
    setExplainFailed(true);
    setError(outcome.kind);
    setStep("explain");
  }

  const quotaOffer = !explainFailed && error === "QUOTA_EXHAUSTED" && source?.kind === "sample";
  const notice = error && (
    <div className="notice warn" role="alert">
      <strong>{t[errorKeys(error).title]}</strong>
      <p>{t[errorKeys(error).desc]}</p>
      {quotaOffer ? (
        <button type="button" className="btn secondary" disabled={busy} onClick={() => run(false)}>
          {t.errQuotaOffer}
        </button>
      ) : (
        error !== "QUOTA_EXHAUSTED" && (
          <button type="button" className="btn secondary" disabled={busy} onClick={() => (explainFailed ? explain(checked) : run(step === "review"))}>
            {t.retry}
          </button>
        )
      )}
    </div>
  );

  const tabs: [Step, string][] = [
    ["start", t.tabStart],
    ["shoot", t.tabShoot],
    ["review", t.tabReview],
    ["explain", EXPLAIN_MESSAGES[lang].tab],
  ];
  const order = tabs.map(([s]) => s);

  return (
    <div className={step === "review" ? "app wide" : step === "danger" ? "app danger-screen" : "app"}>
      {step !== "danger" && (
        <>
          <AppHeader lang={lang} />
          <StepProgress labels={tabs.map(([, label]) => label)} current={order.indexOf(step)} stepOf={t.stepOf} />
        </>
      )}
      {step === "start" && (
        <StartScreen t={t} lang={lang} captureEnabled={CAPTURE_ENABLED} ageOk={ageOk} onLang={setChosen} onAge={setAgeOk} onStart={() => setStep("shoot")} />
      )}
      {step === "shoot" && (
        <ShootScreen
          t={t}
          lang={lang}
          onLang={setChosen}
          captureEnabled={CAPTURE_ENABLED}
          sampleId={sampleId}
          photoUrl={photo?.url ?? null}
          freeConsent={freeConsent}
          busy={busy}
          block={!ageOk ? "age" : !source ? "sample" : source.kind === "image" && !freeConsent ? "consent" : null}
          notice={notice}
          onSample={(id) => {
            pickVersion.current++;
            dropPhoto();
            setSampleId(id);
            setError(null);
          }}
          onPhoto={pickPhoto}
          onRemovePhoto={dropPhoto}
          onConsent={setFreeConsent}
          onRead={() => run(false)}
          onBack={() => setStep("start")}
        />
      )}
      {step === "review" && result && (
        <ReviewScreen
          key={readNo}
          t={t}
          lang={lang}
          result={result}
          imageUrl={photo?.url ?? (sampleId ? SAMPLE_IMAGES[sampleId] : null) ?? null}
          isSample={source?.kind === "sample"}
          quotaHit={quotaHit}
          busy={busy}
          notice={
            <>
              {notice}
              {explained && explained.level !== "critical" && (
                <div className="notice info" role="status">
                  <p>{t.explainDone}</p>
                  {result && unknownRows(checked ?? result.items, explained.items).length > 0 && (
                    <>
                      <p>{t.dgUnknown}</p>
                      <ul>
                        {unknownRows(checked ?? result.items, explained.items).map((it) => (
                          <li key={it.id}>{it.name}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </>
          }
          onConfirm={(items) => explain(items)}
          onEdit={() => {
            setChecked(null);
            setExplained(null);
            setExplainFailed(false);
            setError(null);
          }}
          onLive={() => run(true)}
          onRetake={() => {
            setError(null);
            setStep("shoot");
          }}
        />
      )}
      {step === "explain" && result && (
        <ExplainScreen
          lang={lang}
          items={checked ?? result.items}
          result={explained && explained.level !== "critical" ? explained : null}
          conclusions={conclusionsOf(result)}
          error={error && explainFailed ? { title: t[errorKeys(error).title], desc: t[errorKeys(error).desc] } : null}
          busy={busy}
          onRetry={() => explain(checked)}
        />
      )}
      {step === "danger" && explained?.level === "critical" && result && (
        <DangerScreen
          t={t}
          lang={lang}
          rows={dangerRows(checked ?? result.items, explained.causes)}
          unknown={unknownRows(checked ?? result.items, explained.items)}
          quotes={clauseQuotes(conclusionsOf(result), explained.causes)}
          onBack={() => setStep("review")}
        />
      )}
    </div>
  );
}
