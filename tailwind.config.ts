import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        avenir: ['Avenir', 'Avenir Next', 'system-ui', 'sans-serif'],
      },
      colors: {
        gradient: {
          dark: '#2a3544',
          mid: '#3d4a5c',
          light: '#5a6578',
          glow: 'rgba(120, 140, 160, 0.15)',
        },
      },
    },
  },
  plugins: [],
};

export default config;
