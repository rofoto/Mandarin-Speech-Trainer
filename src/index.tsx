import * as React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(React.createElement(App));
}

// Expose for debugging
(window as any).__APP_RENDER__ = () => {
  const r = createRoot(container!);
  r.render(React.createElement(App));
};
