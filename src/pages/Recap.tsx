import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Activity,
  BatteryMedium,
  CalendarDays,
  Download,
  Sparkles,
} from 'lucide-react';
import { dateKey, readMoods } from './Home';

const MOOD_LABELS: Record<string, string> = {
  'very-happy': 'Sangat senang',
  happy: 'Senang',
  neutral: 'Netral',
  sad: 'Sedih',
  'very-sad': 'Sangat sedih',
};

const MOOD_LEVELS: Record<string, number> = {
  'very-happy': 5,
  happy: 4,
  neutral: 3,
  sad: 2,
  'very-sad': 1,
};

const MOOD_COLORS = ['#1ff498', '#50b7f7', '#f5b93b', '#818cf8', '#fb7185'];

type DayRecap = {
  date: string;
  dayLabel: string;
  moodKey: string;
  moodLevel: number | null;
  energy: number | null;
  activity: string;
};

function readStorageMap(key: string): Record<string, string | number> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function buildLast7Days(): DayRecap[] {
  const moods = readMoods();
  const energyMap = readStorageMap('selaEnergy');
  const activityMap = readStorageMap('selaActivity');

  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + offset);
    const key = dateKey(date);

    const moodKey = moods[key] ?? '';
    const moodLevel = MOOD_LEVELS[moodKey] ?? null;

    const rawEnergy = Number(energyMap[key]);
    const energy = rawEnergy >= 1 && rawEnergy <= 5 ? rawEnergy : null;

    return {
      date: key,
      dayLabel: date.toLocaleDateString('id-ID', { weekday: 'short' }),
      moodKey,
      moodLevel,
      energy,
      activity: String(activityMap[key] ?? ''),
    };
  });
}

function toCsv(rows: DayRecap[]): string {
  const header = 'tanggal,mood,energi,aktivitas';
  const lines = rows.map((row) => {
    const cells = [
      row.date,
      MOOD_LABELS[row.moodKey] ?? '',
      row.energy ?? '',
      row.activity,
    ];
    return cells.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',');
  });

  return [header, ...lines].join('\n');
}

function toChartY(level: number): number {
  return 210 - (level - 1) * 44;
}

