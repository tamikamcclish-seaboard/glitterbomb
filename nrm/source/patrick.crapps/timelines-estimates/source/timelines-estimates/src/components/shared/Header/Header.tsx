import styles from './Header.module.css';

interface HeaderProps {
  onReset: () => void;
  onLoadExample: () => void;
  onCopy: () => void;
  onExport: () => void;
}

export function Header({
  onReset,
  onLoadExample,
  onCopy,
  onExport,
}: HeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>TimeLines-Estimates</h1>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={onReset}>
          Reset
        </button>
        <button type="button" className={styles.button} onClick={onLoadExample}>
          Load Example
        </button>
        <button type="button" className={styles.button} onClick={onCopy}>
          Copy to Clipboard
        </button>
        <button type="button" className={styles.button} onClick={onExport}>
          Export Markdown
        </button>
      </div>
    </header>
  );
}
