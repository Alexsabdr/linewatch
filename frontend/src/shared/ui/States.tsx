import type { ReactNode } from 'react';
import styles from './States.module.css';

export function Loading({ label = 'Загрузка…' }: { label?: string }) {
  return (
    <div className={styles.state} role="status">
      <span className={styles.spinner} aria-hidden />
      {label}
    </div>
  );
}

export function ErrorState({ error, action }: { error: unknown; action?: ReactNode }) {
  const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
  return (
    <div className={`${styles.state} ${styles.error}`} role="alert">
      {message}
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className={styles.state}>{children}</div>;
}
