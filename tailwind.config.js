/** @type {import('tailwindcss').Config} */
export default {
  content: [],
  theme: {
    extend: {
      colors: {
        'warm-paper': '#F7F4EF',
        'soft-ivory': '#F5F1E8',
        charcoal: '#2B2A29',
        'muted-stone': '#7A756E',
        hairline: '#E5E2DB',
        'surface-pressed': '#EDEAE2',
      },
      borderRadius: {
        sm: '0.375rem',
        DEFAULT: '0.75rem',
        md: '1rem',
        lg: '1.5rem',
      },
      fontFamily: {
        display: ['Bebas Neue', 'system-ui', 'sans-serif'],
        quote: ['Newsreader', 'Georgia', 'serif'],
        title: ['Inter Variable', 'system-ui', 'sans-serif'],
        body: ['Inter Variable', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
