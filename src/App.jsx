import React, { useState, useEffect, useRef, useCallback, useId } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  CalendarClock,
  FireExtinguisher,
  TrendingUp,
  Award,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Share2,
  MapPin,
  Wrench,
  AlertOctagon,
  BarChart3,
  RefreshCcw,
  CheckCircle,
  Download,
  Loader2,
  Copy,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';

// --- MOCK DATABASE FALLBACK ---
const MOCK_DB = {
  userName: "PMS.C2063 (MOCK DATA FALLBACK)",
  totalApar: 100,
  inspectionsScheduled: 1200,
  inspectionsRealized: 1150,
  ontimePercentage: 95,
  refillCount: 40,
  refillTypeMost: "Powder 6kg",
  safetyScore: 92,
  busiestMonth: "Maret",
  busiestMonthCount: 110,
  damageCases: 5,
  damageResolved: 5,
  topIssue: "Pressure",
  topLocation: "Gedung A Lt. 5",
  topLocationCompliance: 100,
  personaTitle: "THE FIRE COMMANDER",
  personaAnalogy: "🛡️ Benteng Besi"
};

// --- SERVICE API NYATA (DENGAN LOGIKA FETCH) ---
const apiService = {
  // Fungsi kini menerima kodeCustomer dan year
  getRecapData: async (kodeCustomer, year) => {
    // Memastikan year tidak null sebelum digunakan
    const currentYear = year || new Date().getFullYear();
    // Mengganti baseUrl untuk mengarah ke api Anda (asumsi)
    const baseUrl = "https://web.firecek.com/api/v1/recap";
    // PERBAIKAN: Mengganti template literal dengan string concatenation
    const url = baseUrl + "?year=" + currentYear + "&kode_customer=" + kodeCustomer;

    console.log("Mengambil data dari: " + url);

    // Logika Exponential Backoff untuk mengatasi kegagalan fetch sementara
    const maxRetries = 3;
    let lastError = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const response = await fetch(url, {
          mode: 'cors',
        });

        if (!response.ok) {
          const errorBody = await response.text();
          // PERBAIKAN: Mengganti template literal dengan string concatenation
          throw new Error("Gagal mengambil data. Status: " + response.status + ". Body: " + errorBody.substring(0, 100) + "...");
        }

        const data = await response.json();

        // --- PERBAIKAN PEMETAAN DATA (SESUAI REQUEST AWAL USER) ---
        const formattedData = {
          userName: data.userName || kodeCustomer,
          totalApar: data.totalApar || 0,

          // Inspeksi (Langsung dari kunci flat)
          inspectionsScheduled: data.inspectionsScheduled || 0,
          inspectionsRealized: data.inspectionsRealized || 0,
          ontimePercentage: data.ontimePercentage || 0, // Persentase sudah dihitung di backend

          // Refill (Langsung dari kunci flat)
          refillCount: data.refillCount || 0,
          refillTypeMost: data.refillTypeMost || "N/A",

          // Score & Busiest Month
          safetyScore: data.safetyScore || 0,
          busiestMonth: data.busiestMonth || "N/A",
          busiestMonthCount: data.busiestMonthCount || 0,

          // Damage Report
          damageCases: data.damageCases || 0,
          damageResolved: data.damageResolved || 0,
          topIssue: data.topIssue || "N/A",

          // Location Compliance
          topLocation: data.topLocation || "N/A",
          topLocationCompliance: data.topLocationCompliance || 0,

          // Persona
          personaTitle: data.personaTitle || "Unknown Persona",
          personaAnalogy: data.personaAnalogy || "❓"
        };

        return formattedData;

      } catch (error) {
        lastError = error;
        // PERBAIKAN: Mengganti template literal dengan string concatenation
        console.error("Kesalahan Fetch Data (Percobaan " + (attempt + 1) + "):", error);
        if (attempt < maxRetries - 1) {
          const delay = Math.pow(2, attempt) * 1000;
          // Jangan log error backoff
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    // Jika semua percobaan gagal, gunakan MOCK_DB sebagai fallback
    console.warn("❗ PERINGATAN KONEKSI: Semua percobaan gagal. Menggunakan data MOCK sebagai fallback.");
    // PERBAIKAN: Mengganti template literal dengan string concatenation
    throw new Error("Gagal memuat data recap dari API setelah " + maxRetries + " percobaan. Menggunakan data fallback. (Detail: " + lastError.message + ")");
  }
};

/* ============================================================================
   DESIGN SYSTEM — "NIGHT GLASS"
   Latar gradien malam dengan cahaya ambient yang bergerak pelan, kartu kaca
   (border putih tipis + backdrop-blur), dan angka raksasa Archivo Black.
   Warna brand Firecek jadi aksen: biru #2B63B1, navy #07367A, sky #74B6E7
   (diambil dari public/firecek-logo.png). Nada tiap halaman mengikuti isinya —
   hijau saat aman, kuning saat perlu perhatian, merah saat bermasalah.
   ============================================================================ */

const EASE = [0.22, 1, 0.36, 1];

/* ============================================================================
   SISTEM DESAIN
   Satu bahasa visual untuk semua halaman: latar gradient malam, cahaya ambient,
   kartu kaca, dan satu skala huruf. Tiap halaman hanya menukar warna aksennya
   mengikuti konteks isinya.
   ========================================================================== */

// Skala huruf — dipakai konsisten supaya ukuran antar halaman tidak loncat-loncat
const EYEBROW = "text-[11px] font-semibold uppercase tracking-[0.2em]";
const TITLE = "font-display text-[1.85rem] leading-[1.08] tracking-[-0.02em]";
const STAT = "font-display tabular-nums tracking-[-0.035em]";
const BODY = "text-[14px] leading-relaxed";
// Label di dalam kartu — tracking lebih rapat supaya muat satu baris
const LABEL = "text-[9.5px] font-semibold uppercase tracking-[0.14em]";
const QUOTE = "font-serif text-[1.15rem] italic leading-[1.4]";

// Kartu kaca standar
const CARD = "rounded-[22px] border border-white/10 bg-white/[0.06] shadow-[0_24px_60px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl";
// Versi tanpa backdrop-blur, untuk halaman yang di-capture html2canvas
const CARD_SOLID = "rounded-[22px] border border-white/15 bg-black/30";

const rise = (delay, y) => ({
  initial: { opacity: 0, y: y === undefined ? 18 : y },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay: delay || 0, ease: EASE }
});

const NOISE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E";

const Grain = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay"
    style={{ backgroundImage: 'url("' + NOISE + '")', backgroundSize: "160px 160px" }}
  />
);

// Cahaya ambient yang bergerak pelan. Konfigurasinya statis supaya tidak
// berpindah acak setiap render.
const Orbs = ({ palette }) => (
  <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
    {palette.map((o, i) => (
      <motion.div
        key={"orb-" + i}
        className={"absolute rounded-full blur-[64px] " + o.c}
        style={{ width: o.s, height: o.s, top: o.t, left: o.l }}
        animate={{ x: [0, o.dx, 0], y: [0, o.dy, 0], scale: [1, 1.12, 1], opacity: [0.45, 0.75, 0.45] }}
        transition={{ duration: o.d, repeat: Infinity, ease: "easeInOut" }}
      />
    ))}
  </div>
);

// Ikon raksasa sebagai bayangan latar, seperti versi awal recap: ukuran besar,
// sebagian keluar kanvas, opasitas sangat rendah.
// Gerak latar per konteks halaman. Opasitasnya relatif (1 = opasitas dasar
// GlyphShadow), jadi nilai di sini mengalikan, bukan menimpa.
const GLYPH_MOTION = {
  // Berkedip: untuk halaman bernuansa peringatan (kerusakan, ketepatan rendah).
  blink: {
    animate: { opacity: [1, 0.2, 1, 0.45, 1, 1], scale: [1, 1.03, 1, 1.02, 1, 1] },
    transition: { duration: 3.6, repeat: Infinity, ease: "easeInOut", times: [0, 0.1, 0.2, 0.3, 0.42, 1] }
  },
  // Berayun pelan: jam/kalender yang berdetak.
  sway: {
    animate: { rotate: [0, 4, 0, -4, 0] },
    transition: { duration: 13, repeat: Infinity, ease: "easeInOut" }
  },
  // Naik turun: grafik aktivitas.
  drift: {
    animate: { y: [0, -16, 0], opacity: [1, 0.72, 1] },
    transition: { duration: 9, repeat: Infinity, ease: "easeInOut" }
  },
  // Denyut: penanda lokasi.
  beat: {
    animate: { scale: [1, 1.07, 1], opacity: [1, 0.68, 1] },
    transition: { duration: 4.4, repeat: Infinity, ease: "easeInOut" }
  },
  // Berputar: siklus refill.
  spin: {
    animate: { rotate: 360 },
    transition: { duration: 42, repeat: Infinity, ease: "linear" }
  }
};

const GlyphShadow = (props) => {
  const Icon = props.icon;
  const rot = props.rotate === undefined ? 0 : props.rotate;
  const reduceMotion = useReducedMotion();
  const mo = reduceMotion ? null : GLYPH_MOTION[props.anim];

  const art = (
    <Icon size={props.size === undefined ? 300 : props.size} strokeWidth={props.stroke === undefined ? 2.6 : props.stroke} />
  );

  return (
    <div
      aria-hidden
      className={"pointer-events-none absolute z-0 text-white " + (props.className || "")}
      style={{
        opacity: props.opacity === undefined ? 0.05 : props.opacity,
        transform: "rotate(" + rot + "deg)"
      }}
    >
      {mo ? (
        <motion.div animate={mo.animate} transition={mo.transition}>
          {art}
        </motion.div>
      ) : (
        art
      )}
    </div>
  );
};

// Kerangka halaman: gradient dasar, cahaya, bayangan ikon, vignette, grain,
// lalu area konten dengan padding aman (ruang progress bar & tombol navigasi).
const SlideShell = (props) => (
  <div className={"relative h-full w-full overflow-hidden " + props.bg}>
    {props.orbs && props.orbs.length ? <Orbs palette={props.orbs} /> : null}

    {props.glyph ? (
      <GlyphShadow
        icon={props.glyph}
        className={props.glyphAt}
        size={props.glyphSize}
        rotate={props.glyphRotate}
        opacity={props.glyphOpacity}
        stroke={props.glyphStroke}
        anim={props.glyphAnim}
      />
    ) : null}

    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{ background: "radial-gradient(120% 75% at 50% -10%, transparent 20%, rgba(0,0,0,0.55) 100%)" }}
    />

    {props.glow ? (
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%]"
        style={{ background: "radial-gradient(90% 100% at 50% 118%, " + props.glow + ", transparent 72%)" }}
      />
    ) : null}

    <Grain />

    {props.decor}

    <div className={"relative z-10 flex h-full flex-col px-6 pb-24 pt-[4.5rem] " + (props.className || "")}>
      {props.children}
    </div>
  </div>
);

