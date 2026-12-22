import { useLayoutEffect, type RefObject } from 'react';

/**
 * Keeps a full-height element as tall as what can be seen while a phone's
 * keyboard is open, so that whatever stands at its foot stands on the keyboard.
 *
 * iOS reduces the visual viewport for its keyboard without resizing the
 * layout viewport. The element carries `data-keyboard` for as long as the
 * keyboard is there, and `--keyboard` on the document is how much of the
 * shell it covers, for what does not stand in the element. Never while a
 * user is pinch-zooming.
 */
export function useKeyboardFit(ref: RefObject<HTMLElement>, active = true): void {
  useLayoutEffect(() => {
    const port = ref.current,
      view = window.visualViewport,
      shell = port?.parentElement;
    if (!active || !port || !shell || !view) return;
    // Some browsers resize the entire layout. Retain the height from before
    // the keyboard until it returns, including the blur before a tap.
    let fullHeight = view.height;
    const cover = (height: number) => {
      if (height > 0) document.documentElement.style.setProperty('--keyboard', height + 'px');
      else document.documentElement.style.removeProperty('--keyboard');
    };
    const fit = () => {
      if (!port.hasAttribute('data-keyboard') && !port.querySelector('input:focus')) fullHeight = view.height;
      const keyboard = view.scale === 1 && Math.max(shell.clientHeight, fullHeight) - view.height > 100;
      port.toggleAttribute('data-keyboard', keyboard);
      port.style.height = keyboard ? view.height + 'px' : '';
      port.style.top = keyboard ? view.offsetTop + 'px' : '';
      cover(keyboard ? shell.clientHeight - view.height - view.offsetTop : 0);
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
      port.removeAttribute('data-keyboard');
      port.style.height = '';
      port.style.top = '';
      cover(0);
    };
  }, [active, ref]);
}
