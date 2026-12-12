import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './app/styles/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { useTelemetry } from './entities/telemetry/store';
import { initBackend } from './shared/api';

async function bootstrap() {
  const root = createRoot(document.getElementById('root')!);
  try {
    const backend = await initBackend(() => import('./app/demo/demoBackend').then((m) => new m.DemoBackend()));
    // The line configuration is needed by every screen, so it is loaded before the first render.
    useTelemetry.getState().setUnits(await backend.getUnits());
  } catch (error) {
    root.render(<p style={{ padding: 24 }}>Не удалось загрузить конфигурацию линии: {String(error)}</p>);
    return;
  }
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void bootstrap();
