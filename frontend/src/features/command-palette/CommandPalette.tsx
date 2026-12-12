import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import styles from './CommandPalette.module.css';
import { rankCommands, type Command } from './search';

interface CommandPaletteProps {
  commands: Command[];
}

/** ⌘K / Ctrl+K: jump to any unit, page or quick filter without touching the mouse. */
export function CommandPalette({ commands }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = useMemo(() => rankCommands(commands, query), [commands, query]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
        setQuery('');
        setActive(0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  if (!open) return null;

  const execute = (command: Command | undefined) => {
    if (!command) return;
    setOpen(false);
    command.run();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') execute(results[active]);
  };

  return (
    <div className={styles.backdrop} onMouseDown={() => setOpen(false)}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Командная палитра"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <input
          ref={input}
          className={styles.input}
          placeholder="Узел, страница или действие…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
        />
        {results.length === 0 ? (
          <div className={styles.empty}>Ничего не найдено</div>
        ) : (
          <ul className={styles.list} id="palette-results" role="listbox">
            {results.map((command, index) => (
              <li
                key={command.id}
                id={`cmd-${command.id}`}
                role="option"
                aria-selected={index === active}
                className={styles.item}
                onMouseEnter={() => setActive(index)}
                onClick={() => execute(command)}
              >
                <span>{command.title}</span>
                {command.hint && <span className={styles.hint}>{command.hint}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
