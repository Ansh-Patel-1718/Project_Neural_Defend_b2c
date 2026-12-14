/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#050505', deep: '#101116', card: '#181A22',
        violet: '#875CFF', cyan: '#36D9FF', neon: '#43E6A0', danger: '#FF515B',
        mute: '#A0A4AE',
      },
      fontFamily: {
        display: ['"Pixelify Sans"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