// Badge ikon untuk kop halaman
const IconBadge = (props) => {
  const Icon = props.icon;
  const reduceMotion = useReducedMotion();
  const mo = reduceMotion ? null : GLYPH_MOTION[props.anim];
  const art = <Icon size={20} className={props.tone || "text-white"} strokeWidth={2.1} />;

  return (
    <span className={"flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.07] backdrop-blur-md " + (props.glow || "")}>
      {mo ? (
        <motion.span className="flex" animate={mo.animate} transition={mo.transition}>
          {art}
        </motion.span>
      ) : (
        art
      )}
    </span>
  );
};

// Ikon kecil di dalam konten yang ikut hidup mengikuti nada halamannya.
const PulseIcon = (props) => {
  const Icon = props.icon;
  const reduceMotion = useReducedMotion();
  const mo = reduceMotion ? null : GLYPH_MOTION[props.anim];
  const art = (
    <Icon
      size={props.size === undefined ? 20 : props.size}
      strokeWidth={props.stroke === undefined ? 2.2 : props.stroke}
      className={props.className}
    />
  );

  if (!mo) return art;

  return (
    <motion.span className="flex shrink-0" animate={mo.animate} transition={mo.transition}>
      {art}
    </motion.span>
  );
};

// Kilau yang menyapu kartu sesekali — memberi kesan permukaan kaca
const Sheen = ({ delay }) => {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;

  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.13] to-transparent"
      initial={{ x: "-150%", opacity: 0 }}
      animate={{ x: ["-150%", "420%"], opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.6, delay: (delay === undefined ? 0.8 : delay), repeat: Infinity, repeatDelay: 6, ease: "easeInOut" }}
    />
  );
};

// Efek kartu: garis tepi kaca, cahaya aksen di baliknya, dan kilau menyapu
const CardFx = ({ color, delay }) => (
  <>
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
    />
    <span
      aria-hidden
      className="pointer-events-none absolute -top-16 left-1/2 h-32 w-2/3 -translate-x-1/2 rounded-full blur-[42px]"
      style={{ background: color, opacity: 0.55 }}
    />
    <Sheen delay={delay} />
  </>
);

// Angka utama bergradien
const GRAD = "bg-clip-text text-transparent";

/* ============================================================================
   NUANSA NATARU — salju di pembuka, kembang api di penutup
   ========================================================================== */

// Butir salju: ukuran, laju, dan simpangan dibuat tetap (deterministik)
const SNOWFLAKES = [
  { left: "4%", size: 5, dur: 8.1, delay: 0, o: 0.75 },
  { left: "11%", size: 3, dur: 10.5, delay: 2.6, o: 0.45 },
  { left: "19%", size: 6, dur: 6.8, delay: 5.1, o: 0.85 },
  { left: "26%", size: 4, dur: 9.3, delay: 1.3, o: 0.6 },
  { left: "33%", size: 3, dur: 11.8, delay: 7.4, o: 0.4 },
  { left: "41%", size: 5, dur: 7.4, delay: 3.8, o: 0.7 },
  { left: "48%", size: 7, dur: 6.2, delay: 6.2, o: 0.9 },
  { left: "55%", size: 3, dur: 11.2, delay: 0.9, o: 0.45 },
  { left: "62%", size: 5, dur: 8.7, delay: 4.5, o: 0.7 },
  { left: "69%", size: 4, dur: 9.9, delay: 8.1, o: 0.55 },
  { left: "76%", size: 6, dur: 6.8, delay: 2.1, o: 0.85 },
  { left: "83%", size: 3, dur: 12.4, delay: 5.7, o: 0.4 },
  { left: "90%", size: 5, dur: 8.1, delay: 9.3, o: 0.7 },
  { left: "96%", size: 4, dur: 9.3, delay: 3.2, o: 0.55 },
  { left: "8%", size: 4, dur: 9.9, delay: 6.9, o: 0.5 },
  { left: "23%", size: 3, dur: 13.0, delay: 10.2, o: 0.4 },
  { left: "37%", size: 6, dur: 7.4, delay: 8.6, o: 0.8 },
  { left: "52%", size: 4, dur: 10.5, delay: 11.5, o: 0.55 },
  { left: "66%", size: 5, dur: 8.7, delay: 7.8, o: 0.7 },
  { left: "73%", size: 3, dur: 11.8, delay: 12.4, o: 0.42 },
  { left: "87%", size: 6, dur: 7.4, delay: 9.9, o: 0.8 },
  { left: "93%", size: 3, dur: 11.2, delay: 4.7, o: 0.45 }
];

// Salju turun pelan sambil melayang kiri-kanan. Animasinya dipegang CSS
// (keyframes 'snow-fall' & 'snow-drift' di tailwind.config.js) karena nilai
// `top` dalam persen tidak bisa diinterpolasi oleh framer-motion.
const Snowfall = () => {
  const reduceMotion = useReducedMotion();

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
      {SNOWFLAKES.map((f, i) => (
        <span
          key={"snow-" + i}
          className={reduceMotion ? "absolute" : "absolute snow-fall"}
          style={
            reduceMotion
              ? { left: f.left, top: (i * 4.5 + 4) + "%" }
              : { left: f.left, animationDuration: f.dur + "s", animationDelay: "-" + f.delay + "s" }
          }
        >
          <span
            className={"block rounded-full bg-white" + (reduceMotion ? "" : " snow-drift")}
            style={{
              width: f.size,
              height: f.size,
              opacity: reduceMotion ? f.o * 0.7 : f.o,
              boxShadow: "0 0 " + (f.size + 2) + "px rgba(255,255,255,0.65)",
              animationDuration: f.dur / 2 + "s",
              animationDelay: "-" + f.delay + "s"
            }}
          />
        </span>
      ))}
    </div>
  );
};

// Kembang api: letusan percikan (bukan jari-jari kaku). Tiap percik punya
// sudut, jarak, dan jatuhnya sendiri — nilainya diturunkan dari indeks supaya
// tetap deterministik (tidak memakai Math.random saat render).
// Semua letusan ditaruh di langit bagian atas supaya tidak pernah menimpa
// logo, medali, maupun teks — baik di layar maupun di poster hasil capture.
const SPARK_COLORS = {
  amber: ["#FDE68A", "#FBBF24", "#FFFFFF"],
  rose: ["#FECDD3", "#FB7185", "#FFF1F2"],
  sky: ["#BAE6FD", "#38BDF8", "#FFFFFF"],
  emerald: ["#A7F3D0", "#34D399", "#ECFDF5"]
};

const BURSTS = [
  { left: "14%", top: "17%", r: 54, n: 20, hue: "amber", delay: 0, dur: 2.2 },
  { left: "86%", top: "21%", r: 58, n: 22, hue: "rose", delay: 1.1, dur: 2.5 },
  { left: "50%", top: "7%", r: 40, n: 16, hue: "sky", delay: 2.2, dur: 2 },
  { left: "9%", top: "36%", r: 34, n: 14, hue: "emerald", delay: 3.2, dur: 2.3 },
  // Hanya untuk poster hasil capture: di layar, area ini dipakai tombol aksi
  { left: "22%", top: "84%", r: 46, n: 18, hue: "sky", delay: 0, dur: 2.2, onlyCapture: true },
  { left: "80%", top: "88%", r: 38, n: 16, hue: "amber", delay: 0, dur: 2.2, onlyCapture: true }
];

const sparkSpec = (b) => {
  const out = [];

  for (let i = 0; i < b.n; i++) {
    // Sudut dibuat sedikit tidak rata supaya tidak terlihat seperti roda
    const deg = (360 / b.n) * i + (((i * 53) % 17) - 8);
    const rad = (deg * Math.PI) / 180;
    const dist = b.r * (0.5 + ((i * 37) % 50) / 100);

    out.push({
      deg: deg,
      dist: dist,
      x: Math.cos(rad) * dist,
      y: Math.sin(rad) * dist,
      fall: 8 + ((i * 29) % 18),
      size: 2 + ((i * 13) % 3),
      color: SPARK_COLORS[b.hue][i % 3],
      lag: ((i * 17) % 11) / 90,
      // Kecepatan berbeda-beda: percik tidak sampai di ujung bersamaan
      speed: 0.68 + ((i * 23) % 46) / 100
    });
  }

  return out;
};

const Burst = ({ spec, frozen }) => {
  const sparks = sparkSpec(spec);
  const cycle = spec.dur + 2.1;

  return (
    <span className="absolute block" style={{ left: spec.left, top: spec.top }}>
      {/* Kilatan di titik letusan */}
      {frozen ? null : (
        <motion.span
          className="absolute block rounded-full bg-white"
          style={{ width: 9, height: 9, marginLeft: -4.5, marginTop: -4.5 }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.7, 0], opacity: [0, 0.9, 0] }}
          transition={{ duration: 0.45, delay: spec.delay, repeat: Infinity, repeatDelay: cycle - 0.45, ease: "easeOut" }}
        />
      )}

      {sparks.map((sp, i) => (
        frozen ? (
          <span key={"sp-" + i}>
            {/* Ekor percikan */}
            <span className="absolute left-0 top-0" style={{ transform: "rotate(" + sp.deg.toFixed(1) + "deg)" }}>
              <span
                className="absolute block rounded-full"
                style={{
                  left: sp.dist * sp.speed * 0.42,
                  top: -0.5,
                  width: sp.dist * sp.speed * 0.46,
                  height: 1,
                  background: sp.color,
                  opacity: 0.3
                }}
              />
            </span>
            <span
              className="absolute block rounded-full"
              style={{
                width: sp.size,
                height: sp.size,
                marginLeft: -sp.size / 2,
                marginTop: -sp.size / 2,
                background: sp.color,
                opacity: 0.92,
                transform:
                  "translate(" + (sp.x * sp.speed).toFixed(1) + "px," + (sp.y * sp.speed + sp.fall * 0.3).toFixed(1) + "px)"
              }}
            />
          </span>
        ) : (
          <motion.span
            key={"sp-" + i}
            className="absolute block rounded-full"
            style={{
              width: sp.size,
              height: sp.size,
              marginLeft: -sp.size / 2,
              marginTop: -sp.size / 2,
              background: sp.color,
              boxShadow: "0 0 6px " + sp.color
            }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.3 }}
            animate={{
              x: [0, sp.x * 0.62, sp.x],
              y: [0, sp.y * 0.62, sp.y + sp.fall],
              opacity: [0, 1, 1, 0],
              scale: [0.3, 1, 0.45]
            }}
            transition={{
              duration: spec.dur * sp.speed,
              delay: spec.delay + sp.lag,
              repeat: Infinity,
              // Semua percik tetap meletus bersamaan walau lajunya beda
              repeatDelay: cycle - spec.dur * sp.speed - sp.lag,
              ease: "easeOut"
            }}
          />
        )
      ))}
    </span>
  );
};

