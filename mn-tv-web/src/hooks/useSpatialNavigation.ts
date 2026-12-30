import { useEffect, useRef } from 'react';
import { tvAudio } from '../utils/tvAudio';

interface SpatialNavOptions {
  enabled: boolean;
  onBack?: () => boolean | void;
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    (el as HTMLElement).isContentEditable
  );
}

function getActiveScope(): { scope: ParentNode; isModal: boolean } {
  const modals = Array.from(document.querySelectorAll<HTMLElement>('[data-tv-modal="true"]'));
  if (modals.length > 0) {
    return { scope: modals[modals.length - 1], isModal: true };
  }
  return { scope: document, isModal: false };
}

function getVisibleFocusables(): HTMLElement[] {
  const { scope } = getActiveScope();

  return Array.from(scope.querySelectorAll<HTMLElement>('[data-tv-focusable="true"]')).filter(
    (el) => {
      if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false;
      if (el.closest('[aria-hidden="true"]')) return false;
      if (el.closest('.tv-screen-exit')) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 4 && rect.height > 4;
    }
  );
}

function getSectionElement(el: HTMLElement): HTMLElement | null {
  return el.closest<HTMLElement>('[data-tv-section]');
}

function isSameVisualRow(a: DOMRect, b: DOMRect): boolean {
  const overlapTop = Math.max(a.top, b.top);
  const overlapBottom = Math.min(a.bottom, b.bottom);
  const verticalOverlap = overlapBottom - overlapTop;
  const minHeight = Math.min(a.height, b.height);
  if (verticalOverlap >= minHeight * 0.35) return true;
  const aCy = a.top + a.height / 2;
  const bCy = b.top + b.height / 2;
  return Math.abs(aCy - bCy) <= Math.max(a.height, b.height) * 0.5;
}

function findHorizontalCandidate(
  current: HTMLElement,
  candidates: HTMLElement[],
  direction: 'ArrowLeft' | 'ArrowRight'
): HTMLElement | null {
  const from = current.getBoundingClientRect();
  const fromCx = from.left + from.width / 2;
  const fromCy = from.top + from.height / 2;
  const currentSection = getSectionElement(current);
  const isHeader = currentSection?.getAttribute('data-tv-section') === 'header';

  // Restrict horizontal movement strictly to the same section (if tagged) and same visual row
  const rowPool = candidates.filter((el) => {
    if (el === current) return false;
    const elSection = getSectionElement(el);
    if (currentSection && elSection !== currentSection) return false;
    const rect = el.getBoundingClientRect();
    if (isHeader) return true;
    return isSameVisualRow(from, rect);
  });

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of rowPool) {
    const to = el.getBoundingClientRect();
    const toCx = to.left + to.width / 2;
    const toCy = to.top + to.height / 2;
    const dx = toCx - fromCx;

    if (direction === 'ArrowRight' && dx <= 4) continue;
    if (direction === 'ArrowLeft' && dx >= -4) continue;

    const primary = Math.abs(dx);
    const secondary = Math.abs(toCy - fromCy);
    const score = primary + secondary * 2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

function pickNearestByX(pool: HTMLElement[], targetX: number): HTMLElement | null {
  let best: HTMLElement | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const el of pool) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const dist = Math.abs(cx - targetX);
    if (dist < bestDist) {
      bestDist = dist;
      best = el;
    }
  }
  return best;
}