export default function Recap() {
  const rows = useMemo(() => buildLast7Days(), []);

  const moodCount = rows.filter((r) => r.moodLevel !== null).length;
  const energyValues = rows
    .map((r) => r.energy)
    .filter((v): v is number => v !== null);

  const avgEnergy =
    energyValues.length > 0
      ? (energyValues.reduce((sum, v) => sum + v, 0) / energyValues.length).toFixed(1)
      : '—';

  const distribution = Object.entries(MOOD_LABELS).map(([key, label], index) => ({
    key,
    label,
    count: rows.filter((r) => r.moodKey === key).length,
    color: MOOD_COLORS[index],
  }));

  const hasAnyData = moodCount > 0 || energyValues.length > 0;

  function handleExportCsv() {
    const csv = toCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'sela-rekap-7-hari.csv';
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="home-aurora min-h-screen relative overflow-hidden transition-colors duration-500 bg-gradient-to-br from-indigo-50/70 via-white to-teal-50/70 dark:from-gray-900 dark:via-gray-950 dark:to-indigo-950">
      <div className="pointer-events-none absolute -top-24 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#50b7f7]/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/4 -right-32 h-[26rem] w-[26rem] rounded-full bg-[#1ff498]/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-violet-300/20 blur-3xl" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
        <motion.header
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8"
        >
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 dark:text-teal-300 hover:text-teal-900 dark:hover:text-teal-200 transition"
            >
              <ArrowLeft size={16} /> Beranda
            </Link>
            <h1 className="mt-3 text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 leading-[1.05]">
              Rekap{' '}
              <span className="bg-gradient-to-r from-[#1ff498] via-[#50b7f7] to-[#40ffaa] bg-clip-text text-transparent">
                mood
              </span>
            </h1>
            <p className="mt-3 text-base sm:text-lg text-gray-600 dark:text-gray-400">
              Ringkasan refleksi 7 hari terakhir, termasuk hari ini.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl px-5 py-3 text-sm font-bold text-white bg-gradient-to-r from-[#0d9488] to-[#0891b2] hover:from-[#0f766e] hover:to-[#0e7490] shadow-lg shadow-teal-300/30 transition"
          >
            <Download size={16} /> Ekspor CSV
          </button>
        </motion.header>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut', delay: 0.08 }}
          className="grid sm:grid-cols-3 gap-4 mb-6"
        >
          <StatCard
            icon={<CalendarDays size={22} />}
            iconBoxClass="from-[#1ff498]/25 to-emerald-400/10 text-emerald-600 dark:text-emerald-300"
            label="Hari tercatat"
            value={`${moodCount} / 7`}
          />
          <StatCard
            icon={<BatteryMedium size={22} />}
            iconBoxClass="from-[#50b7f7]/25 to-indigo-400/10 text-sky-600 dark:text-sky-300"
            label="Rata-rata energi"
            value={energyValues.length > 0 ? `${avgEnergy} / 5` : avgEnergy}
          />
          <StatCard
            icon={<Activity size={22} />}
            iconBoxClass="from-[#40ffaa]/25 to-teal-400/10 text-teal-600 dark:text-teal-300"
            label="Check-in energi"
            value={`${energyValues.length} / 7`}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut', delay: 0.16 }}
          className="grid lg:grid-cols-[1.7fr_1fr] gap-6 md:gap-8 items-start"
        >
          <section className="rounded-3xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-2 border-white/70 dark:border-gray-700 shadow-xl p-5 sm:p-7">
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
              Tren mood &amp; energi
            </h2>
            <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400">
              Skala 1–5 · data yang tidak tercatat ditampilkan kosong.
            </p>

            <div className="flex items-center gap-5 mt-4 text-xs font-semibold text-gray-600 dark:text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full bg-[#0d9488]" /> Mood
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-full bg-[#6366f1]" /> Energi
              </span>
            </div>

            <TrendChart rows={rows} />

            {!hasAnyData && (
              <p className="mt-4 rounded-xl bg-teal-50/70 dark:bg-teal-900/20 p-3 text-sm text-teal-800 dark:text-teal-200">
                Belum ada data. Isi check-in di beranda untuk melihat grafik.
              </p>
            )}
          </section>

          <section className="rounded-3xl bg-gradient-to-br from-emerald-50/80 via-white/80 to-teal-50/80 dark:from-emerald-900/30 dark:via-gray-800/70 dark:to-teal-900/30 backdrop-blur-xl border-2 border-emerald-100 dark:border-emerald-800/50 shadow-xl p-5 sm:p-7">
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
              Distribusi mood
            </h2>
            <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400">
              Jumlah hari untuk setiap mood.
            </p>

            <div className="mt-5 grid gap-4">
              {distribution.map((item) => (
                <div key={item.key}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      {item.label}
                    </span>
                    <strong className="font-extrabold text-gray-900 dark:text-gray-100">
                      {item.count}
                    </strong>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-white/70 dark:bg-gray-700 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(item.count / 7) * 100}%`,
                        background: `linear-gradient(90deg, ${item.color}, ${item.color}99)`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-5 border-t border-emerald-100 dark:border-gray-700 flex items-start gap-2.5 text-sm text-emerald-800/80 dark:text-emerald-200/80">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-[#1ff498]" />
              <span>Tak perlu sempurna. Cukup mulai dari satu hari.</span>
            </div>
          </section>
        </motion.div>

        <p className="mt-6 text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-3xl">
          Mood dipetakan dari 1 (sangat sedih) hingga 5 (sangat senang). Ringkasan berdasarkan data di browser ini, bukan penilaian medis.
        </p>

        <Link
          to="/tracker"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 dark:text-teal-300 underline decoration-teal-400/60 underline-offset-4 hover:text-teal-900 dark:hover:text-teal-200 transition"
        >
          Buka kalender mood <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}

type StatCardProps = {
  icon: React.ReactNode;
  iconBoxClass: string;
  label: string;
  value: string;
};

function StatCard({ icon, iconBoxClass, label, value }: StatCardProps) {
  return (
    <div className="rounded-3xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-2 border-white/70 dark:border-gray-700 shadow-xl p-5 flex items-center gap-4">
      <div
        className={`w-12 h-12 rounded-2xl bg-gradient-to-br border-2 border-white/60 grid place-items-center ${iconBoxClass}`}
      >
        {icon}
      </div>
      <div>
        <span className="block text-xs font-semibold tracking-wide text-gray-500 dark:text-gray-400">
          {label}
        </span>
        <strong className="block text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
          {value}
        </strong>
      </div>
    </div>
  );
}

function TrendChart({ rows }: { rows: DayRecap[] }) {
  return (
    <svg
      className="trend-chart mt-4 w-full h-auto"
      viewBox="0 0 560 250"
      role="img"
      aria-label="Grafik tren mood dan energi tujuh hari terakhir"
    >
      <title>Tren mood dan energi tujuh hari</title>
      <defs>
        <linearGradient id="moodLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1ff498" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>

      {[1, 2, 3, 4, 5].map((level) => {
        const y = toChartY(level);
        return (
          <g key={level}>
            <line x1="35" x2="545" y1={y} y2={y} stroke="#dce7e8" strokeDasharray="3 5" />
            <text x="20" y={y + 5} textAnchor="end" fill="#64748b" fontSize="12">
              {level}
            </text>
          </g>
        );
      })}

      {rows.map((row, i) => {
        const x = 42 + i * 82;
        const prev = i > 0 ? rows[i - 1] : null;
        const prevX = 42 + (i - 1) * 82;

        return (
          <g key={row.date}>
            <text x={x} y="237" textAnchor="middle" fontSize="12" fill="#64748b">
              {row.dayLabel}
            </text>

            {row.moodLevel !== null && (
              <>
                {prev?.moodLevel !== null && prev && (
                  <line
                    x1={prevX}
                    y1={toChartY(prev.moodLevel)}
                    x2={x}
                    y2={toChartY(row.moodLevel)}
                    stroke="url(#moodLine)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}
                <circle
                  cx={x}
                  cy={toChartY(row.moodLevel)}
                  r="5"
                  fill="#0d9488"
                  stroke="#fff"
                  strokeWidth="2"
                />
              </>
            )}

            {row.energy !== null && (
              <>
                {prev?.energy !== null && prev && (
                  <line
                    x1={prevX}
                    y1={toChartY(prev.energy)}
                    x2={x}
                    y2={toChartY(row.energy)}
                    stroke="#6366f1"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray="5 4"
                  />
                )}
                <circle
                  cx={x}
                  cy={toChartY(row.energy)}
                  r="5"
                  fill="#6366f1"
                  stroke="#fff"
                  strokeWidth="2"
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}