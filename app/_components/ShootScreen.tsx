import { useCallback, useEffect, useRef, useState } from "react";
import { SAMPLE_IDS } from "@/lib/client/read";
import type { SubmitBlock } from "@/lib/client/read";
import type { Messages } from "@/i18n/types";

type Props = {
  t: Messages;
  captureEnabled: boolean;
  sampleId: string | null;
  photoUrl: string | null;
  freeConsent: boolean;
  busy: boolean;
  block: SubmitBlock | null;
  notice: React.ReactNode;
  onSample: (id: string) => void;
  onPhoto: (blob: Blob) => void;
  onRemovePhoto: () => void;
  onConsent: (ok: boolean) => void;
  onRead: () => void;
  onBack: () => void;
};

function CameraPane({ t, onShot, onClose, onDenied }: { t: Messages; onShot: (b: Blob) => void; onClose: () => void; onDenied: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (navigator.mediaDevices
      ? navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      : Promise.reject(new Error("no camera"))
    )
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((track) => track.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => onDenied());
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onDenied]);

  function snap() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")?.drawImage(v, 0, 0);
    canvas.toBlob((b) => b && onShot(b), "image/jpeg", 0.92);
  }

  return (
    <div>
      <video ref={video} className="video" autoPlay playsInline muted />
      <div className="btns">
        <button type="button" className="btn block" onClick={snap}>
          {t.shootSnap}
        </button>
        <button type="button" className="btn secondary block" onClick={onClose}>
          {t.shootCancel}
        </button>
      </div>
    </div>
  );
}

export function ShootScreen(p: Props) {
  const { t } = p;
  const [cameraOpen, setCameraOpen] = useState(false);
  const [camDenied, setCamDenied] = useState(false);
  const library = useRef<HTMLInputElement>(null);
  const denyCb = useCallback(() => {
    setCameraOpen(false);
    setCamDenied(true);
  }, []);

  const reason =
    p.block === "sample" ? (p.captureEnabled ? t.reasonNoImage : t.reasonNoSample) : p.block === "consent" ? t.reasonNoConsent : null;

  return (
    <>
      <main className="screen">
        <h1>{p.captureEnabled ? t.shootH : t.sampleH}</h1>
        <p className="muted">{t.sampleHint}</p>
        <p className="muted">{t.sampleMark}</p>
        <ul className="samples" aria-label={t.sampleH}>
          {SAMPLE_IDS.map((id, i) => (
            <li key={id}>
              <button type="button" className="btn" aria-pressed={p.sampleId === id} disabled={p.busy} onClick={() => p.onSample(id)}>
                {t.sampleOption} {i + 1}
              </button>
            </li>
          ))}
        </ul>

        {p.captureEnabled && (
          <section aria-labelledby="shoot-h">
            <h2 id="shoot-h">{t.shootH}</h2>
            {camDenied && (
              <div className="notice warn" role="alert">
                <strong>{t.camDeniedT}</strong>
                <p>{t.camDeniedD}</p>
              </div>
            )}
            {cameraOpen ? (
              <CameraPane
                t={t}
                onDenied={denyCb}
                onClose={() => setCameraOpen(false)}
                onShot={(b) => {
                  setCameraOpen(false);
                  p.onPhoto(b);
                }}
              />
            ) : (
              <div className="btns">
                <button type="button" className="btn secondary block" disabled={p.busy} onClick={() => { setCamDenied(false); setCameraOpen(true); }}>
                  {t.shootCam}
                </button>
                <button type="button" className="btn secondary block" disabled={p.busy} onClick={() => library.current?.click()}>
                  {t.shootLib}
                </button>
              </div>
            )}
            <input
              ref={library}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) p.onPhoto(file);
              }}
            />
            {p.photoUrl && (
              <figure className="photo">
                <h3 className="label">{t.previewH}</h3>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photoUrl} alt={t.previewAlt} />
                <button type="button" className="btn secondary" disabled={p.busy} onClick={p.onRemovePhoto}>
                  {t.shootRemove}
                </button>
              </figure>
            )}
            <section className="notice warn" aria-labelledby="free-h">
              <h2 id="free-h">{t.freeH}</h2>
              <p>{t.free1}</p>
              <p>{t.free2}</p>
              <div className="check">
                <input id="free" type="checkbox" checked={p.freeConsent} onChange={(e) => p.onConsent(e.target.checked)} />
                <label htmlFor="free">{t.freeConsent}</label>
              </div>
            </section>
          </section>
        )}

        {p.busy && (
          <div className="notice info" role="status">
            <strong>{t.readingT}</strong>
            <p>{t.readingD}</p>
          </div>
        )}
        {p.notice}
      </main>
      <div className="actionbar">
        <div className="btns">
          <button type="button" className="btn block" disabled={p.busy || p.block !== null} aria-describedby="read-reason" onClick={p.onRead}>
            {t.readBtn}
          </button>
          <button type="button" className="btn secondary block" disabled={p.busy} onClick={p.onBack}>
            {t.backBtn}
          </button>
        </div>
        <p id="read-reason" className="reason" hidden={!reason}>
          {reason}
        </p>
      </div>
    </>
  );
}
