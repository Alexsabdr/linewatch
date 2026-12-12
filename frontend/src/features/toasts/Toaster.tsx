import { Button } from '@/shared/ui';
import { useToasts } from './toasts';
import styles from './Toaster.module.css';

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div className={styles.stack} role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`${styles.toast} ${t.tone === 'error' ? styles.error : ''}`}>
          <span className={styles.text}>{t.text}</span>
          {t.action && (
            <Button
              size="small"
              variant="primary"
              onClick={() => {
                t.action!.run();
                dismiss(t.id);
              }}
            >
              {t.action.label}
            </Button>
          )}
          <Button size="small" variant="ghost" onClick={() => dismiss(t.id)} aria-label="Закрыть">
            ✕
          </Button>
        </div>
      ))}
    </div>
  );
}
