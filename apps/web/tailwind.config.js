/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        parchment: 'var(--canvas-parchment)',
        powder: 'var(--canvas-powder)',
        'brutal-lime': 'var(--brutal-lime)',
        'brutal-pink': 'var(--brutal-pink)',
        'brutal-mint': 'var(--brutal-mint)',
        'brutal-black': 'var(--brutal-black)',
        'brutal-blue': 'var(--brutal-blue)',
        'brutal-white': 'var(--brutal-white)',
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'brutal': '4px 4px 0px 0px #000000',
        'brutal-sm': '2px 2px 0px 0px #000000',
        'brutal-lg': '6px 6px 0px 0px #000000',
      },
    },
  },
  plugins: [],
};
