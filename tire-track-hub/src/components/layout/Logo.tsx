import { cn } from "@/lib/utils";

/**
 * KHATER brand logo — a faithful, theme-aware recreation of the brand artwork:
 * the "KHATER" wordmark + a divider + the red Arabic mark "خاطر" + tagline.
 *
 * To use the real image asset instead: drop the file into `public/`
 * (e.g. `public/khater-logo.png` or `.svg`) and set `LOGO_SRC` to its path.
 * When set, the image is shown — on a white plate on dark surfaces (`onDark`)
 * because the artwork is black-on-white.
 */
const LOGO_SRC = ""; // e.g. "/khater-logo.png" once the asset is added to /public

interface LogoProps {
  /** "full" = wordmark + Arabic mark + tagline. "compact" = the red Arabic mark only. */
  variant?: "full" | "compact";
  /** Set when placed on an always-dark surface AND using an image asset (adds a white plate). */
  onDark?: boolean;
  className?: string;
}

const Logo = ({ variant = "full", onDark, className }: LogoProps) => {
  // Real asset configured — render the image (white plate on dark surfaces).
  if (LOGO_SRC) {
    const img = (
      <img
        src={LOGO_SRC}
        alt="KHATER — Tires, Batteries & Wheels"
        className={cn("w-auto object-contain", variant === "compact" ? "h-8" : "h-10")}
      />
    );
    return onDark ? (
      <div className={cn("inline-flex items-center rounded-lg bg-white px-2.5 py-1.5", className)}>{img}</div>
    ) : (
      <div className={cn("inline-flex items-center", className)}>{img}</div>
    );
  }

  // Compact: the red Arabic mark only (mobile top bar).
  if (variant === "compact") {
    return (
      <span dir="rtl" className={cn("font-arabic text-2xl font-extrabold leading-none text-primary", className)}>
        خاطر
      </span>
    );
  }

  // Full lockup — KHATER │ خاطر  +  tagline. Forced LTR so it matches the fixed brand artwork
  // (KHATER on the left, Arabic mark on the right) even when the app is in Arabic/RTL.
  return (
    <div dir="ltr" className={cn("flex flex-col text-current", className)}>
      <div className="flex items-center gap-2">
        <span className="text-lg font-extrabold uppercase leading-none tracking-tight">KHATER</span>
        <span className="h-6 w-px shrink-0 bg-current opacity-25" />
        <span dir="rtl" className="font-arabic text-2xl font-extrabold leading-none text-primary">
          خاطر
        </span>
      </div>
      <span className="mt-1.5 whitespace-nowrap text-[8px] font-semibold uppercase tracking-[0.14em] opacity-55">
        Tires &amp; Batteries &amp; Wheels
      </span>
    </div>
  );
};

export default Logo;