function findVerticalCandidate(
  current: HTMLElement,
  candidates: HTMLElement[],
  direction: 'ArrowUp' | 'ArrowDown'
): HTMLElement | null {
  const from = current.getBoundingClientRect();
  const fromCx = from.left + from.width / 2;
  const fromCy = from.top + from.height / 2;
  const currentSection = getSectionElement(current);
  const { isModal } = getActiveScope();

  // 1. Inside a section: first try the next visual row within the SAME section (e.g., Apps / Library grids)
  if (currentSection && !isModal) {
    const sameSectionTargets = candidates.filter((el) => {
      if (el === current) return false;
      if (getSectionElement(el) !== currentSection) return false;
      const to = el.getBoundingClientRect();
      if (isSameVisualRow(from, to)) return false;
      const dy = to.top + to.height / 2 - fromCy;
      return direction === 'ArrowDown' ? dy > 6 : dy < -6;
    });

    if (sameSectionTargets.length > 0) {
      // Find the closest row vertically inside this section
      const sorted = sameSectionTargets.sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const dya = Math.abs(ra.top + ra.height / 2 - fromCy);
        const dyb = Math.abs(rb.top + rb.height / 2 - fromCy);
        return dya - dyb;
      });
      const nearestRowAnchor = sorted[0].getBoundingClientRect();
      const nearestRowItems = sameSectionTargets.filter((el) =>
        isSameVisualRow(nearestRowAnchor, el.getBoundingClientRect())
      );
      return pickNearestByX(nearestRowItems, fromCx);
    }

    // 2. Moving between ordered sections on the page (never skips a section!)
    const orderedSections: HTMLElement[] = [];
    for (const el of candidates) {
      const sec = getSectionElement(el);
      if (sec && !orderedSections.includes(sec)) {
        orderedSections.push(sec);
      }
    }

    const secIdx = orderedSections.indexOf(currentSection);
    if (secIdx !== -1) {
      const nextSecIdx = direction === 'ArrowDown' ? secIdx + 1 : secIdx - 1;
      if (nextSecIdx >= 0 && nextSecIdx < orderedSections.length) {
        const targetSection = orderedSections[nextSecIdx];
        const sectionItems = candidates.filter((el) => getSectionElement(el) === targetSection);
        if (sectionItems.length > 0) {
          // Entering header from content -> always land cleanly on the active navigation tab
          if (targetSection.getAttribute('data-tv-section') === 'header') {
            const activeTab = sectionItems.find((el) => el.getAttribute('aria-current') === 'page');
            if (activeTab) return activeTab;
            return pickNearestByX(sectionItems, fromCx);
          }

          // Entering Hero from header -> land cleanly on the Hero Spotlight title (first item)
          if (targetSection.getAttribute('data-tv-section') === 'home-hero') {
            return sectionItems[0];
          }

          // Pick the entry row of the target section (top row when going Down, bottom row when going Up)
          const sortedByY = [...sectionItems].sort((a, b) => {
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            return direction === 'ArrowDown' ? ra.top - rb.top : rb.bottom - ra.bottom;
          });
          const entryRowRect = sortedByY[0].getBoundingClientRect();
          const entryRowItems = sectionItems.filter((el) =>
            isSameVisualRow(entryRowRect, el.getBoundingClientRect())
          );

          // From header going down into first content section -> align horizontally or pick first card
          if (currentSection.getAttribute('data-tv-section') === 'header') {
            return pickNearestByX(entryRowItems, fromCx) ?? entryRowItems[0];
          }
          return pickNearestByX(entryRowItems, fromCx) ?? entryRowItems[0];
        }
      }
      return null;
    }
  }

  // 3. Fallback geometric vertical search (for modals & untagged containers)
  const verticalTargets = candidates.filter((el) => {
    if (el === current) return false;
    const to = el.getBoundingClientRect();
    if (isSameVisualRow(from, to)) return false;
    const dy = to.top + to.height / 2 - fromCy;
    return direction === 'ArrowDown' ? dy > 6 : dy < -6;
  });

  if (verticalTargets.length === 0) return null;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const el of verticalTargets) {
    const to = el.getBoundingClientRect();
    const dy = Math.abs(to.top + to.height / 2 - fromCy);
    const dx = Math.abs(to.left + to.width / 2 - fromCx);
    const score = dy + dx * 1.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

/**
 * Consistent section-aware, row-locked 2D D-pad spatial focus engine across
 * Header, Home, Apps, Library, Customize, Search, and all Modals.
 * Maintains .tv-focused for Android WebView 83 (no :focus-visible support).
 */
export function useSpatialNavigation({ enabled, onBack }: SpatialNavOptions) {
  const lastNonModalFocusRef = useRef<HTMLElement | null>(null);
  const wasModalOpenRef = useRef(false);

  // Maintain .tv-focused class consistently on focus changes
  useEffect(() => {
    const syncFocusClass = (e: FocusEvent) => {
      document.querySelectorAll('.tv-focused').forEach((el) => {
        if (el !== e.target) el.classList.remove('tv-focused');
      });
      const target = e.target as HTMLElement | null;
      if (target && target.getAttribute('data-tv-focusable') === 'true') {
        target.classList.add('tv-focused');
        if (!target.closest('[data-tv-modal="true"]')) {
          lastNonModalFocusRef.current = target;
        }
      }
    };
    const clearFocusClass = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      target?.classList.remove('tv-focused');
    };
    document.addEventListener('focusin', syncFocusClass);
    document.addEventListener('focusout', clearFocusClass);
    return () => {
      document.removeEventListener('focusin', syncFocusClass);
      document.removeEventListener('focusout', clearFocusClass);
    };
  }, []);

  // Automatically place focus inside newly opened modals and restore focus on close
  useEffect(() => {
    if (!enabled) return;

    const checkModalTransition = () => {
      const { isModal } = getActiveScope();
      if (isModal && !wasModalOpenRef.current) {
        wasModalOpenRef.current = true;
        window.requestAnimationFrame(() => {
          const active = document.activeElement as HTMLElement | null;
          const focusables = getVisibleFocusables();
          const inModal = active && active.closest('[data-tv-modal="true"]');
          if (!inModal && focusables.length > 0) {
            focusables[0].focus({ preventScroll: true });
          }
        });
      } else if (!isModal && wasModalOpenRef.current) {
        wasModalOpenRef.current = false;
        window.requestAnimationFrame(() => {
          const prev = lastNonModalFocusRef.current;
          if (prev && document.contains(prev) && !prev.closest('.tv-screen-exit')) {
            prev.focus({ preventScroll: true });
          } else {
            const activeTab = document.querySelector<HTMLElement>('[aria-current="page"]');
            (activeTab ?? getVisibleFocusables()[0])?.focus({ preventScroll: true });
          }
        });
      }
    };

    const observer = new MutationObserver(checkModalTransition);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    // Ensure initial focus lands cleanly on the active navigation tab on TV boot
    const initTimer = window.setTimeout(() => {
      const active = document.activeElement as HTMLElement | null;
      if (!active || active === document.body) {
        const homeTab = document.querySelector<HTMLElement>('[aria-current="page"]');
        const first = homeTab ?? getVisibleFocusables()[0];
        first?.focus({ preventScroll: true });
      }
    }, 180);

    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;

      if (isEditableElement(active)) {
        const input = active as HTMLInputElement;
        if (
          input.tagName === 'INPUT' &&
          input.type === 'range' &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          return;
        }
        if (
          input.tagName === 'INPUT' &&
          input.type !== 'range' &&
          e.key !== 'Escape' &&
          e.key !== 'ArrowDown'
        ) {
          return;
        }
        if (input.tagName === 'SELECT' || input.tagName === 'TEXTAREA') {
          return;
        }
      }

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        const focusables = getVisibleFocusables();
        if (focusables.length === 0) return;

        if (
          active?.getAttribute('data-tv-reorder-active') === 'true' &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          return;
        }

        e.preventDefault();

        const isFromInput = isEditableElement(active) && active !== null;
        const activeIsValid =
          active !== null && (focusables.includes(active) || isFromInput);

        if (!activeIsValid) {
          const fallback =
            document.querySelector<HTMLElement>('[aria-current="page"]') ?? focusables[0];
          if (fallback && focusables.includes(fallback)) {
            fallback.focus({ preventScroll: true });
          } else {
            focusables[0].focus({ preventScroll: true });
          }
          tvAudio.playFocusTick();
          return;
        }

        const next =
          e.key === 'ArrowLeft' || e.key === 'ArrowRight'
            ? findHorizontalCandidate(active, focusables, e.key)
            : findVerticalCandidate(active, focusables, e.key);

        if (next) {
          next.focus({ preventScroll: true });
          try {
            next.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
          } catch {
            next.scrollIntoView(false);
          }
          tvAudio.playFocusTick();
        }
      } else if ((e.key === 'Backspace' || e.key === 'Escape') && !isEditableElement(active) && onBack) {
        e.preventDefault();
        onBack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, onBack]);
}
