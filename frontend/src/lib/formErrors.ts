export type FieldErrorMap = Record<string, string>;

export interface ExtractedLaravelError {
  status?: number;
  message: string;
  fieldErrors: FieldErrorMap;
}

export interface ExtractLaravelErrorsOptions {
  fallbackMessage?: string;
  translateMessage?: (text: string, field?: string) => string;
}

interface LaravelErrorResponseShape {
  response?: {
    status?: number;
    data?: {
      message?: unknown;
      errors?: unknown;
      data?: unknown;
    };
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeErrorValue(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string" && item.trim()) {
        return item.trim();
      }
    }
  }
  return null;
}

function looksLikeValidationMap(record: Record<string, unknown>): boolean {
  const entries = Object.entries(record);
  if (entries.length === 0) return false;
  return entries.some(([, val]) => normalizeErrorValue(val) !== null);
}

/**
 * Extracts and normalizes validation errors from Laravel HTTP 422/429/4xx responses.
 * Supports both Laravel's standard `errors` object and custom controller `data` maps.
 */
export function extractLaravelErrors(
  error: unknown,
  options: ExtractLaravelErrorsOptions = {}
): ExtractedLaravelError {
  const {
    fallbackMessage = "Terjadi kesalahan. Silakan periksa kembali isian Anda.",
    translateMessage,
  } = options;

  const axiosErr = error as LaravelErrorResponseShape | undefined;
  const status = axiosErr?.response?.status;
  const payload = axiosErr?.response?.data;

  const rawTopMessage =
    typeof payload?.message === "string" && payload.message.trim()
      ? payload.message.trim()
      : "";

  const fieldErrors: FieldErrorMap = {};

  const absorbMap = (candidate: unknown) => {
    if (!isPlainRecord(candidate) || !looksLikeValidationMap(candidate)) return;
    for (const [field, rawVal] of Object.entries(candidate)) {
      if (fieldErrors[field]) continue;
      const firstMsg = normalizeErrorValue(rawVal);
      if (firstMsg) {
        fieldErrors[field] = translateMessage ? translateMessage(firstMsg, field) : firstMsg;
      }
    }
  };

  // Standard Laravel FormRequest / Validator response (`errors`) + custom controller map (`data`)
  absorbMap(payload?.errors);
  absorbMap(payload?.data);

  const firstFieldMessage = Object.values(fieldErrors)[0];
  const isGenericLaravelMessage =
    rawTopMessage === "The given data was invalid." ||
    /^The .+ field is required\./i.test(rawTopMessage);

  let resolvedMessage = fallbackMessage;
  if (status === 429) {
    resolvedMessage =
      rawTopMessage ||
      "Terlalu banyak percobaan dalam waktu singkat. Silakan tunggu beberapa menit sebelum mencoba lagi.";
  } else if (firstFieldMessage) {
    resolvedMessage = firstFieldMessage;
  } else if (rawTopMessage && !isGenericLaravelMessage) {
    resolvedMessage = translateMessage ? translateMessage(rawTopMessage) : rawTopMessage;
  }

  return {
    status,
    message: resolvedMessage,
    fieldErrors,
  };
}
