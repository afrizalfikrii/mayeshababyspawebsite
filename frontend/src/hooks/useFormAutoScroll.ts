import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { FieldErrorMap } from "@/lib/formErrors";

export interface ScrollToFirstErrorOptions {
  fieldErrors: FieldErrorMap;
  fieldOrder?: string[];
  fieldRefs?: Record<string, HTMLElement | null>;
  rootRef?: RefObject<HTMLElement | null>;
  containerRef?: RefObject<HTMLElement | null>;
  alertRef?: RefObject<HTMLElement | null>;
  scrollToTopOnGeneral?: boolean;
  delayMs?: number;
  focus?: boolean;
}

const HONEYPOT_FIELDS = new Set(["website", "hp-website"]);

function escapeAttrValue(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }
  return value.replace(/["\\]/g, "\\$&");
}

function isHoneypotElement(el: HTMLElement): boolean {
  if (el.dataset.honeypot === "true" || el.id === "hp-website") {
    return true;
  }
  if (el.closest('[data-honeypot="true"], [aria-hidden="true"]')) {
    return true;
  }
  if (
    el.tagName === "INPUT" &&
    HONEYPOT_FIELDS.has(el.getAttribute("name") ?? "") &&
    el.getAttribute("tabindex") === "-1"
  ) {
    return true;
  }
  return false;
}

function isHiddenOrDisabled(el: HTMLElement): boolean {
  if (el.classList.contains("sr-only")) return true;
  if (el instanceof HTMLInputElement && el.type === "hidden") return true;
  if ("disabled" in el && Boolean((el as HTMLButtonElement).disabled)) return true;
  if (el.getAttribute("aria-hidden") === "true") return true;
  return false;
}

function findFieldElement(
  field: string,
  fieldRefs?: Record<string, HTMLElement | null>,
  root?: HTMLElement | null
): HTMLElement | null {
  if (HONEYPOT_FIELDS.has(field)) return null;

  const directRef = fieldRefs?.[field];
  if (directRef && !isHoneypotElement(directRef)) {
    return directRef;
  }

  const scope: ParentNode = root ?? document;
  const escaped = escapeAttrValue(field);
  const selectors = [
    `[data-field="${escaped}"]`,
    `#${escaped}`,
    `[name="${escaped}"]`,
  ];

  for (const selector of selectors) {
    const match = scope.querySelector<HTMLElement>(selector);
    if (match && !isHoneypotElement(match)) {
      return match;
    }
  }

  return null;
}

function findFocusableTarget(el: HTMLElement): HTMLElement | null {
  if (isHoneypotElement(el)) return null;

  // Prefer the first visible interactive control inside a field wrapper
  const innerControls = el.querySelectorAll<HTMLElement>(
    'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  for (const ctrl of innerControls) {
    if (!isHoneypotElement(ctrl) && !isHiddenOrDisabled(ctrl)) {
      return ctrl;
    }
  }

  if (!isHiddenOrDisabled(el)) {
    const tag = el.tagName;
    if (
      tag === "INPUT" ||
      tag === "SELECT" ||
      tag === "TEXTAREA" ||
      tag === "BUTTON" ||
      el.hasAttribute("tabindex")
    ) {
      return el;
    }
  }

  return null;
}

function getPreferredBehavior(): ScrollBehavior {
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return "auto";
  }
  return "smooth";
}

function executeScrollAndFocus(options: ScrollToFirstErrorOptions): void {
  const {
    fieldErrors,
    fieldOrder,
    fieldRefs,
    rootRef,
    containerRef,
    alertRef,
    scrollToTopOnGeneral = true,
    focus = true,
  } = options;

  const root = rootRef?.current ?? containerRef?.current ?? null;
  const errorKeys = Object.keys(fieldErrors).filter((k) => Boolean(fieldErrors[k]) && !HONEYPOT_FIELDS.has(k));

  const candidates: Array<{ key: string; el: HTMLElement }> = [];
  for (const key of errorKeys) {
    const el = findFieldElement(key, fieldRefs, root);
    if (el) {
      candidates.push({ key, el });
    }
  }

  let target: HTMLElement | null = null;

  if (candidates.length > 0) {
    if (fieldOrder && fieldOrder.length > 0) {
      const orderMap = new Map(fieldOrder.map((name, idx) => [name, idx]));
      candidates.sort((a, b) => {
        const idxA = orderMap.get(a.key);
        const idxB = orderMap.get(b.key);
        if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
        if (idxA !== undefined) return -1;
        if (idxB !== undefined) return 1;
        const pos = a.el.compareDocumentPosition(b.el);
        return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
    } else {
      candidates.sort((a, b) => {
        if (a.el === b.el) return 0;
        const pos = a.el.compareDocumentPosition(b.el);
        return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
    }
    target = candidates[0].el;
  }

  const behavior = getPreferredBehavior();

  if (target) {
    target.scrollIntoView({ behavior, block: "center", inline: "nearest" });
    if (focus) {
      const focusEl = findFocusableTarget(target);
      focusEl?.focus({ preventScroll: true });
    }
    return;
  }

  if (scrollToTopOnGeneral) {
    if (containerRef?.current) {
      containerRef.current.scrollTo({ top: 0, behavior });
    } else if (alertRef?.current) {
      alertRef.current.scrollIntoView({ behavior, block: "center", inline: "nearest" });
    }
    if (focus && alertRef?.current) {
      alertRef.current.focus({ preventScroll: true });
    }
  }
}

/**
 * Scrolls to the first invalid form field (or top alert in modals) inside requestAnimationFrame.
 * Returns a cleanup callback to cancel pending animation/timeout handles.
 */
export function scrollToFirstError(options: ScrollToFirstErrorOptions): () => void {
  let timeoutId: number | undefined;
  let rafId: number | undefined;
  let cancelled = false;

  const scheduleRaf = () => {
    if (cancelled) return;
    rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      executeScrollAndFocus(options);
    });
  };

  if (options.delayMs && options.delayMs > 0) {
    timeoutId = window.setTimeout(scheduleRaf, options.delayMs);
  } else {
    scheduleRaf();
  }

  return () => {
    cancelled = true;
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    if (rafId !== undefined) window.cancelAnimationFrame(rafId);
  };
}

/**
 * Hook wrapper around `scrollToFirstError` that automatically cancels pending frames on unmount.
 */
export function useFormAutoScroll() {
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
    };
  }, []);

  const triggerScrollToError = useCallback((options: ScrollToFirstErrorOptions) => {
    cancelRef.current?.();
    cancelRef.current = scrollToFirstError(options);
  }, []);

  return { scrollToFirstError: triggerScrollToError };
}
