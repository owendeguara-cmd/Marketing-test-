import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';

// jsdom does not ship SubtleCrypto; the snapshot integrity hash depends on it.
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
}

// Recharts measures its container, which jsdom reports as 0x0. Give it a size so
// charts actually render children in component tests.
Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 1024 });
Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 480 });

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