const Fireworks = ({ still }) => {
  const reduceMotion = useReducedMotion();
  const frozen = still || reduceMotion;

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
      {BURSTS.filter((b) => (b.onlyCapture ? !!still : true)).map((b, i) => (
        <Burst key={"burst-" + i} spec={b} frozen={frozen} />
      ))}
    </div>
  );
};

/* ---------------------------------------------------------------------------
   LAMPU SOROT — cahaya dari bawah yang menyapu ke langit.
   Sengaja tanpa filter blur dan tanpa clip-path: keduanya tidak digambar
   html2canvas, sedangkan halaman penutup ini ikut di-capture.
--------------------------------------------------------------------------- */

// Tiap berkas digambar dua lapis — selubung lebar yang redup plus inti sempit
// yang lebih terang — supaya tepinya melandai tanpa perlu filter blur, yang
// tidak digambar html2canvas saat poster di-capture.
const BEAMS = [
  { rot: -28, w: 164, o: 0.42, dur: 11 },
  { rot: -11, w: 212, o: 0.6, dur: 13.5 },
  { rot: 8, w: 184, o: 0.52, dur: 12 },
  { rot: 24, w: 140, o: 0.38, dur: 14.5 }
];

const Spotlight = ({ color, still }) => {
  const reduceMotion = useReducedMotion();
  const frozen = still || reduceMotion;
  const rgba = (a) => "rgba(" + color + "," + a + ")";

  const beamLayers = (b) => [
    {
      w: b.w,
      bg: "linear-gradient(to top, " + rgba(0.26) + " 0%, " + rgba(0.1) + " 34%, " + rgba(0.03) + " 62%, transparent 86%)"
    },
    {
      w: Math.round(b.w * 0.52),
      bg: "linear-gradient(to top, " + rgba(0.3) + " 0%, " + rgba(0.11) + " 36%, " + rgba(0.03) + " 64%, transparent 88%)"
    }
  ];

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {/* Gradasi dasar: terang di bawah, meredup ke atas */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, " + rgba(0.26) + " 0%, " + rgba(0.1) + " 20%, " + rgba(0.028) + " 40%, transparent 62%)"
        }}
      />

      {/* Berkas-berkas cahaya yang menyebar dari satu titik di bibir bawah */}
      {BEAMS.map((b, i) => {
        const inner = beamLayers(b).map((L, k) => (
          <span
            key={"layer-" + k}
            className="absolute block"
            style={{
              width: L.w,
              height: "138%",
              bottom: "-7%",
              left: "50%",
              marginLeft: -(L.w / 2),
              background: L.bg
            }}
          />
        ));

        const holder = {
          inset: 0,
          transformOrigin: "50% 100%"
        };

        if (frozen) {
          return (
            <div
              key={"beam-" + i}
              className="absolute"
              style={Object.assign({}, holder, { opacity: b.o, transform: "rotate(" + b.rot + "deg)" })}
            >
              {inner}
            </div>
          );
        }

        return (
          <motion.div
            key={"beam-" + i}
            className="absolute"
            style={holder}
            animate={{ rotate: [b.rot - 2.5, b.rot + 2.5, b.rot - 2.5], opacity: [b.o * 0.65, b.o, b.o * 0.65] }}
            transition={{ duration: b.dur, repeat: Infinity, ease: "easeInOut", delay: i * 0.7 }}
          >
            {inner}
          </motion.div>
        );
      })}

      {/* Kolam cahaya tepat di sumber sorot */}
      <div
        className="absolute inset-x-0 bottom-0 h-[40%]"
        style={{
          background:
            "radial-gradient(62% 100% at 50% 116%, " + rgba(0.55) + ", " + rgba(0.18) + " 44%, transparent 72%)"
        }}
      />
    </div>
  );
};

/* ============================================================================
   API — SVG yang benar-benar menyala (bukan ikon yang digerakkan)
   ========================================================================== */

// Tiga lapis lidah api bergradien, masing-masing berkedip dengan irama
// berbeda, ditambah riak feTurbulence supaya tepinya tidak kaku, dan bara
// kecil yang naik. Titik tumpu transform ada di pangkal api.
const FlameMark = ({ size }) => {
  const reduceMotion = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const idOuter = "fl-o-" + uid;
  const idMid = "fl-m-" + uid;
  const idCore = "fl-c-" + uid;
  const idWobble = "fl-w-" + uid;
  const idGlow = "fl-g-" + uid;

  const dim = size || 52;
  const origin = "32px 66px";

  const flicker = (dur, sx, sy, rot) => (
    reduceMotion
      ? {}
      : {
        animate: { scaleX: [1, sx, 1 / sx, 1], scaleY: [1, sy, 2 - sy, 1], rotate: [0, rot, -rot, 0] },
        transition: { duration: dur, repeat: Infinity, ease: "easeInOut" }
      }
  );

  return (
    <svg
      width={dim}
      height={dim * 1.18}
      viewBox="0 0 64 76"
      fill="none"
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id={idOuter} x1="32" y1="6" x2="32" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFB020" />
          <stop offset="55%" stopColor="#FF6A00" />
          <stop offset="100%" stopColor="#D92D06" />
        </linearGradient>
        <linearGradient id={idMid} x1="32" y1="18" x2="32" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE07A" />
          <stop offset="60%" stopColor="#FFA412" />
          <stop offset="100%" stopColor="#FF6A00" />
        </linearGradient>
        <linearGradient id={idCore} x1="32" y1="34" x2="32" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF2" />
          <stop offset="70%" stopColor="#FFE9A8" />
          <stop offset="100%" stopColor="#FFC24D" />
        </linearGradient>

        <radialGradient id={idGlow} cx="50%" cy="68%" r="55%">
          <stop offset="0%" stopColor="#FF8A1F" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FF8A1F" stopOpacity="0" />
        </radialGradient>

        {/* Riak tepi api */}
        <filter id={idWobble} x="-35%" y="-35%" width="170%" height="170%">
          <feTurbulence type="fractalNoise" baseFrequency="0.022 0.055" numOctaves="2" seed="7" result="noise">
            {reduceMotion ? null : (
              <animate
                attributeName="baseFrequency"
                dur="7s"
                values="0.022 0.055;0.038 0.085;0.018 0.045;0.022 0.055"
                repeatCount="indefinite"
              />
            )}
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      {/* Cahaya di pangkal */}
      <ellipse cx="32" cy="58" rx="30" ry="26" fill={"url(#" + idGlow + ")"} />

      <g filter={"url(#" + idWobble + ")"}>
        {/* Lidah api luar */}
        <motion.path
          d="M32 4C33.6 13.6 39 18.4 44 24.6C49.2 31 51 37.2 51 43.4C51 56.4 42.6 66 32 66C21.4 66 13 56.4 13 43.4C13 36.4 15.4 30.6 20 24.8C25.4 18 30.6 13.2 32 4Z"
          fill={"url(#" + idOuter + ")"}
          style={{ transformOrigin: origin }}
          {...flicker(2.4, 1.035, 1.06, 1.6)}
        />

        {/* Lidah api tengah */}
        <motion.path
          d="M32 20C33 26.4 36.4 29.8 39.4 34.2C42.2 38.2 43.4 42 43.4 46C43.4 54.6 38.2 60.6 32 60.6C25.8 60.6 20.6 54.6 20.6 46C20.6 41.6 22.2 37.8 25 34C28 29.8 31.2 26.2 32 20Z"
          fill={"url(#" + idMid + ")"}
          style={{ transformOrigin: origin }}
          {...flicker(1.5, 1.06, 1.1, 2.6)}
        />

        {/* Inti api */}
        <motion.path
          d="M32 38C32.6 41.6 34.6 43.6 36.2 46.2C37.6 48.4 38.2 50.4 38.2 52.4C38.2 56.8 35.4 59.8 32 59.8C28.6 59.8 25.8 56.8 25.8 52.4C25.8 50.2 26.6 48.2 28 46C29.6 43.4 31.4 41.4 32 38Z"
          fill={"url(#" + idCore + ")"}
          style={{ transformOrigin: origin }}
          {...flicker(0.95, 1.1, 1.16, 3.4)}
        />
      </g>

      {/* Bara yang naik */}
      {reduceMotion
        ? null
        : [
          { x: 20, d: 2.6, s: 2.4, delay: 0 },
          { x: 44, d: 3.2, s: 2, delay: 0.9 },
          { x: 33, d: 2.9, s: 1.7, delay: 1.7 },
          { x: 26, d: 3.4, s: 1.5, delay: 2.4 }
        ].map((e, i) => (
          <motion.circle
            key={"ember-" + i}
            cx={e.x}
            cy={54}
            r={e.s}
            fill="#FFC24D"
            initial={{ opacity: 0 }}
            animate={{ y: [0, -34, -52], x: [0, i % 2 === 0 ? -5 : 6, 0], opacity: [0, 0.95, 0] }}
            transition={{ duration: e.d, delay: e.delay, repeat: Infinity, repeatDelay: 0.6, ease: "easeOut" }}
          />
        ))}
    </svg>
  );
};

/* ============================================================================
   ANGKA & METER
   ========================================================================== */

const useCountUp = (value, duration, delay) => {
  const target = Number(value) || 0;
  const reduce = useReducedMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reduce || target === 0) return;

    const dur = duration || 1100;
    let raf = 0;
    let startTs = 0;

    const step = (ts) => {
      if (!startTs) startTs = ts;
      const p = Math.min((ts - startTs) / dur, 1);
      setProgress(1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(step);
    };

    const timer = setTimeout(() => { raf = requestAnimationFrame(step); }, (delay || 0) * 1000);
    return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  }, [target, duration, delay, reduce]);

  // Nilai akhir selalu sama dengan data aslinya
  if (reduce || target === 0) return target;
  return Math.round(target * progress);
};

const Counter = ({ value, duration, delay }) => {
  const n = useCountUp(value, duration, delay);
  return <>{n.toLocaleString("id-ID")}</>;
};

// Cincin persentase
const Gauge = ({ value, size, stroke, from, to, delay, children }) => {
  const dim = size || 104;
  const sw = stroke || 9;
  const r = (dim - sw) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const gid = "gauge-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <div className="relative shrink-0" style={{ width: dim, height: dim }}>
      <svg width={dim} height={dim} className="-rotate-90">
        <defs>
          <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={dim / 2} cy={dim / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={sw} />
        <motion.circle
          cx={dim / 2}
          cy={dim / 2}
          r={r}
          fill="none"
          stroke={"url(#" + gid + ")"}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - (circ * pct) / 100 }}
          transition={{ duration: 1.4, delay: delay || 0.4, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
};

// Bar progres tipis
const Meter = ({ value, barClass, delay, height, trackClass }) => (
  <div className={"w-full overflow-hidden rounded-full " + (trackClass || "bg-white/10") + " " + (height || "h-2")}>
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: Math.max(0, Math.min(100, Number(value) || 0)) + "%" }}
      transition={{ duration: 1.4, delay: delay === undefined ? 0.5 : delay, ease: EASE }}
      className={"h-full rounded-full " + barClass}
    />
  </div>
);

