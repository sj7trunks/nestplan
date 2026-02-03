import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { formatCurrency, parseCurrency } from '../../utils/formatters';

interface EditableCellProps {
  value: number;
  onChange: (value: number) => Promise<void>;
  isEditable?: boolean;
  formatValue?: (value: number) => string;
  showImpliedRate?: boolean;
  expectedRate?: number;
  previousYearBase?: number; // Previous year's (starting + contribution)
}

export function EditableCell({
  value,
  onChange,
  isEditable = true,
  formatValue = formatCurrency,
  showImpliedRate = false,
  expectedRate = 0.07,
  previousYearBase = 0,
}: EditableCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const cellRef = useRef<HTMLSpanElement>(null);

  // Sync local value with prop
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleClick = () => {
    if (!isEditable) return;
    setEditValue(localValue.toString());
    setIsEditing(true);
  };

  const handleBlur = async () => {
    if (isSaving) return;

    const newValue = parseCurrency(editValue);
    setIsEditing(false);

    if (newValue !== localValue) {
      // Update local state immediately to prevent UI flicker
      setLocalValue(newValue);
      setIsSaving(true);
      try {
        await onChange(newValue);
      } catch (error) {
        console.error('Failed to save:', error);
        // Revert on error
        setLocalValue(value);
      } finally {
        setIsSaving(false);
      }
    }
  };

  // Calculate implied interest rate
  // Shows the actual growth rate achieved: (this year's starting / previous year's base) - 1
  // where base = previous year's (starting + contribution)
  const getImpliedRate = (): { rate: string; isPositive: boolean } | null => {
    if (!showImpliedRate || previousYearBase <= 0) return null;
    const impliedRate = (localValue / previousYearBase) - 1;
    const ratePercent = (impliedRate * 100).toFixed(1);
    const sign = impliedRate >= 0 ? '+' : '';
    return {
      rate: `${sign}${ratePercent}%`,
      isPositive: impliedRate >= 0,
    };
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleBlur();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  const impliedRateInfo = getImpliedRate();

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        disabled={isSaving}
        style={{ width: '100%', textAlign: 'right' }}
      />
    );
  }

  return (
    <span
      ref={cellRef}
      className={`cell-value ${isEditable ? 'editable-cell' : ''}`}
      onClick={handleClick}
      style={{ cursor: isEditable ? 'pointer' : 'default' }}
    >
      {formatValue(localValue)}
      {impliedRateInfo && (
        <span
          style={{
            marginLeft: '0.5rem',
            fontSize: '0.75rem',
            color: impliedRateInfo.isPositive ? 'var(--color-success)' : 'var(--color-danger)',
          }}
        >
          ({impliedRateInfo.rate})
        </span>
      )}
    </span>
  );
}
