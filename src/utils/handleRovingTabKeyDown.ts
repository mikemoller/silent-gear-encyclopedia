import type { KeyboardEvent } from 'react';

export function handleRovingTabKeyDown<T>(
  e: KeyboardEvent,
  items: readonly T[],
  currentIndex: number,
  onSelect: (item: T) => void
): void {
  if (items.length === 0) return;
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    onSelect(items[(currentIndex + 1) % items.length]);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    onSelect(items[(currentIndex - 1 + items.length) % items.length]);
  } else if (e.key === 'Home') {
    e.preventDefault();
    onSelect(items[0]);
  } else if (e.key === 'End') {
    e.preventDefault();
    onSelect(items[items.length - 1]);
  }
}
