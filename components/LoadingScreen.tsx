"use client";

type Props = {
  state: "loading" | "ready" | "error";
  error?: string | null;
  onRetry?: () => void;
};

/*
 * Lockup geometry, measured from folio-logo-dark.png (1600x900):
 * the mark is the white F plus the floating purple square (no tile), spanning
 * x 230..560 y 285..615; the wordmark spans x 680..1139 y 361..523.
 *
 * The F is drawn as vector SVG in a 330x330 box (lockup coordinates minus
 * 230,285) with the square at x 295..330 y 0..35, so the square can fly in on
 * its own and land exactly where the static lockup has it. The wordmark is
 * cropped from the approved dark lockup image with CSS. The finished lockup
 * therefore matches folio-logo-dark.png exactly.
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
      className={`folio-splash fixed inset-0 z-[100] grid place-items-center bg-[#1e1e1e] ${
        state === "ready" ? "folio-splash-out pointer-events-none" : ""
      }`}
      role={failed ? "alert" : "status"}
      aria-live="polite"
      aria-busy={state === "loading"}
    >
      <div className="flex flex-col items-center">
        <div className="flex items-center" role="img" aria-label="Folio">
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
              className={failed ? undefined : "folio-lockup-f"}
            />
            <rect
              x="295"
              y="0"
              width="35"
              height="35"
              fill="#A78BFA"
              className={failed ? undefined : "folio-mark-spark"}
            />
          </svg>

          <div
            className={failed ? "relative overflow-hidden" : "folio-wordmark-in relative overflow-hidden"}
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
          <div className="mt-6 flex max-w-[300px] flex-col items-center text-center">
            <p className="text-[11.5px] leading-relaxed text-ink-500">
              {error || "Folio could not open your workspace."}
            </p>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="folio-press mt-4 rounded-[3px] border border-ink-800 px-2.5 py-[5px] text-[11.5px] text-ink-300 hover:bg-ink-800 hover:text-ink-100"
              >
                Try again
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="folio-drawline-track mt-7 h-[2px] w-[140px] overflow-hidden rounded-full bg-ink-800">
              <div className="folio-drawline-bar h-full w-full bg-accent-soft" />
            </div>
            <div className="folio-caption-in mt-3 pl-[0.18em] text-[10px] uppercase tracking-[0.18em] text-ink-600">
              Opening workspace
            </div>
          </>
        )}
      </div>

      {/* Quiet maker credit: small, muted and well below the Folio logo. */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-7 flex justify-center ${
          failed ? "" : "folio-caption-in"
        }`}
        style={failed ? undefined : { animationDelay: "1050ms" }}
      >
        <span className="flex items-center gap-[6px] text-[9.5px] font-medium uppercase tracking-[0.18em] text-[#e4e4e7]/30">
          <svg
            viewBox="0 0 12 12"
            width={9}
            height={9}
            aria-hidden="true"
            className="block shrink-0 opacity-80"
          >
            <rect x="1" y="1" width="7" height="7" rx="1" fill="currentColor" />
            <rect x="8" y="8" width="3" height="3" rx="0.7" fill="currentColor" />
          </svg>
          A Forma tool
        </span>
      </div>
    </div>
  );
}
