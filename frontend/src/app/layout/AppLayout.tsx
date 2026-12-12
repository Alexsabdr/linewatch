import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useTelemetry } from '@/entities/telemetry/store';
import { SoundToggle } from '@/features/alarm-sound/SoundToggle';
import { CommandPalette } from '@/features/command-palette/CommandPalette';
import type { Command } from '@/features/command-palette/search';
import { useTheme } from '@/features/theme/useTheme';
import { Toaster } from '@/features/toasts/Toaster';
import { isDemo } from '@/shared/config/env';
import type { LayoutContext } from '@/shared/lib/layoutContext';
import { Button } from '@/shared/ui';
import { LogoMark, MoonIcon, SearchIcon, SunIcon } from '@/shared/ui/icons';
import { useLiveStream } from '../useLiveStream';
import styles from './AppLayout.module.css';

function useClock(): string {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now.toLocaleTimeString('ru-RU');
}

export function AppLayout() {
  useLiveStream();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const clock = useClock();
  const connection = useTelemetry((s) => s.connection);
  const units = useTelemetry((s) => s.units);
  const snapshot = useTelemetry((s) => s.snapshot);
  const critical = units.filter((u) => snapshot?.units.find((s) => s.unitId === u.id)?.status === 'CRITICAL');

  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'dashboard',
        title: 'Обзор линии',
        hint: 'страница',
        keywords: 'главная мнемосхема',
        run: () => navigate('/'),
      },
      {
        id: 'journal',
        title: 'Журнал инцидентов',
        hint: 'страница',
        keywords: 'события аварии',
        run: () => navigate('/incidents'),
      },
      {
        id: 'open-critical',
        title: 'Новые аварии',
        hint: 'фильтр',
        keywords: 'critical открытые',
        run: () => navigate('/incidents?status=OPEN&severity=CRITICAL'),
      },
      { id: 'theme', title: theme === 'dark' ? 'Светлая тема' : 'Тёмная тема', hint: 'вид', run: toggle },
      ...units.map((u) => ({
        id: `unit-${u.id}`,
        title: u.name,
        hint: 'узел',
        keywords: u.id,
        run: () => navigate(`/units/${u.id}`),
      })),
    ],
    [navigate, theme, toggle, units],
  );

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <LogoMark />
          Linewatch
          <span className={styles.site}>Линия №1 · цех обжига</span>
          {isDemo && <span className={styles.demo}>demo</span>}
        </div>
        <nav className={styles.nav}>
          <NavLink to="/" end className={styles.link}>
            Обзор
          </NavLink>
          <NavLink to="/incidents" className={styles.link}>
            Журнал
          </NavLink>
        </nav>
        <div className={styles.tools}>
          <span className={`${styles.conn} ${connection === 'online' ? styles.online : ''}`}>
            {connection === 'online' ? 'Связь с линией' : 'Нет связи…'}
          </span>
          <span className={styles.clock}>{clock}</span>
          <Button
            variant="ghost"
            size="small"
            className={`${styles.hideSmall} ${styles.search}`}
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
          >
            <SearchIcon /> <kbd>Ctrl K</kbd>
          </Button>
          <SoundToggle />
          <Button variant="ghost" size="small" onClick={toggle} aria-label="Сменить тему">
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </Button>
        </div>
      </header>
      {critical.length > 0 ? (
        <div className={styles.alarm} role="alert">
          {critical.map((u) => u.name).join(' · ')}
          <Button size="small" onClick={() => navigate('/incidents?status=OPEN&severity=CRITICAL')}>
            К инцидентам
          </Button>
        </div>
      ) : (
        <div />
      )}
      <main className={styles.main}>
        <Outlet context={{ theme } satisfies LayoutContext} />
      </main>
      <CommandPalette commands={commands} />
      <Toaster />
    </div>
  );
}
