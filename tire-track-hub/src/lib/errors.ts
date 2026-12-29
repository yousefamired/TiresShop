import { toast } from "sonner";

/**
 * Error codes returned by the backend error envelope:
 *   { code, message, timestamp, fieldErrors }
 * Plus two client-side codes for transport/parse failures.
 */
export type ApiErrorCode =
  | "VALIDATION_FAILED"
  | "INVALID_REQUEST"
  | "INVALID_PARAMETER"
  | "NOT_FOUND"
  | "INTERNAL_ERROR"
  | "NETWORK_ERROR"
  | "UNKNOWN";

const KNOWN_CODES: ApiErrorCode[] = [
  "VALIDATION_FAILED",
  "INVALID_REQUEST",
  "INVALID_PARAMETER",
  "NOT_FOUND",
  "INTERNAL_ERROR",
];

/** Structured error thrown by every failed API call. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  /** Raw message from the backend (usually English, may contain specifics). */
  readonly serverMessage: string;
  /** Field-level validation messages, keyed by field name. */
  readonly fieldErrors: Record<string, string>;

  constructor(
    code: ApiErrorCode,
    status: number,
    serverMessage: string,
    fieldErrors: Record<string, string> = {}
  ) {
    super(serverMessage || code);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.serverMessage = serverMessage;
    this.fieldErrors = fieldErrors;
  }
}

interface ErrorBody {
  code?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

/** Map an HTTP status to a code when the body has none. */
function codeFromStatus(status: number): ApiErrorCode {
  switch (status) {
    case 400:
      return "INVALID_REQUEST";
    case 404:
      return "NOT_FOUND";
    case 422:
      return "VALIDATION_FAILED";
    case 500:
    case 502:
    case 503:
    case 504:
      return "INTERNAL_ERROR";
    default:
      return "UNKNOWN";
  }
}

function normalizeCode(raw: string | undefined, status: number): ApiErrorCode {
  if (raw && (KNOWN_CODES as string[]).includes(raw)) {
    return raw as ApiErrorCode;
  }
  return codeFromStatus(status);
}

/** Build an ApiError from a non-ok fetch Response. */
export async function apiErrorFromResponse(response: Response): Promise<ApiError> {
  let body: ErrorBody = {};
  const raw = await response.text().catch(() => "");
  if (raw) {
    try {
      body = JSON.parse(raw) as ErrorBody;
    } catch {
      body = { message: raw };
    }
  }
  const code = normalizeCode(body.code, response.status);
  return new ApiError(code, response.status, body.message ?? "", body.fieldErrors ?? {});
}

/* ------------------------------------------------------------------ */
/* Bilingual, user-facing messages                                     */
/* ------------------------------------------------------------------ */

type Lang = "en" | "ar";

function currentLang(): Lang {
  try {
    return localStorage.getItem("language") === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

const TITLES: Record<ApiErrorCode, Record<Lang, string>> = {
  VALIDATION_FAILED: {
    en: "Please check the highlighted fields",
    ar: "يرجى مراجعة الحقول المطلوبة",
  },
  INVALID_REQUEST: {
    en: "The request could not be completed",
    ar: "تعذّر إتمام الطلب",
  },
  INVALID_PARAMETER: {
    en: "Some information is invalid",
    ar: "بعض البيانات المُدخلة غير صحيحة",
  },
  NOT_FOUND: {
    en: "Item not found",
    ar: "العنصر غير موجود",
  },
  INTERNAL_ERROR: {
    en: "Something went wrong",
    ar: "حدث خطأ ما",
  },
  NETWORK_ERROR: {
    en: "Can't reach the server",
    ar: "تعذّر الوصول إلى الخادم",
  },
  UNKNOWN: {
    en: "Unexpected error",
    ar: "خطأ غير متوقع",
  },
};

/** Generic descriptions used when the server has no user-safe detail. */
const FALLBACK_DESC: Partial<Record<ApiErrorCode, Record<Lang, string>>> = {
  INTERNAL_ERROR: {
    en: "A server error occurred. Please try again later.",
    ar: "حدث خطأ في الخادم. يرجى المحاولة مرة أخرى لاحقًا.",
  },
  NETWORK_ERROR: {
    en: "Please check your internet connection and try again.",
    ar: "يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.",
  },
  UNKNOWN: {
    en: "Please try again.",
    ar: "يرجى المحاولة مرة أخرى.",
  },
};

/** Codes whose raw server message is user-relevant and safe to display. */
const SHOW_SERVER_MESSAGE: Partial<Record<ApiErrorCode, boolean>> = {
  INVALID_REQUEST: true,
  INVALID_PARAMETER: true,
  NOT_FOUND: true,
};

/**
 * Convert any thrown value into a localized { title, description } pair.
 * Falls back gracefully for plain Errors and non-Error values.
 */
export function getErrorContent(error: unknown): { title: string; description?: string } {
  const lang = currentLang();

  if (error instanceof ApiError) {
    const title = TITLES[error.code][lang];
    let description: string | undefined;

    if (error.code === "VALIDATION_FAILED") {
      const fields = Object.values(error.fieldErrors).filter(Boolean);
      description = fields.length > 0 ? fields.join(" • ") : error.serverMessage || undefined;
    } else if (SHOW_SERVER_MESSAGE[error.code] && error.serverMessage) {
      description = error.serverMessage;
    } else {
      description = FALLBACK_DESC[error.code]?.[lang];
    }

    return { title, description };
  }

  // Unknown/plain error: keep it friendly, don't leak stack traces.
  return {
    title: TITLES.UNKNOWN[lang],
    description: FALLBACK_DESC.UNKNOWN?.[lang],
  };
}

/**
 * Show a localized error toast for any thrown value.
 * Same-code errors share a toast id so a flurry of failures collapses
 * into a single message instead of stacking.
 */
export function showApiError(error: unknown): void {
  const { title, description } = getErrorContent(error);
  const id = error instanceof ApiError ? `err-${error.code}` : "err-unknown";
  toast.error(title, { id, description });
}