/* ============================================================================
   KOMPONEN UTILITAS
   ========================================================================== */

// PERBAIKAN BUG: segmen yang sudah dilewati langsung penuh (tanpa animasi
// sisa), segmen aktif selalu mulai ulang dari 0% lewat key, dan saat autoplay
// berhenti segmen aktif ditampilkan penuh.
// Kutipan penutup tiap halaman: teks miring dengan garis aksen di tepi kiri,
// warnanya mengikuti tema halaman lewat prop `rule`.
const PageQuote = (props) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ delay: props.delay, duration: 0.8 }}
    className={"border-l-2 pl-4 " + props.rule + " " + (props.className || "")}
  >
    <p className={QUOTE + " text-white/85"}>{props.children}</p>
  </motion.div>
);

const ProgressBar = ({ current, total, running }) => (
  <div className="pointer-events-none absolute left-0 top-0 z-50 w-full px-5 pt-4">
    <div className="flex gap-1.5">
      {Array.from({ length: total }).map((_, idx) => (
        <div key={"seg-" + idx} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20">
          {idx < current ? (
            // Sudah dilewati: penuh seketika
            <div className="h-full w-full rounded-full bg-white" />
          ) : idx === current ? (
            running ? (
              <motion.div
                key={"active-" + current}
                className="h-full rounded-full bg-white"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 5, ease: "linear" }}
              />
            ) : (
              <div className="h-full w-full rounded-full bg-white" />
            )
          ) : null}
        </div>
      ))}
    </div>
  </div>
);

/* ============================================================================
   MODAL BERBAGI (FALLBACK TEKS SAJA)
   ========================================================================== */

const ShareModal = ({ isOpen, onClose, shareText }) => {
  if (!isOpen) return null;

  const handleCopy = () => {
    const tempTextArea = document.createElement('textarea');
    tempTextArea.value = shareText;
    tempTextArea.style.position = 'fixed';
    tempTextArea.style.left = '-9999px';
    document.body.appendChild(tempTextArea);
    tempTextArea.focus();
    tempTextArea.select();
    try {
      // document.execCommand('copy') lebih aman di environment iFrame
      document.execCommand('copy');
      window.alert('Pesan berhasil disalin ke clipboard! Sekarang, ambil gambar hasil Anda untuk dibagikan.');
    } catch (err) {
      console.error('Gagal menyalin:', err);
      window.alert('Gagal menyalin pesan. Silakan salin manual.');
    }
    document.body.removeChild(tempTextArea);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#04060E]/85 p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 32, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 32, opacity: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
        className={CARD + " w-full max-w-sm bg-[#0B1226]/95 p-6 text-white"}
        onClick={e => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h3 className="flex items-center gap-2.5 font-display text-[1.2rem] leading-none tracking-[-0.02em]">
            <Share2 size={18} strokeWidth={2.4} className="text-rose-400" />
            Berbagi Gagal
          </h3>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X size={15} strokeWidth={2.4} />
          </button>
        </div>

        <div className="mb-5 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3">
          <p className={EYEBROW + " flex items-center gap-2 text-[10px] text-rose-300"}>
            <AlertOctagon size={14} strokeWidth={2.4} /> Web Share API Tidak Didukung
          </p>
          <p className="mt-2 text-xs leading-relaxed text-white/70">
            <em>Browser</em> Anda tidak mendukung berbagi gambar + teks secara langsung.
            Silakan tekan <strong className="font-bold text-white">Unduh Gambar</strong> lalu salin teks di bawah ini.
          </p>
        </div>

        <p className="mb-2.5 text-[13px] font-medium text-white/60">Salin pesan berikut untuk dibagikan bersama gambar:</p>

        <div className="mb-5 max-h-40 overflow-auto rounded-2xl border border-white/10 bg-black/30 p-4 font-mono text-[11.5px] leading-relaxed text-white/80">
          {shareText}
        </div>

        <motion.button
          onClick={handleCopy}
          whileTap={{ scale: 0.98 }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#0B1226]"
        >
          <Copy size={16} strokeWidth={2.4} /> Salin Teks Pesan
        </motion.button>

      </motion.div>
    </motion.div>
  );
};

/* ============================================================================
   HALAMAN-HALAMAN SLIDE
   ========================================================================== */

// Skala huruf menurut panjang teks, supaya kata panjang tetap muat dan kata
// pendek tetap terasa besar (kelas ditulis literal agar dibaca JIT Tailwind).
const monthSize = (m) => {
  const n = (m || "").length;
  if (n <= 4) return "text-[3.6rem]";
  if (n <= 6) return "text-[3rem]";
  if (n <= 8) return "text-[2.45rem]";
  return "text-[2rem]";
};

const locationSize = (l) => {
  const n = (l || "").length;
  if (n <= 10) return "text-[2.3rem]";
  if (n <= 18) return "text-[1.9rem]";
  return "text-[1.55rem]";
};

// --- 00 · SAMPUL ---

const INTRO_ORBS = [
  { c: "bg-[#2B63B1]/40", s: 280, t: "-8%", l: "-20%", dx: 34, dy: 44, d: 15 },
  { c: "bg-[#07367A]/45", s: 320, t: "52%", l: "42%", dx: -44, dy: -34, d: 18 },
  { c: "bg-orange-500/20", s: 190, t: "16%", l: "66%", dx: 26, dy: 38, d: 13 }
];

const IntroSlide = ({ data, currentYear }) => (
  <SlideShell
    bg="bg-gradient-to-b from-[#0B1C3A] via-[#070F27] to-[#03060F]"
    orbs={INTRO_ORBS}
    glow="rgba(43,99,177,0.32)"
    className="items-center justify-center text-center"
    decor={
      <>
        <Snowfall />
        {/* Aset nataru: ranting pinus berbandul (public/nataru-sprig.svg) */}
        <img
          src="/nataru-sprig.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-10 h-[26%] w-auto opacity-25"
        />
      </>
    }
  >
    {/* Logo resmi Firecek (public/firecek-logo.png) */}
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="relative z-10 mb-[clamp(0.75rem,2.6vh,1.75rem)] flex shrink-0 items-center rounded-full bg-white px-3.5 py-2 shadow-[0_14px_40px_-20px_rgba(0,0,0,0.9)]"
    >
      <img src="/firecek-logo.png" alt="Firecek" className="h-[1.05rem] w-auto" />
    </motion.div>

    {/* Segel api */}
    <motion.div
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 180, damping: 18 }}
      className="relative z-10 mb-[clamp(0.6rem,2vh,1.25rem)] flex shrink-0 items-center justify-center"
    >
      {[0, 1].map((i) => (
        <motion.span
          key={"ring-" + i}
          className="absolute h-[clamp(3.6rem,10vh,5.5rem)] w-[clamp(3.6rem,10vh,5.5rem)] rounded-full border border-orange-400/40"
          animate={{ scale: [1, 1.9], opacity: [0.55, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, delay: i * 1.4, ease: "easeOut" }}
        />
      ))}
      <div className="relative flex h-[clamp(3.6rem,10vh,5.5rem)] w-[clamp(3.6rem,10vh,5.5rem)] items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white/[0.07] shadow-[0_0_70px_-12px_rgba(249,115,22,0.85)] backdrop-blur-xl">
        <span className="translate-y-1">
          <FlameMark size={52} />
        </span>
      </div>
    </motion.div>

    {/* Judul utama. FIRECEK / WRAPPED / tahun ditumpuk vertikal; ukurannya
        dipilih agar lebar ketiga baris nyaris sama sehingga lockup-nya
        membentuk siluet persegi. */}
    <motion.h1 {...rise(0.3)} className="relative z-10 flex shrink-0 flex-col font-display leading-[0.9] tracking-[-0.045em] text-white">
      <span className="bg-gradient-to-r from-[#9DC9F2] via-[#5B9BE0] to-[#2B63B1] bg-clip-text text-[clamp(1.95rem,5.6vh,2.8rem)] text-transparent">
        FIRECEK
      </span>
      <span className="text-[clamp(1.95rem,5.6vh,2.8rem)]">WRAPPED</span>
    </motion.h1>

    <motion.div
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.55, type: "spring", stiffness: 160, damping: 16 }}
      className="relative z-10 shrink-0"
    >
      <h2 className={STAT + " bg-gradient-to-b from-white via-amber-100 to-amber-400 bg-clip-text text-[clamp(3.3rem,11.4vh,6rem)] leading-[0.95] text-transparent"}>
        {currentYear}
      </h2>
      <div className="mx-auto h-px w-full bg-gradient-to-r from-transparent via-white/45 to-transparent" />
    </motion.div>

    {/* Untuk siapa */}
    <motion.div {...rise(1, 24)} className={CARD + " relative z-10 mt-[clamp(0.75rem,2.4vh,1.5rem)] w-full max-w-[17.5rem] shrink-0 overflow-hidden px-5 py-[clamp(0.85rem,2.2vh,1.25rem)]"}>
      <CardFx color="radial-gradient(closest-side, rgba(43,99,177,0.65), transparent)" delay={1.8} />

      <p className={EYEBROW + " relative mb-1.5 text-[clamp(8.5px,1.25vh,10px)] text-sky-300/80"}>Ini Dia Rekapan Spesial Punya</p>
      <p className="relative font-display text-[clamp(1rem,2.6vh,1.25rem)] leading-tight tracking-[-0.02em] text-white">
        {data?.userName || "Memuat..."}
      </p>
    </motion.div>

    {/* Petunjuk */}
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.5, duration: 0.8 }}
      className="relative z-10 mt-[clamp(0.75rem,2.4vh,1.5rem)] flex shrink-0 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-[clamp(11.5px,1.6vh,13px)] font-medium text-sky-200/90 backdrop-blur-md"
    >
      <motion.div
        animate={{ x: [0, 5, 0] }}
        transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }}
      >
        <ArrowRight size={16} strokeWidth={2.8} />
      </motion.div>
      <span>Ketuk untuk mulai</span>
    </motion.div>
  </SlideShell>
);

// --- 01 · INSPEKSI ---

