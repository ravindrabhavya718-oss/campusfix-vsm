import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'campusfix-theme';

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'system';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (mode === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', mode);
    }
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors
    }
  }, [mode]);

  const nextMode: ThemeMode = mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system';
  const Icon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;
  const label =
    mode === 'light'
      ? 'Theme: Light (switch to Dark)'
      : mode === 'dark'
        ? 'Theme: Dark (switch to System)'
        : 'Theme: System (switch to Light)';

  return (
    <button
      type="button"
      onClick={() => setMode(nextMode)}
      aria-label={label}
      className="cf-btn cf-btn-secondary px-3 text-xs"
    >
      <Icon aria-hidden="true" className="w-4 h-4" />
      <span className="hidden sm:inline capitalize">{mode}</span>
    </button>
  );
}
