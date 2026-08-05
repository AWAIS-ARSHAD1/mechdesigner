/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'spin-slow': 'spin 5s linear infinite',
        'fade-in': 'fade-in 0.5s ease-out forwards',
        'slide-up': 'slide-up 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'fluid-mount': 'fluidMount 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'laser-scan': 'laserScan 2s linear infinite',
        'ring-pulse-1': 'ringPulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ring-pulse-2': 'ringPulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite 0.2s',
        'ring-pulse-3': 'ringPulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite 0.4s',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: 0, transform: 'translateY(10px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'slide-up': {
          from: { opacity: 0, transform: 'translateY(20px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        fluidMount: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        laserScan: {
          '0%': { transform: 'translateY(-6px)' },
          '100%': { transform: 'translateY(24px)' },
        },
        ringPulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.3', transform: 'scale(0.8)' },
        },
      },
    },
  },
  plugins: [],
}