const INSPECTION_THEME = {
  good: {
    bg: "bg-gradient-to-b from-[#06281F] via-[#061B20] to-[#030B12]",
    orbs: [
      { c: "bg-emerald-500/30", s: 280, t: "-6%", l: "-18%", dx: 30, dy: 40, d: 16 },
      { c: "bg-teal-400/20", s: 220, t: "58%", l: "56%", dx: -32, dy: -28, d: 19 }
    ],
    glow: "rgba(16,185,129,0.26)",
    text: "text-emerald-300",
    bar: "bg-gradient-to-r from-emerald-400 to-teal-300",
    from: "#6EE7B7",
    to: "#34D399",
    grad: "from-white via-emerald-100 to-emerald-400",
    cardGlow: "radial-gradient(closest-side, rgba(52,211,153,0.55), transparent)"
  },
  warn: {
    bg: "bg-gradient-to-b from-[#2B1F06] via-[#1B1410] to-[#0A0710]",
    orbs: [
      { c: "bg-amber-500/30", s: 280, t: "-6%", l: "-18%", dx: 30, dy: 40, d: 16 },
      { c: "bg-orange-500/20", s: 220, t: "58%", l: "56%", dx: -32, dy: -28, d: 19 }
    ],
    glow: "rgba(245,158,11,0.24)",
    text: "text-amber-300",
    bar: "bg-gradient-to-r from-amber-400 to-orange-300",
    from: "#FCD34D",
    to: "#F59E0B",
    grad: "from-white via-amber-100 to-amber-400",
    cardGlow: "radial-gradient(closest-side, rgba(245,158,11,0.5), transparent)"
  },
  bad: {
    bg: "bg-gradient-to-b from-[#2B0C09] via-[#1A0812] to-[#0A040C]",
    orbs: [
      { c: "bg-rose-500/30", s: 280, t: "-6%", l: "-18%", dx: 30, dy: 40, d: 16 },
      { c: "bg-orange-600/20", s: 220, t: "58%", l: "56%", dx: -32, dy: -28, d: 19 }
    ],
    glow: "rgba(244,63,94,0.24)",
    text: "text-rose-300",
    bar: "bg-gradient-to-r from-rose-400 to-orange-300",
    from: "#FDA4AF",
    to: "#F43F5E",
    grad: "from-white via-rose-100 to-rose-400",
    cardGlow: "radial-gradient(closest-side, rgba(244,63,94,0.5), transparent)"
  }
};

const InspectionSlide = ({ data }) => {
  const good = data.ontimePercentage > 80;
  const mid = data.ontimePercentage > 50;

  // Tema halaman mengikuti vonisnya: hijau (tepat waktu), ambar (cukup),
  // merah (perlu perhatian) — tapi tetap dalam bahasa gradient yang sama.
  const t = good ? INSPECTION_THEME.good : mid ? INSPECTION_THEME.warn : INSPECTION_THEME.bad;
  const realizedRatio = (data.inspectionsRealized / (data.inspectionsScheduled || 1)) * 100;

  return (
    <SlideShell
      bg={t.bg}
      orbs={t.orbs}
      glow={t.glow}
      glyph={CalendarClock}
      glyphAt="-right-14 -top-8"
      glyphSize={300}
      glyphRotate={8}
      glyphAnim={good ? "sway" : "blink"}
    >
      <motion.div {...rise(0)} className="flex shrink-0 items-center gap-3.5">
        <IconBadge icon={CalendarClock} tone={t.text} anim={good ? "sway" : "blink"} />
        <p className={EYEBROW + " text-white/55"}>Ketepatan Waktu</p>
        <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
      </motion.div>

      <div className="flex flex-1 flex-col justify-center gap-6">
        <motion.h2 {...rise(0.1)} className={TITLE + " text-white"}>
        {good ? (<>Anda sangat<br /><span className={t.text}>Disiplin!</span></>) :
          mid ? (<>Usaha yang<br /><span className={t.text}>Cukup Baik!</span></>) :
            (<>Perlu lebih<br /><span className={t.text}>Konsisten.</span></>)}
        </motion.h2>

        <motion.div {...rise(0.28, 22)} className={CARD + " relative flex items-center gap-5 overflow-hidden px-5 py-5"}>
        <CardFx color={t.cardGlow} delay={1} />

        <Gauge value={data.ontimePercentage} from={t.from} to={t.to} delay={0.5}>
          <span className={STAT + " " + GRAD + " bg-gradient-to-b text-[1.6rem] leading-none " + t.grad}>{data.ontimePercentage}</span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50">Persen</span>
        </Gauge>

        <div className="relative min-w-0 flex-1">
          <p className={BODY + " text-white/75"}>
            Tingkat Ketepatan Waktu: <span className={"font-bold " + t.text}>{data.ontimePercentage}%</span>.
          </p>
          <div className="mt-4">
            <Meter value={realizedRatio} barClass={t.bar} delay={0.8} />
          </div>
        </div>
      </motion.div>

      <motion.div {...rise(0.45, 22)} className="grid grid-cols-2 gap-3">
        <div className={CARD + " flex flex-col justify-between px-4 py-4"}>
          <p className={LABEL + " text-white/45"}>Jadwal Inspeksi</p>
          <p className={STAT + " mt-3 text-[2.1rem] leading-none text-white/80"}>
            <Counter value={data.inspectionsScheduled} delay={0.6} />
          </p>
        </div>
        <div className={CARD + " flex flex-col justify-between px-4 py-4"}>
          <p className={LABEL + " flex items-center gap-1.5 " + t.text}>
            <CheckCircle2 size={12} strokeWidth={2.6} /> Terlaksana
          </p>
          <p className={STAT + " " + GRAD + " mt-3 bg-gradient-to-b text-[2.1rem] leading-none " + t.grad}>
            <Counter value={data.inspectionsRealized} delay={0.75} />
          </p>
        </div>
      </motion.div>
      </div>
    </SlideShell>
  );
};

// --- 02 · BULAN TERSIBUK ---

const BUSY_ORBS = [
  { c: "bg-indigo-500/35", s: 300, t: "-10%", l: "-16%", dx: 36, dy: 42, d: 17 },
  { c: "bg-[#2B63B1]/35", s: 240, t: "56%", l: "54%", dx: -34, dy: -30, d: 20 }
];

const BusyMonthSlide = ({ data }) => (
  <SlideShell
    bg="bg-gradient-to-b from-[#121A4A] via-[#0A1030] to-[#04060F]"
    orbs={BUSY_ORBS}
    glow="rgba(99,102,241,0.28)"
    glyph={BarChart3}
    glyphAt="-left-10 top-8"
    glyphSize={300}
    glyphRotate={12}
    glyphAnim="drift"
  >
    <motion.div {...rise(0)} className="flex shrink-0 items-center gap-3.5">
      <IconBadge icon={BarChart3} tone="text-indigo-300" anim="drift" />
      <p className={EYEBROW + " text-white/55"}>Bulan Tersibuk Anda</p>
      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
    </motion.div>

      <div className="flex flex-1 flex-col justify-center gap-6">
      <motion.h1
        {...rise(0.12)}
        className={"bg-gradient-to-b from-white to-indigo-200 font-display leading-[1.02] tracking-[-0.03em] " + GRAD + " " + monthSize(data.busiestMonth)}
      >
        {data.busiestMonth.toUpperCase()}
      </motion.h1>

      <motion.div {...rise(0.3, 22)} className={CARD + " relative overflow-hidden px-5 py-5"}>
      <CardFx color="radial-gradient(closest-side, rgba(99,102,241,0.6), transparent)" delay={1.1} />

      <p className={LABEL + " relative text-indigo-200/70"}>Dengan total aktivitas</p>
      <div className="relative mt-2 flex items-end gap-3">
        <span className={STAT + " " + GRAD + " bg-gradient-to-b from-white via-indigo-50 to-indigo-300 text-[3.6rem] leading-none"}>
          <Counter value={data.busiestMonthCount} delay={0.5} />
        </span>
        <span className="flex flex-col pb-2 leading-none text-white/70">
          <span className="font-display text-[1.6rem] tracking-[-0.02em] text-indigo-200">X</span>
          <span className="mt-1.5 text-[15px] font-semibold tracking-[-0.01em]">Pengecekan</span>
        </span>
      </div>
    </motion.div>

      <PageQuote delay={0.9} rule="border-indigo-300/50">
        "Di bulan ini, tim Anda bekerja ekstra keras untuk memastikan keamanan."
      </PageQuote>
      </div>
  </SlideShell>
);

// --- 03 · LAPORAN KERUSAKAN ---

const DAMAGE_ORBS = [
  { c: "bg-amber-500/28", s: 290, t: "-8%", l: "-18%", dx: 32, dy: 40, d: 16 },
  { c: "bg-rose-600/22", s: 230, t: "60%", l: "58%", dx: -30, dy: -32, d: 19 }
];

const DamageReportSlide = ({ data }) => {
  const allResolved = data.damageResolved === data.damageCases;
  const resolvedRatio = (data.damageResolved / (data.damageCases || 1)) * 100;

  return (
    <SlideShell
      bg="bg-gradient-to-b from-[#3A2409] via-[#1A1020] to-[#06040E]"
      orbs={DAMAGE_ORBS}
      glow="rgba(245,158,11,0.22)"
      glyph={AlertOctagon}
      glyphAt="-bottom-14 -left-14"
      glyphSize={340}
      glyphRotate={-6}
      glyphOpacity={0.16}
      glyphStroke={3.2}
      glyphAnim="blink"
    >
      <motion.div {...rise(0)} className="flex shrink-0 items-center gap-3.5">
        <IconBadge icon={Wrench} tone="text-amber-300" anim={allResolved ? "beat" : "blink"} />
        <p className={EYEBROW + " text-white/55"}>Laporan Kerusakan</p>
        <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
      </motion.div>

      <div className="flex flex-1 flex-col justify-center gap-6">
        <motion.h2 {...rise(0.1)} className={TITLE + " text-white"}>
          Total<br /><span className="text-amber-300">Kerusakan</span>
        </motion.h2>

        {/* Kartu statistik ini sengaja memakai tampilan versi awal recap:
          label emas, angka berwarna padat (bukan gradien), dan bilah hijau. */}
      <motion.div
        {...rise(0.26, 22)}
        className="relative overflow-hidden rounded-[22px] border border-amber-500/20 bg-white/10 px-6 py-6 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl"
      >
        <CardFx color="radial-gradient(closest-side, rgba(245,158,11,0.5), transparent)" delay={1} />

        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-sm font-semibold uppercase tracking-wider text-amber-200">Total Temuan</p>
            <p className={STAT + " text-[3.75rem] leading-none text-white"}>
              <Counter value={data.damageCases} delay={0.45} />
            </p>
          </div>
          <div className="text-right">
            <p className="mb-1 text-sm font-semibold uppercase tracking-wider text-amber-200">Selesai</p>
            <div className={STAT + " flex items-center justify-end gap-2 text-[2.5rem] leading-none text-green-400"}>
              <Counter value={data.damageResolved} delay={0.6} />
              <CheckCircle size={24} strokeWidth={2.4} />
            </div>
          </div>
        </div>

        <div className="relative mt-4">
          <Meter value={resolvedRatio} barClass="bg-green-500" trackClass="bg-black/30" delay={0.85} />
        </div>
      </motion.div>

      <div>
        <motion.div {...rise(0.45, 22)} className={CARD + " flex items-center gap-4 px-5 py-4"}>
          <PulseIcon
            icon={AlertTriangle}
            size={38}
            stroke={2.2}
            anim={allResolved ? "beat" : "blink"}
            className="text-rose-300 drop-shadow-[0_0_12px_rgba(244,63,94,0.9)]"
          />
          <div className="min-w-0">
            <p className={LABEL + " text-white/45"}>Masalah Paling Sering</p>
            <p className="mt-1 break-words font-display text-[1.15rem] leading-tight tracking-[-0.02em] text-white">
              {data.topIssue}
            </p>
          </div>
        </motion.div>

        <PageQuote delay={1.1} rule="border-amber-300/50" className="mt-5">
          {allResolved ? "Luar biasa! Semua kerusakan telah ditangani." : "Masih ada beberapa PR perbaikan yang perlu diselesaikan."}
        </PageQuote>
        </div>
      </div>
    </SlideShell>
  );
};

