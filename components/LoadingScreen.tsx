"use client";

type Props = {
  state: "loading" | "ready" | "error";
  error?: string | null;
  onRetry?: () => void;
};

/*
 * The loading lockup uses the Leaves loading mark export plus the wordmark
 * crop from the brand banner, so the final frame matches the brand asset.
 * The mark image has an ink canvas, which blends into the ink splash.
 */
const MARK_PX = 112;
const WORDMARK_PX = { w: 136, h: 86 };

export default function LoadingScreen({ state, error, onRetry }: Props) {
  const failed = state === "error";

  return (
    <div
      data-loading-screen={state}
      className={`f-splash ${state === "ready" ? "f-splash-out pointer-events-none" : ""}`}
      role={failed ? "alert" : "status"}
      aria-live="polite"
      aria-busy={state === "loading"}
    >
      <div className="flex flex-col items-center">
        <div className="f-splash-lockup" role="img" aria-label="Folio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/folio/folio-loading-mark-1024.png"
            alt=""
            width={MARK_PX}
            height={MARK_PX}
            draggable={false}
            className={failed ? "block select-none" : "f-loading-mark select-none"}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/folio/folio-wordmark-dark.png"
            alt=""
            width={WORDMARK_PX.w}
            height={WORDMARK_PX.h}
            draggable={false}
            className={failed ? "block select-none" : "f-wordmark-in block select-none"}
          />
        </div>

        {failed ? (
          <div className="f-splash-error">
            <p>{error || "Folio could not open your workspace."}</p>
            {onRetry ? (
              <button type="button" onClick={onRetry} className="f-btn f-btn-sm mt-4">
                Try again
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="f-drawline-track mt-[6px] h-[2px] w-[140px] overflow-hidden rounded-full bg-white/10">
              <div className="f-drawline-bar h-full w-full bg-[#5B7CFA]" />
            </div>
            <div className="f-caption-in mt-3 text-[11px] uppercase tracking-[0.16em] text-[#8A93A0]">
              Opening workspace
            </div>
          </>
        )}
      </div>

      <div
        className={`f-splash-credit ${failed ? "" : "f-caption-in"}`}
        style={failed ? undefined : { animationDelay: "260ms" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/forma/forma-logo-dark.png"
          alt="Forma"
          width={432}
          height={189}
          draggable={false}
        />
        <span>A Forma tool</span>
      </div>
    </div>
  );
}
