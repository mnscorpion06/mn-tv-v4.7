// Lightweight polyfills for Android System WebView 83 (Chromium 83)
if (typeof (Object as unknown as { hasOwn?: unknown }).hasOwn !== 'function') {
  (Object as unknown as { hasOwn: (o: object, k: PropertyKey) => boolean }).hasOwn = (o, k) =>
    Object.prototype.hasOwnProperty.call(o, k);
}
if (typeof (Array.prototype as unknown as { at?: unknown }).at !== 'function') {
  // eslint-disable-next-line no-extend-native
  Object.defineProperty(Array.prototype, 'at', {
    value: function (n: number) {
      const i = Math.trunc(n) || 0;
      const idx = i < 0 ? this.length + i : i;
      if (idx < 0 || idx >= this.length) return undefined;
      return this[idx];
    },
    writable: true,
    configurable: true,
  });
}
if (typeof (String.prototype as unknown as { replaceAll?: unknown }).replaceAll !== 'function') {
  // eslint-disable-next-line no-extend-native
  Object.defineProperty(String.prototype, 'replaceAll', {
    value: function (search: string | RegExp, replacement: string) {
      if (search instanceof RegExp) {
        return this.replace(search, replacement);
      }
      return this.split(search).join(replacement);
    },
    writable: true,
    configurable: true,
  });
}
if (typeof (globalThis as unknown as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as unknown as { structuredClone: <T>(v: T) => T }).structuredClone = (v) =>
    JSON.parse(JSON.stringify(v));
}

import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
