import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        campus: {
          obsidian: '#060814',
          indigo: '#1e1b4b',
          violet: '#7c3aed',
          cyan: '#22d3ee',
          magenta: '#e879f9',
          surface: 'rgba(15, 19, 42, 0.56)',
        },
      },
      boxShadow: {
        glass: '0 20px 50px -24px rgba(2, 6, 23, 0.72), inset 0 1px 0 0 rgba(255, 255, 255, 0.14)',
        'glass-light':
          '0 20px 45px -24px rgba(30, 27, 75, 0.2), inset 0 1px 0 0 rgba(255, 255, 255, 0.85)',
        'glow-cyan': '0 0 28px -6px rgba(34, 211, 238, 0.45)',
        'glow-violet': '0 0 28px -6px rgba(139, 92, 246, 0.45)',
        'glow-magenta': '0 0 28px -6px rgba(232, 121, 249, 0.42)',
      },
      backdropBlur: {
        xs: '4px',
        '2xl': '40px',
        '3xl': '64px',
      },
      animation: {
        'float-slow': 'kietFloat 9s ease-in-out infinite',
        'pulse-soft': 'kietPulse 4s ease-in-out infinite',
      },
      keyframes: {
        kietFloat: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0)' },
          '50%': { transform: 'translate3d(0, -10px, 0)' },
        },
        kietPulse: {
          '0%, 100%': { opacity: '0.75' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