// --- 04 · ZONA PALING AMAN ---

const LOCATION_ORBS = [
  { c: "bg-sky-500/32", s: 290, t: "-8%", l: "-16%", dx: 32, dy: 42, d: 17 },
  { c: "bg-emerald-500/22", s: 230, t: "58%", l: "56%", dx: -32, dy: -30, d: 20 }
];

const TopLocationSlide = ({ data }) => {
  const strong = data.topLocationCompliance >= 90;
  const accent = strong ? "text-emerald-300" : "text-amber-300";
  const bar = strong ? "bg-gradient-to-r from-emerald-400 to-teal-300" : "bg-gradient-to-r from-amber-400 to-orange-300";

  return (
    <SlideShell
      bg="bg-gradient-to-b from-[#07304A] via-[#061C36] to-[#03091A]"
      orbs={LOCATION_ORBS}
      glow="rgba(56,189,248,0.26)"
      glyph={MapPin}
      glyphAt="-bottom-10 -right-14"
      glyphSize={300}
      glyphRotate={10}
      glyphAnim="beat"
    >
      <motion.div {...rise(0)} className="flex shrink-0 items-center gap-3.5">
        <IconBadge icon={MapPin} tone="text-sky-300" anim="beat" />
        <p className={EYEBROW + " text-white/55"}>Zona Paling Aman</p>
        <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
      </motion.div>

      <div className="flex flex-1 flex-col justify-center gap-6">
        <motion.h1
          {...rise(0.12)}
          className={"font-display leading-[1.08] tracking-[-0.025em] text-white " + locationSize(data.topLocation)}
        >
          {data.topLocation}
        </motion.h1>

        <motion.div {...rise(0.3, 22)} className={CARD + " relative flex items-center gap-5 overflow-hidden px-5 py-5"}>
        <CardFx color={strong ? "radial-gradient(closest-side, rgba(52,211,153,0.5), transparent)" : "radial-gradient(closest-side, rgba(245,158,11,0.5), transparent)"} delay={1.1} />

        <Gauge value={data.topLocationCompliance} from={strong ? "#6EE7B7" : "#FCD34D"} to={strong ? "#34D399" : "#F59E0B"} delay={0.5}>
          <PulseIcon icon={ShieldCheck} size={40} stroke={1.9} anim={strong ? "beat" : "blink"} className={accent} />
        </Gauge>

        <div className="relative min-w-0 flex-1">
          <p className={LABEL + " text-white/45"}>Tingkat Kepatuhan</p>
          <p className={STAT + " " + GRAD + " mt-2 bg-gradient-to-b text-[2.7rem] leading-none " + (strong ? "from-white via-emerald-100 to-emerald-400" : "from-white via-amber-100 to-amber-400")}>
            {data.topLocationCompliance}<span className="text-[1.4rem]">%</span>
          </p>
          <div className="mt-3.5">
            <Meter value={data.topLocationCompliance} barClass={bar} delay={0.8} />
          </div>
        </div>
      </motion.div>

        <PageQuote delay={1} rule="border-sky-300/50">
          Area ini menjadi contoh teladan bagi seluruh gedung. Pertahankan!
        </PageQuote>
      </div>
    </SlideShell>
  );
};

// --- 05 · REFILL ---

const REFILL_ORBS = [
  { c: "bg-[#2B63B1]/38", s: 300, t: "-10%", l: "-18%", dx: 34, dy: 42, d: 16 },
  { c: "bg-cyan-500/22", s: 240, t: "58%", l: "56%", dx: -32, dy: -30, d: 19 }
];

const RefillSlide = ({ data }) => {
  const hasRefills = (data?.refillCount || 0) > 0;

  return (
    <SlideShell
      bg="bg-gradient-to-b from-[#0A2444] via-[#06152C] to-[#030814]"
      orbs={REFILL_ORBS}
      glow="rgba(43,99,177,0.30)"
      glyph={RefreshCcw}
      glyphAt="-left-12 top-[6%]"
      glyphSize={280}
      glyphRotate={-14}
      glyphAnim="spin"
      decor={
        /* Halaman ini soal isi ulang APAR, jadi gambar tekniknya dipakai di sini */
        <img
          src="/apar-blueprint.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 -right-10 h-[46%] w-auto opacity-25"
        />
      }
    >
      {hasRefills ? (
        // Tampilan Jika Ada Transaksi Refill
        <>
          <motion.div {...rise(0)} className="flex shrink-0 items-center gap-3.5">
            <IconBadge icon={FireExtinguisher} tone="text-sky-300" anim="spin" />
            <p className={EYEBROW + " text-white/55"}>Penyegaran Aset</p>
            <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
          </motion.div>

          <div className="flex flex-1 flex-col justify-center gap-6">
            <div>
            <motion.div {...rise(0.14, 22)} className={CARD + " relative overflow-hidden px-5 py-5"}>
              <CardFx color="radial-gradient(closest-side, rgba(56,189,248,0.5), transparent)" delay={0.9} />

              <div className="relative flex items-end gap-3.5">
                <span className={STAT + " " + GRAD + " bg-gradient-to-b from-white via-sky-50 to-sky-300 text-[4rem] leading-none"}>
                  <Counter value={data.refillCount} delay={0.35} />
                </span>
                <span className="pb-2 font-display text-[1rem] leading-[1.15] tracking-[-0.02em] text-sky-200">
                  Transaksi<br />Refill
                </span>
              </div>
            </motion.div>

            <motion.div {...rise(0.34, 22)} className={CARD + " mt-4 flex items-center gap-4 px-5 py-4"}>
              <PulseIcon icon={TrendingUp} anim="drift" className="text-sky-300" />
              <div className="min-w-0">
                <p className={LABEL + " text-white/45"}>Tipe Terbanyak</p>
                <p className="mt-1 break-words font-display text-[1.15rem] leading-tight tracking-[-0.02em] text-white">
                  {data.refillTypeMost}
                </p>
              </div>
            </motion.div>
          </div>

            <PageQuote delay={0.7} rule="border-sky-300/50">
              "Pencegahan lebih baik daripada penanggulangan. Anda memastikan alat Anda selalu prima."
            </PageQuote>
          </div>
        </>
      ) : (
        // Tampilan Jika TIDAK Ada Transaksi Refill
        <>
          <motion.div {...rise(0)} className="flex shrink-0 items-center gap-3.5">
            <IconBadge icon={FireExtinguisher} tone="text-rose-300" anim="blink" />
            <p className={EYEBROW + " text-white/55"}>Penyegaran Aset</p>
            <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
          </motion.div>

          <div className="flex flex-1 flex-col justify-center gap-6">
            <div>
            <motion.h2 {...rise(0.12)} className="font-display text-[2.6rem] leading-none tracking-[-0.03em] text-white">
              Refill <span className={GRAD + " bg-gradient-to-b from-rose-200 to-rose-500"}>= 0</span>
            </motion.h2>

            <motion.p {...rise(0.26)} className={BODY + " mt-4 max-w-[19rem] text-white/70"}>
              Wah, kami tidak menemukan transaksi refill di catatan Anda tahun ini.
            </motion.p>
          </div>

          <motion.div
            {...rise(0.42, 20)}
            className="flex items-center gap-3.5 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-4 backdrop-blur-md"
          >
            <PulseIcon icon={AlertOctagon} size={22} stroke={2.6} anim="blink" className="text-rose-300 drop-shadow-[0_0_12px_rgba(244,63,94,0.9)]" />
            <p className="text-[13.5px] font-semibold leading-snug text-rose-50">
              Awas! Jangan sampai APAR kedaluwarsa.
            </p>
          </motion.div>
          </div>
        </>
      )}
    </SlideShell>
  );
};

// --- 06 · PERSONA (HALAMAN PENUTUP) ---

