'use client';

import { useEffect } from 'react';

const HIDE_DELAY_MS = 2000;
const FADE_DURATION_MS = 600;
const MIN_THUMB_SIZE = 20;
const VERTICAL_SCROLLBAR_OFFSET_X = 2;

interface ScrollIndicators {
  vertical: HTMLDivElement;
  horizontal: HTMLDivElement;
  hideTimer?: ReturnType<typeof setTimeout>;
  removeTimer?: ReturnType<typeof setTimeout>;
}

export function GlobalScrollbarController() {
  useEffect(() => {
    const indicators = new Map<Element, ScrollIndicators>();

    const createIndicator = (
      axis: 'vertical' | 'horizontal',
      container: HTMLElement,
    ) => {
      const indicator = document.createElement('div');
      indicator.className = 'global-scroll-indicator is-visible';
      indicator.dataset.axis = axis;
      indicator.setAttribute('aria-hidden', 'true');
      indicator.dataset.container = container.tagName.toLowerCase();
      container.append(indicator);
      return indicator;
    };

    const updateIndicators = (element: Element, state: ScrollIndicators) => {
      const isRoot =
        element === document.documentElement ||
        element === document.body ||
        element === document.scrollingElement;
      const rect = isRoot
        ? {
            top: 0,
            left: 0,
            right: window.innerWidth,
            bottom: window.innerHeight,
            width: window.innerWidth,
            height: window.innerHeight,
          }
        : element.getBoundingClientRect();
      const dialog = element.closest('dialog[open]');
      const containerRect = dialog?.getBoundingClientRect();
      const offsetTop = containerRect?.top ?? 0;
      const offsetLeft = containerRect?.left ?? 0;
      const direction = getComputedStyle(element).direction;
      const verticalRange = element.scrollHeight - element.clientHeight;
      const horizontalRange = element.scrollWidth - element.clientWidth;

      if (verticalRange > 0 && rect.height > 0) {
        const thumbHeight = Math.min(
          rect.height,
          Math.max(
            MIN_THUMB_SIZE,
            (rect.height * element.clientHeight) / element.scrollHeight,
          ),
        );
        const thumbTop =
          rect.top -
          offsetTop +
          (element.scrollTop / verticalRange) * (rect.height - thumbHeight);
        const vertical = state.vertical;
        vertical.style.display = 'block';
        vertical.style.width = '3px';
        vertical.style.height = `${thumbHeight}px`;
        vertical.style.top = `${thumbTop}px`;
        vertical.style.bottom = 'auto';
        vertical.style.left =
          direction === 'rtl' ? `${rect.left - offsetLeft + 2}px` : 'auto';
        vertical.style.right =
          direction === 'rtl'
            ? 'auto'
            : `${(containerRect?.right ?? window.innerWidth) - rect.right + 2}px`;
        vertical.style.transform = `translateX(${VERTICAL_SCROLLBAR_OFFSET_X}px)`;
      } else {
        state.vertical.style.display = 'none';
      }

      if (horizontalRange > 0 && rect.width > 0) {
        const thumbWidth = Math.min(
          rect.width,
          Math.max(
            MIN_THUMB_SIZE,
            (rect.width * element.clientWidth) / element.scrollWidth,
          ),
        );
        const thumbLeft =
          rect.left -
          offsetLeft +
          (element.scrollLeft / horizontalRange) * (rect.width - thumbWidth);
        const horizontal = state.horizontal;
        horizontal.style.display = 'block';
        horizontal.style.width = `${thumbWidth}px`;
        horizontal.style.height = '3px';
        horizontal.style.left = `${thumbLeft}px`;
        horizontal.style.right = 'auto';
        horizontal.style.top = 'auto';
        horizontal.style.bottom = `${(containerRect?.bottom ?? window.innerHeight) - rect.bottom + 2}px`;
      } else {
        state.horizontal.style.display = 'none';
      }
    };

    const getScrollElement = (target: EventTarget | null): Element | null => {
      if (
        target === document ||
        target === window ||
        target === document.documentElement ||
        target === document.body
      ) {
        return document.scrollingElement;
      }
      return target instanceof Element ? target : null;
    };

    const handleScroll = (event: Event) => {
      const element = getScrollElement(event.target);
      if (!element) return;

      let state = indicators.get(element);
      if (!state) {
        const container =
          element.closest<HTMLDialogElement>('dialog[open]') ?? document.body;
        state = {
          vertical: createIndicator('vertical', container),
          horizontal: createIndicator('horizontal', container),
        };
        indicators.set(element, state);
      }

      const activeState = state;
      if (activeState.hideTimer) clearTimeout(activeState.hideTimer);
      if (activeState.removeTimer) clearTimeout(activeState.removeTimer);
      activeState.vertical.classList.add('is-visible');
      activeState.horizontal.classList.add('is-visible');
      updateIndicators(element, activeState);
      for (const [scrolledElement, indicatorsForElement] of indicators) {
        if (scrolledElement !== element) {
          updateIndicators(scrolledElement, indicatorsForElement);
        }
      }

      activeState.hideTimer = setTimeout(() => {
        activeState.vertical.classList.remove('is-visible');
        activeState.horizontal.classList.remove('is-visible');
        activeState.removeTimer = setTimeout(() => {
          activeState.vertical.remove();
          activeState.horizontal.remove();
          indicators.delete(element);
        }, FADE_DURATION_MS);
      }, HIDE_DELAY_MS);
    };

    const handleResize = () => {
      for (const [element, state] of indicators) {
        updateIndicators(element, state);
      }
    };

    document.addEventListener('scroll', handleScroll, {
      capture: true,
      passive: true,
    });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      document.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      for (const [element, state] of indicators) {
        if (state.hideTimer) clearTimeout(state.hideTimer);
        if (state.removeTimer) clearTimeout(state.removeTimer);
        state.vertical.remove();
        state.horizontal.remove();
        indicators.delete(element);
      }
    };
  }, []);

  return null;
}
