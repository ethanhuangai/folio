"use client";

type Props = {
  state: "loading" | "ready" | "error";
  error?: string | null;
  onRetry?: () => void;
};

/*
 * The Folded F lockup is unchanged. The mark is vector SVG plus the wordmark
 * crop from folio-logo-dark.png, so the final frame matches the brand asset.
 */
const MARK_PX = 72;
const SCALE = MARK_PX / 330;
const WORDMARK = { x: 680, y: 361, w: 459, h: 162 };
const GAP_SOURCE = 120;
const VERTICAL_NUDGE_SOURCE = -8;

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
          <svg
            viewBox="0 0 330 330"
            width={MARK_PX}
            height={MARK_PX}
            aria-hidden="true"
            className="block overflow-visible"
          >
            <path
              d="M0 0 H243 L328.5 86 H77 V119 H237 V186 H77 V330 H0 Z"
              fill="#FFFFFF"
              className={failed ? undefined : "f-lockup-f"}
            />
            <rect
              x="295"
              y="0"
              width="35"
              height="35"
              fill="#A78BFA"
              className={failed ? undefined : "f-mark-spark"}
            />
          </svg>

          <div
            className={failed ? "relative overflow-hidden" : "f-wordmark-in relative overflow-hidden"}
            style={{
              width: WORDMARK.w * SCALE,
              height: WORDMARK.h * SCALE,
              marginLeft: GAP_SOURCE * SCALE,
              marginTop: VERTICAL_NUDGE_SOURCE * SCALE,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/folio/folio-logo-dark.png"
              alt=""
              draggable={false}
              className="absolute max-w-none select-none"
              style={{
                width: 1600 * SCALE,
                height: 900 * SCALE,
                left: -WORDMARK.x * SCALE,
                top: -WORDMARK.y * SCALE,
              }}
            />
          </div>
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
            <div className="f-drawline-track mt-7 h-[2px] w-[140px] overflow-hidden rounded-full bg-white/10">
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
