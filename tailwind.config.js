/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      // --- Palet tinta cetak, diturunkan dari brand Firecek ---
      // Tiga warna di bawah diambil langsung dari public/firecek-logo.png
      colors: {
        brand: '#2B63B1',   // biru utama Firecek (wordmark + app icon)
        navy: '#07367A',    // biru tua pada mark lingkaran
        // Catatan: 'sky' sengaja TIDAK didefinisikan di sini. Kunci bernama
        // sama akan menimpa seluruh skala sky bawaan Tailwind, sehingga kelas
        // seperti text-sky-300 yang dipakai halaman-halaman recap tidak terbit.
        firesky: '#74B6E7', // biru muda pada centang logo
        // Kertas cetak
        paper: {
          DEFAULT: '#F2EFE8',
          deep: '#E6E2D8',
          light: '#FBF9F4',
        },
        // Tinta gelap: navy pekat, bukan hitam netral, supaya tetap satu keluarga
        ink: {
          DEFAULT: '#10233F',
          deep: '#0A1729',
        },
        // Aksen status
        alert: {
          DEFAULT: '#D7472C',
          soft: '#FF8366',  // versi terang, untuk di atas latar gelap kemerahan
        },
        // Warna halaman yang mengikuti hasil (tema menyesuaikan konten)
        field: {
          good: '#0D3A2B',  // tepat waktu
          warn: '#33230A',  // cukup
          bad: '#3A1210',   // perlu perhatian
        },
        moss: '#17563C',
        mint: '#56C79A',
        ochre: '#E8B33F',
      },
      fontFamily: {
        // Display: hanya untuk angka raksasa & judul poster
        display: ['"Archivo Black"', '"Archivo"', 'Impact', 'sans-serif'],
        // Huruf kerja
        sans: [
          '"Archivo"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
        // Aksen editorial
        serif: ['"Instrument Serif"', 'Georgia', 'Cambria', 'serif'],
        // Label spesimen cetak
        mono: [
          '"Space Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      letterSpacing: {
        tightest: '-0.045em',
        poster: '-0.055em',
      },
      keyframes: {
        'slow-float': {
          '0%, 100%': { transform: 'translate3d(0,0,0)' },
          '50%': { transform: 'translate3d(0,-14px,0)' },
        },
        sheen: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(320%)' },
        },
      },
      animation: {
        'slow-float': 'slow-float 7s ease-in-out infinite',
        sheen: 'sheen 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