// PersonaSlide menerima ref dan handler untuk Download & Share.
// Catatan: slide ini di-capture html2canvas, jadi efek yang tidak didukung
// capture (backdrop-blur, grain, blur orb) sengaja dihindari di sini.
const PersonaSlide = React.forwardRef(({ data, onDownload, onShare, isDownloading, isCapturing, currentYear }, ref) => {
  let persona = {};

  // Memastikan data tidak null sebelum mengakses propertinya
  const safetyScore = data?.safetyScore || 0;

  if (safetyScore >= 90) {
    persona = { title: "THE FIRE COMMANDER", subtitle: "Sang Penakluk Risiko", desc: "Anda tidak hanya mematuhi aturan, Anda menetapkan standar! Aset Anda seperti benteng besi yang tak tertembus api.", bg: "bg-gradient-to-b from-[#0A0718] via-[#4A1A2E] to-[#BE7512]", icon: <Award size={46} className="text-amber-100" strokeWidth={1.6} />, analogy: "🛡️ Benteng Besi", beam: "253,200,110", ring: "border-amber-200/40", glow: "shadow-[0_0_70px_-10px_rgba(251,191,36,0.9)]" };
  } else if (safetyScore >= 70) {
    persona = { title: "THE VIGILANT OWL", subtitle: "Siaga Senyap", desc: "Anda selalu waspada. Meski ada sedikit celah, mata Anda setajam elang dalam memantau jadwal expired.", bg: "bg-gradient-to-b from-[#050C1E] via-[#113F77] to-[#2E8FC9]", icon: <ShieldCheck size={46} className="text-sky-50" strokeWidth={1.6} />, analogy: "🦉 Mata Elang", beam: "125,205,255", ring: "border-sky-200/40", glow: "shadow-[0_0_70px_-10px_rgba(56,189,248,0.9)]" };
  } else {
    persona = { title: "THE GAMBLER", subtitle: "Pemain Api", desc: "Hati-hati! Keberuntungan tidak berlangsung selamanya. Jadwal inspeksi Anda butuh perhatian serius tahun depan.", bg: "bg-gradient-to-b from-[#05070E] via-[#1B2233] to-[#46526B]", icon: <AlertTriangle size={46} className="text-rose-400" strokeWidth={1.6} />, analogy: "🎲 Dadu Panas", beam: "170,190,220", ring: "border-rose-400/30", glow: "shadow-[0_0_70px_-10px_rgba(244,63,94,0.7)]" };
  }

  // Jika menggunakan MOCK data, override persona
  if (data?.userName && data.userName.includes("MOCK DATA FALLBACK")) {
    persona.title = "DEBUG MODE";
    persona.analogy = "🚧 Data Simulasi";
    persona.desc = "Aplikasi berjalan dengan data simulasi karena gagal terhubung ke API Anda. Pastikan server lokal sudah berjalan dan mengizinkan CORS.";
    persona.bg = "bg-gradient-to-b from-[#08040A] via-[#2C1012] to-[#7A3028]";
    persona.beam = "255,150,130";
  }

  // PERBAIKAN: Mengganti template literal di JSX dengan string concatenation
  const containerClass =
    "relative flex h-full w-full flex-col items-center justify-center overflow-hidden px-7 pb-24 pt-[4.5rem] text-center text-white " + persona.bg;

  return (
    <div
      ref={ref} // Ref diletakkan di container slide untuk di-capture
      className={containerClass}
    >
      {/* Vignette supaya teks tetap kontras di atas gradient */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(130% 85% at 50% 4%, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.45) 100%), linear-gradient(180deg, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.12) 38%, rgba(0,0,0,0.18) 100%)"
        }}
      />

      {/* Lampu sorot dari bawah menuju langit. */}
      <Spotlight color={persona.beam} still={isCapturing} />

      {/* Pergantian tahun: kembang api. Dibekukan saat capture. */}
      <Fireworks still={isCapturing} />

      {/* Lockup brand: logo asli di atas kartu kertas supaya tetap terbaca
          di atas warna apa pun, dan aman saat di-capture html2canvas.
          Catatan: kartu ini sengaja block-level (flex + w-max), bukan
          inline-flex — html2canvas tidak menggambar <img> di dalam wadah
          inline-flex saat meng-capture pohon elemen yang besar. */}
      <div className="relative z-10 flex w-max items-center rounded-full bg-white px-3.5 py-2">
        <img src="/firecek-logo.png" alt="Firecek" className="h-[0.95rem] w-auto" />
      </div>

      {/* Medali Persona */}
      <motion.div
        initial={{ scale: 0.55, rotate: -8, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 170, damping: 15 }}
        className="relative z-10 flex items-center justify-center pt-7"
      >
        <span className={"absolute h-[7rem] w-[7rem] rounded-full border " + persona.ring} />
        <span className="absolute h-[8.5rem] w-[8.5rem] rounded-full border border-white/10" />
        <div className={"flex h-[5.5rem] w-[5.5rem] items-center justify-center rounded-full border border-white/30 bg-black/30 " + persona.glow}>
          {persona.icon}
        </div>
      </motion.div>

      {/* Status */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className={EYEBROW + " relative z-10 pt-7 text-white/85"}
      >
        Status Kesiapan {currentYear}
      </motion.p>

      {/* Judul persona */}
      <motion.h1
        {...rise(0.25)}
        className="relative z-10 pt-3 font-display text-[2rem] uppercase leading-[1.14] tracking-[-0.03em]"
      >
        {persona.title}
      </motion.h1>

      {/* Analogi sebagai cap */}
      <div className="relative z-10 pt-5">
        <motion.h2
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.45, duration: 0.5, ease: EASE }}
          className="rounded-full border border-white/25 bg-black/30 px-5 py-2 text-[15px] font-bold text-white"
        >
          {persona.analogy}
        </motion.h2>
      </div>

      {/* Deskripsi */}
      <div className="relative z-10 w-full pt-6">
        <motion.div {...rise(0.6, 26)} className={CARD_SOLID + " px-5 py-5"}>
          <p className="text-[14px] font-medium leading-relaxed text-white/90">"{persona.desc}"</p>
        </motion.div>
      </div>

      {/* Tombol Aksi: Sembunyikan jika isCapturing=true */}
      <motion.div
        // PERBAIKAN: Mengganti template literal di JSX dengan string concatenation
        className={"relative z-10 w-full max-w-[18rem] flex-col gap-2.5 pt-7 " + (isCapturing ? 'hidden' : 'flex')}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.95, duration: 0.6, ease: EASE }}
      >
        {/* Tombol Download Gambar */}
        <button
          onClick={onDownload}
          disabled={isDownloading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-300/40 bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3.5 text-[12.5px] font-bold uppercase tracking-[0.08em] text-white shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9),0_0_34px_-10px_rgba(16,185,129,0.9)] transition-transform duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isDownloading ? (
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}><Loader2 size={17} /></motion.div>
          ) : (
            <Download size={17} strokeWidth={2.4} />
          )}
          {isDownloading ? 'Sedang Mengunduh...' : 'UNDUH GAMBAR HASIL'}
        </button>

        {/* Tombol Bagikan LENGKAP - Memicu Web Share API */}
        <button
          onClick={onShare} // Memanggil fungsi berbagi yang baru
          disabled={isDownloading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-sky-300/40 bg-gradient-to-r from-[#2B63B1] to-[#1B4A8C] px-6 py-3.5 text-[12.5px] font-bold uppercase tracking-[0.08em] text-white shadow-[0_18px_40px_-18px_rgba(0,0,0,0.9),0_0_34px_-10px_rgba(43,99,177,0.95)] transition-transform duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Share2 size={17} strokeWidth={2.4} /> BAGIKAN HASIL LENGKAP
        </button>
      </motion.div>
    </div>
  );
});

/* ============================================================================
   LAYAR MUAT & GALAT
   ========================================================================== */

const LoadingScreen = () => (
  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#0B1C3A] via-[#070F27] to-[#03060F] text-white">
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
    >
      <Loader2 size={48} className="mb-4 text-[#5B9BE0]" />
    </motion.div>
    <p className="animate-pulse text-sm font-medium text-sky-200">Mengambil Data Firecek dari API...</p>
  </div>
);

const ErrorScreen = ({ error, onRetry, customerCode, currentYear }) => (
  <SlideShell
    bg="bg-gradient-to-b from-[#2B0C09] via-[#140A1C] to-[#04050E]"
    orbs={[{ c: "bg-rose-600/28", s: 280, t: "-8%", l: "-16%", dx: 30, dy: 40, d: 16 }]}
    glow="rgba(244,63,94,0.22)"
    className="justify-center"
  >
    <div className="flex items-center gap-3.5">
      <IconBadge icon={AlertTriangle} tone="text-rose-300" />
      <p className={EYEBROW + " text-white/55"}>Koneksi Bermasalah</p>
    </div>

    <h3 className={TITLE + " mt-5 text-white"}>Gagal Memuat<br />Data</h3>

    <p className={BODY + " mt-4 text-white/70"}>
      Gagal tersambung ke URL API Anda (<span className="font-mono text-rose-300">web.firecek.com</span>).
      Ini biasanya disebabkan oleh <span className="font-bold text-rose-300">CORS</span> atau server lokal tidak dapat dijangkau.
    </p>

    <div className={CARD + " mt-5 px-5 py-4"}>
      <p className="text-[13px] font-medium leading-relaxed text-white/80">
        Saat ini beralih menggunakan <strong className="font-bold text-white">Data Simulasi (Mock Data)</strong> untuk <span className="font-bold">{customerCode}</span> tahun <span className="font-bold">{currentYear}</span>.
      </p>
    </div>

    <p className="mt-4 max-w-full break-words font-mono text-[10px] leading-relaxed text-white/45">
      (Detail Error: {error?.message || "Unknown error"})
    </p>

    <button
      onClick={onRetry}
      className="mt-6 w-max rounded-2xl bg-white px-7 py-3 text-[12.5px] font-bold uppercase tracking-[0.08em] text-[#0B1226] transition-transform duration-150 active:scale-95"
    >
      Coba Lagi
    </button>
  </SlideShell>
);

// --- SHELL / FRAME ---

const PhoneFrame = ({ children, onClick, below }) => (
  <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#03060F] font-sans antialiased sm:p-6">
    {/* Cahaya latar meja (tampilan desktop) */}
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          "radial-gradient(60% 48% at 50% 0%, rgba(43,99,177,0.30), transparent 70%), radial-gradient(50% 45% at 85% 102%, rgba(7,54,122,0.45), transparent 70%)"
      }}
    />

    <div className="relative w-full max-w-md">
      <div
        className="relative h-[100dvh] w-full overflow-hidden bg-[#03060F] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)] sm:h-[min(860px,calc(100dvh-3rem))] sm:rounded-[2rem] sm:ring-1 sm:ring-white/10"
        onClick={onClick}
      >
        {children}
      </div>
    </div>

    {below}
  </div>
);

const NavButton = ({ onClick, visible, dir }) => (
  <motion.button
    initial={{ opacity: 0 }}
    animate={{ opacity: visible ? 1 : 0 }}
    transition={{ duration: 0.3 }}
    onClick={onClick}
    aria-hidden={!visible}
    aria-label={dir === "prev" ? "Slide sebelumnya" : "Slide berikutnya"}
    className={
      "flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95 " +
      (visible ? "pointer-events-auto" : "pointer-events-none")
    }
  >
    {dir === "prev" ? <ChevronLeft size={18} strokeWidth={2.6} /> : <ChevronRight size={18} strokeWidth={2.6} />}
  </motion.button>
);

// --- MAIN APP COMPONENT ---

