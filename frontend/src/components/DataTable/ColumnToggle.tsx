import { useState, useRef, useEffect } from 'react';

interface ColumnToggleProps {
  columns: { key: string; label: string }[];
  visibleColumns: string[];
  onToggle: (column: string) => void;
  onReset: () => void;
}

export function ColumnToggle({ columns, visibleColumns, onToggle, onReset }: ColumnToggleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={menuRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button className="btn btn-secondary btn-sm" onClick={() => setIsOpen(!isOpen)}>
        Columns
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: '100%',
            marginTop: '0.5rem',
            background: 'white',
            border: '1px solid var(--color-gray-200)',
            borderRadius: '0.375rem',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
            padding: '0.5rem',
            minWidth: '200px',
            zIndex: 100,
          }}
        >
          {columns.map((col) => (
            <label
              key={col.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.25rem 0.5rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={visibleColumns.includes(col.key)}
                onChange={() => onToggle(col.key)}
              />
              {col.label}
            </label>
          ))}
          <hr style={{ margin: '0.5rem 0', borderColor: 'var(--color-gray-200)' }} />
          <button
            className="btn btn-secondary btn-sm"
            onClick={onReset}
            style={{ width: '100%' }}
          >
            Reset to Default
          </button>
        </div>
      )}
    </div>
  );
}
