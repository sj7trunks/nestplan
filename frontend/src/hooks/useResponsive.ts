import { useState, useEffect } from 'react';

export type Breakpoint = 'mobile-portrait' | 'mobile-landscape' | 'tablet' | 'desktop';

interface ResponsiveState {
  breakpoint: Breakpoint;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isPortrait: boolean;
  isLandscape: boolean;
  width: number;
  height: number;
}

function getBreakpoint(width: number): Breakpoint {
  if (width < 480) return 'mobile-portrait';
  if (width < 768) return 'mobile-landscape';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export function useResponsive(): ResponsiveState {
  const [state, setState] = useState<ResponsiveState>(() => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const height = typeof window !== 'undefined' ? window.innerHeight : 768;
    const breakpoint = getBreakpoint(width);

    return {
      breakpoint,
      isMobile: breakpoint === 'mobile-portrait' || breakpoint === 'mobile-landscape',
      isTablet: breakpoint === 'tablet',
      isDesktop: breakpoint === 'desktop',
      isPortrait: height > width,
      isLandscape: width >= height,
      width,
      height,
    };
  });

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const breakpoint = getBreakpoint(width);

      setState({
        breakpoint,
        isMobile: breakpoint === 'mobile-portrait' || breakpoint === 'mobile-landscape',
        isTablet: breakpoint === 'tablet',
        isDesktop: breakpoint === 'desktop',
        isPortrait: height > width,
        isLandscape: width >= height,
        width,
        height,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return state;
}

// Hook to manage visible columns based on screen size
export function useColumnVisibility(defaultColumns: string[]) {
  const { breakpoint } = useResponsive();

  // Get default columns for current breakpoint
  const getDefaultColumnsForBreakpoint = (): string[] => {
    const baseColumns = ['year', 'age', 'totalAmount', 'retirementIncome'];
    switch (breakpoint) {
      case 'mobile-portrait':
        return baseColumns;
      case 'mobile-landscape':
      case 'tablet':
      default:
        // Include all columns by default on larger screens
        return defaultColumns;
    }
  };

  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
    const saved = localStorage.getItem('nestplan-columns');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as string[];
        // Validate that saved columns are still valid
        // If there are any columns in defaultColumns that aren't in saved, use defaults
        const hasAllDefaults = defaultColumns.every(col =>
          parsed.includes(col) || col.includes('-end') || col.includes('-contrib')
        );
        if (hasAllDefaults) {
          return parsed;
        }
      } catch {
        // Invalid JSON, use defaults
      }
    }
    return getDefaultColumnsForBreakpoint();
  });

  // Update when default columns change (e.g., new accounts added)
  useEffect(() => {
    // Add any new account columns that aren't in visible columns
    const newColumns = defaultColumns.filter(col => !visibleColumns.includes(col));
    if (newColumns.length > 0) {
      setVisibleColumns(prev => [...prev, ...newColumns]);
    }
  }, [defaultColumns]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update localStorage when columns change
  useEffect(() => {
    localStorage.setItem('nestplan-columns', JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  const toggleColumn = (column: string) => {
    setVisibleColumns((prev) =>
      prev.includes(column) ? prev.filter((c) => c !== column) : [...prev, column]
    );
  };

  const resetToDefaults = () => {
    setVisibleColumns(getDefaultColumnsForBreakpoint());
  };

  return {
    visibleColumns,
    toggleColumn,
    resetToDefaults,
    isColumnVisible: (column: string) => visibleColumns.includes(column),
  };
}