export default function App() {
  // Semua hooks dideklarasikan di awal komponen untuk mematuhi Aturan Hooks React
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const personaSlideRef = useRef(null);

  // API READY STATES
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // New state to control button visibility during capture
  const [isCapturing, setIsCapturing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // SHARE MODAL STATES (for fallback only)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [fallbackShareText, setFallbackShareText] = useState('');

  // States for URL parameters
  const [customerCode, setCustomerCode] = useState(null);
  const [currentYear, setCurrentYear] = useState(null);

  // --- Utility Functions (Dideklarasikan dengan useCallback) ---

  const closeShareModal = () => {
    setIsShareModalOpen(false);
    setFallbackShareText('');
    setIsAutoPlaying(true); // Lanjutkan autoplay jika ditutup
  };

  const handleFallbackShare = useCallback((text) => {
    setFallbackShareText(text);
    setIsShareModalOpen(true);
    setIsAutoPlaying(false); // Stop autoplay when modal is open
  }, []);

  const handleCaptureAndShare = useCallback(async () => {
    // Memastikan data dan customerCode sudah ada
    if (!window.html2canvas || !personaSlideRef.current || isDownloading || !data || !customerCode || !currentYear) {
      window.alert('Mohon tunggu sebentar, atau data belum siap. Coba lagi.');
      return;
    }

    let persona = { title: data.personaTitle, analogy: data.personaAnalogy };

    // PERBAIKAN KRUSIAL: Mengganti template literal multiline dengan string concatenation 
    // untuk menghindari masalah parsing
    const shareText = "Lihat status kesiapan APAR " + data.userName + " tahun " + currentYear + " di Firecek Wrapped! " +
      "Kami mendapatkan gelar " + persona.analogy + " - " + persona.title + "! " +
      "Capai proteksi terbaik untuk aset Anda. Ayo, jadilah #FireCommander! Lindungi aset dari bahaya kebakaran sekarang: https://firecek.com";

    setIsDownloading(true);
    setIsCapturing(true);
    await new Promise(resolve => setTimeout(resolve, 50));

    try {
      const element = personaSlideRef.current;
      const canvas = await window.html2canvas(element, {
        scale: 2,
        logging: false,
        useCORS: true,
      });

      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      // PERBAIKAN: Mengganti template literal dengan string concatenation
      const fileName = "Firecek_Wrapped_" + currentYear + "_" + data.userName.replace(/[^a-zA-Z0-9]/g, '_') + ".png";
      const imageFile = new File([blob], fileName, { type: 'image/png' });

      const shareData = {
        files: [imageFile],
        title: "Firecek Wrapped " + currentYear + ": Status Kesiapan APAR",
        text: shareText,
        url: 'https://firecek.com'
      };

      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        handleFallbackShare(shareText);
      }

    } catch (e) {
      if (e.name !== 'AbortError') {
        console.error("Gagal berbagi menggunakan Web Share API:", e);
        handleFallbackShare(shareText);
      }
    } finally {
      setIsDownloading(false);
      setIsCapturing(false);
    }
  }, [data, isDownloading, handleFallbackShare, customerCode, currentYear]);

  const handleCaptureAndDownload = useCallback(async () => {
    if (!window.html2canvas || !personaSlideRef.current || !data || !currentYear) {
      window.alert('Mohon tunggu sebentar, atau data belum siap. Coba lagi.');
      return;
    }

    setIsDownloading(true);
    setIsCapturing(true);
    await new Promise(resolve => setTimeout(resolve, 50));

    try {
      const element = personaSlideRef.current;
      const canvas = await window.html2canvas(element, {
        scale: 2,
        logging: false,
        useCORS: true,
      });

      const image = canvas.toDataURL('image/png');

      const a = document.createElement('a');
      a.href = image;
      // PERBAIKAN: Mengganti template literal dengan string concatenation
      a.download = "Firecek_Wrapped_" + currentYear + "_" + data.userName.replace(/[^a-zA-Z0-9]/g, '_') + ".png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      window.alert('Gambar hasil wrapped berhasil diunduh!');

    } catch (e) {
      console.error("Gagal mengunduh gambar:", e);
      window.alert('Gagal mengunduh gambar. Silakan coba *screenshot* manual.');
    } finally {
      setIsDownloading(false);
      setIsCapturing(false);
    }
  }, [data, currentYear]);

  // Function to fetch data (Menggunakan API nyata dengan fallback)
  const fetchData = async (code, year) => {
    // Pastikan kode dan tahun valid
    if (!code || !year) {
      setIsLoading(false);
      setError(new Error("Parameter kode_customer atau year tidak ditemukan di URL."));
      setData(MOCK_DB);
      console.warn("Menggunakan data MOCK: Parameter URL hilang.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setCurrentSlide(0);

    try {
      // Coba ambil dari API nyata
      const result = await apiService.getRecapData(code, year);
      setData(result);
    } catch (err) {
      // Jika GAGAL, gunakan data MOCK sebagai fallback
      // PERBAIKAN: Mengganti template literal dengan string concatenation
      const mockData = { ...MOCK_DB, userName: code + " (" + MOCK_DB.userName + ")" };
      setError(err);
      setData(mockData);
      console.warn("Menggunakan data MOCK: Data API gagal dimuat.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- Effects ---

  // 1. Load html2canvas
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    script.onload = () => console.log('html2canvas loaded');
    document.head.appendChild(script);
    return () => {
      document.head.removeChild(script);
    };
  }, []);

  // 2. Parse URL Parameters on Load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('kode_customer') || 'DEFAULT.CODE';
    const year = params.get('year') || String(new Date().getFullYear());

    setCustomerCode(code);
    setCurrentYear(year);
  }, []);

  // 3. Initial Data Load (triggered when customerCode and currentYear are set)
  useEffect(() => {
    if (customerCode && currentYear) {
      fetchData(customerCode, currentYear);
    }
  }, [customerCode, currentYear]); // Dependensi pada customerCode dan currentYear

  // Slide definitions (Menggunakan data yang sudah pasti ada/mock)
  // Pastikan data/currentYear tidak null sebelum digunakan di slides
  const slides = [
    { id: 0, component: <IntroSlide data={data} currentYear={currentYear || 'Tahun'} /> },
    { id: 1, component: <InspectionSlide data={data || MOCK_DB} /> },
    { id: 2, component: <BusyMonthSlide data={data || MOCK_DB} /> },
    { id: 3, component: <DamageReportSlide data={data || MOCK_DB} /> },
    { id: 4, component: <TopLocationSlide data={data || MOCK_DB} /> },
    { id: 5, component: <RefillSlide data={data || MOCK_DB} /> },
    {
      id: 6,
      component: (
        <PersonaSlide
          ref={personaSlideRef}
          data={data || MOCK_DB}
          onShare={handleCaptureAndShare}
          onDownload={handleCaptureAndDownload}
          isDownloading={isDownloading}
          isCapturing={isCapturing}
          currentYear={currentYear || 'Tahun'}
        />
      )
    },
  ];

  const goToSlide = (index) => {
    if (index >= 0 && index < slides.length) {
      setCurrentSlide(index);
    }
  };

  // Logika Autoplay/Auto-scroll
  useEffect(() => {
    // Autoplay hanya berjalan jika data sudah ada dan tidak sedang di-share modal
    if (!isAutoPlaying || !data || isShareModalOpen || isLoading) return;

    // Halaman pembuka tidak maju sendiri: pengguna harus mengetuk dulu.
    if (currentSlide === 0) return;

    const duration = 5000;

    const timer = setTimeout(() => {
      if (currentSlide < slides.length - 1) {
        setCurrentSlide(prev => prev + 1);
      } else {
        setIsAutoPlaying(false); // Stop autoplay setelah slide terakhir
      }
    }, duration);
    return () => clearTimeout(timer);
  }, [currentSlide, isAutoPlaying, slides.length, data, isShareModalOpen, isLoading]);

  // Navigasi keyboard (panah kiri/kanan) untuk pengguna desktop
  useEffect(() => {
    const onKey = (e) => {
      if (isLoading || isShareModalOpen) return;
      if (e.key === 'ArrowRight') setCurrentSlide(prev => Math.min(prev + 1, slides.length - 1));
      if (e.key === 'ArrowLeft') setCurrentSlide(prev => Math.max(prev - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLoading, isShareModalOpen, slides.length]);

  const handleTap = (e) => {
    // Jangan navigasi jika loading, ada error, atau modal terbuka
    if (isLoading || isShareModalOpen) return;
    if (e.target.closest('.debug-controls')) return;

    // Cek apakah yang di-klik adalah tombol, jika ya, jangan navigasi
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
    // Cek apakah yang di-klik adalah tombol di slide Persona
    if (currentSlide === slides.length - 1 && e.target.closest('button')) return;

    const container = e.currentTarget.getBoundingClientRect();
    const relativeClickX = e.clientX - container.left;

    // Navigasi Manual
    if (relativeClickX < container.width / 3) {
      goToSlide(currentSlide - 1);
    } else {
      goToSlide(currentSlide + 1);
    }
  };

  // Jika customerCode/currentYear belum di-set, atau masih loading
  if (isLoading || !customerCode || !currentYear) {
    return (
      <PhoneFrame>
        <LoadingScreen />
      </PhoneFrame>
    );
  }

  // Jika error, tampilkan layar error dengan tombol retry
  if (error) {
    return (
      <PhoneFrame
        below={
          <div className="debug-controls mt-5 text-center">
            <p className={EYEBROW + " text-[10px] text-white/40"}>
              Saat ini menggunakan <span className="font-bold text-rose-300">DATA SIMULASI</span>.
            </p>
          </div>
        }
      >
        <ErrorScreen
          error={error}
          onRetry={() => fetchData(customerCode, currentYear)}
          customerCode={customerCode}
          currentYear={currentYear}
        />
      </PhoneFrame>
    );
  }

  // --- Render Utama Jika Data Sudah Ada (API atau Mock) ---
  return (
    <>
      <PhoneFrame onClick={handleTap}>
        {/* Progress Bars */}
        {currentSlide > 0 && currentSlide < slides.length - 1 && (
          <ProgressBar
            current={currentSlide}
            total={slides.length - 1}
            running={isAutoPlaying}
          />
        )}

        {/* Slide Content.
            Catatan: AnimatePresence TIDAK boleh diberi initial={false}. Prop itu
            disebar lewat PresenceContext ke seluruh anak-cucunya pada render
            pertama, sehingga semua motion di dalam halaman pembuka melewati
            animasi masuknya dan konten langsung muncul jadi. Halaman pembuka
            cukup di-fade (x: 0) supaya tidak ikut menggeser saat pertama tampil. */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: currentSlide === 0 ? 0 : 90 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -90 }}
            transition={{ duration: 0.42, ease: EASE }}
            className="absolute inset-0"
          >
            {slides[currentSlide].component}
          </motion.div>
        </AnimatePresence>

        {/* Controls (Panah Navigasi) — disembunyikan saat capture html2canvas */}
        <div className={"pointer-events-none absolute inset-x-0 bottom-0 z-50 items-center justify-between px-5 pb-5 " + (isCapturing ? "hidden" : "flex")}>
          <NavButton
            dir="prev"
            visible={currentSlide > 0}
            onClick={(e) => { e.stopPropagation(); goToSlide(currentSlide - 1); }}
          />
          <NavButton
            dir="next"
            visible={currentSlide < slides.length - 1 && currentSlide > 0}
            onClick={(e) => { e.stopPropagation(); goToSlide(currentSlide + 1); }}
          />
        </div>
      </PhoneFrame>

      {/* Fallback Share Modal */}
      <AnimatePresence>
        {isShareModalOpen && (
          <ShareModal
            isOpen={isShareModalOpen}
            onClose={closeShareModal}
            shareText={fallbackShareText}
          />
        )}
      </AnimatePresence>
    </>
  );
}
