import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Feather,
  MessageCircle,
  Activity,
  Wind,
  Smile,
  CalendarDays,
  Sparkles,
} from 'lucide-react';

const MOOD_OPTIONS = [
  { id: 'very-happy', label: 'Sangat senang', emoji: '😄', grad: 'from-[#1ff498] to-emerald-500' },
  { id: 'happy', label: 'Senang', emoji: '😊', grad: 'from-[#72e4f8] to-[#50b7f7]' },
  { id: 'neutral', label: 'Netral', emoji: '😐', grad: 'from-amber-400 to-yellow-500' },
  { id: 'sad', label: 'Sedih', emoji: '😔', grad: 'from-indigo-400 to-blue-500' },
  { id: 'very-sad', label: 'Sangat sedih', emoji: '😭', grad: 'from-rose-500 to-pink-600' },
] as const;

const ACTIVITIES = [
  'Belajar / kerja',
  'Istirahat',
  'Keluarga',
  'Teman',
  'Olahraga',
  'Lainnya',
];

const NAV_CARDS = [
  { to: '/journal', title: 'Jurnal', desc: 'Tulis catatan pribadi', Icon: Feather },
  { to: '/talkroom', title: 'Ruang ngobrol', desc: 'Teman refleksi percakapan', Icon: MessageCircle },
  { to: '/insight', title: 'Bacaan', desc: 'Artikel dan latihan', Icon: BookOpen },
  { to: '/jeda', title: 'Ruang jeda', desc: 'Timer latihan napas', Icon: Wind },
];

export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readStorageMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function readMoods(): Record<string, string> {
  return readStorageMap<string>('moodData');
}

const fadeUp: any = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

export default function Home() {
  const today = dateKey();

  const [moodMap, setMoodMap] = useState<Record<string, string>>(readMoods);
  const [selectedMood, setSelectedMood] = useState(() => readMoods()[today] || '');
  const [energy, setEnergy] = useState<number>(() => readStorageMap<number>('selaEnergy')[today] || 0);
  const [activity, setActivity] = useState<string>(() => readStorageMap<string>('selaActivity')[today] || '');
  const [saved, setSaved] = useState(false);

  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    return d;
  });

  const recordedCount = last7Days.filter((d) => Boolean(moodMap[dateKey(d)])).length;

  function handleSave() {
    if (!selectedMood) return;

    const nextMoods = { ...moodMap, [today]: selectedMood };
    localStorage.setItem('moodData', JSON.stringify(nextMoods));
    setMoodMap(nextMoods);

    const nextEnergy = { ...readStorageMap<number>('selaEnergy'), [today]: energy };
    const nextActivity = { ...readStorageMap<string>('selaActivity'), [today]: activity };
    localStorage.setItem('selaEnergy', JSON.stringify(nextEnergy));
    localStorage.setItem('selaActivity', JSON.stringify(nextActivity));

    setSaved(true);
  }

  const formattedDate = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="home-aurora relative min-h-screen overflow-hidden bg-gradient-to-br from-indigo-50/70 via-white to-teal-50/70 transition-colors duration-500 dark:from-gray-900 dark:via-gray-950 dark:to-indigo-950">
      <div className="pointer-events-none absolute -top-24 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#50b7f7]/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/4 -right-32 h-[26rem] w-[26rem] rounded-full bg-[#1ff498]/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-violet-300/20 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-teal-700/80 dark:text-teal-300/80">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#1ff498]" />
            CATATAN HARIAN
          </span>
          <span className="text-sm text-gray-500 dark:text-gray-400">{formattedDate}</span>
        </div>

        <motion.section variants={fadeUp} initial="hidden" animate="show" className="mb-8 md:mb-10">
          <div className="mb-3 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border-2 border-white/60 bg-gradient-to-br from-[#1ff498]/20 to-[#50b7f7]/20 shadow-lg backdrop-blur">
              <Smile className="h-6 w-6 text-teal-600 dark:text-teal-400" />
            </div>
            <span className="text-xs font-semibold tracking-widest text-teal-700/70 uppercase dark:text-teal-300/70">
              Ruang refleksi
            </span>
          </div>

          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight text-gray-900 sm:text-5xl md:text-6xl dark:text-gray-100">
            Ruang untuk{' '}
            <span className="bg-gradient-to-r from-[#1ff498] via-[#50b7f7] to-[#40ffaa] bg-clip-text italic text-transparent">
              berhenti sejenak.
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-gray-600 sm:text-lg dark:text-gray-400">
            Kenali perasaanmu, satu catatan kecil setiap hari.
          </p>
        </motion.section>

        <div className="grid items-start gap-6 md:gap-8 lg:grid-cols-[1.65fr_1fr]">
          <motion.section
            variants={fadeUp}
            initial="hidden"
            animate="show"
            className="rounded-3xl border-2 border-white/70 bg-white/80 p-5 shadow-xl backdrop-blur-xl sm:p-7 dark:border-gray-700 dark:bg-gray-800/80"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-teal-700 dark:text-teal-300">
                <Activity size={16} /> 01 / CHECK-IN
              </span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl dark:text-gray-100">
              Hari ini rasanya bagaimana?
            </h2>
            <p className="mt-2 text-sm text-gray-600 sm:text-base dark:text-gray-400">
              Pilih yang paling mendekati perasaanmu saat ini.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5" role="group" aria-label="Pilih mood">
              {MOOD_OPTIONS.map((option) => {
                const isSelected = selectedMood === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedMood(option.id);
                      setSaved(false);
                    }}
                    className={[
                      'group relative overflow-hidden rounded-2xl border-2 bg-white p-3 text-center transition-all duration-300 sm:p-4 dark:bg-gray-900/50',
                      isSelected
                        ? 'scale-[1.03] border-transparent shadow-lg shadow-teal-300/40 dark:shadow-teal-700/40'
                        : 'border-gray-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md dark:border-gray-700',
                    ].join(' ')}
                  >
                    {isSelected && (
                      <span className={`absolute inset-0 bg-gradient-to-br ${option.grad} opacity-20`} />
                    )}
                    <span className="relative z-10 flex flex-col items-center gap-1.5">
                      <span className="text-3xl transition-transform group-hover:scale-110 sm:text-4xl">
                        {option.emoji}
                      </span>
                      <span className="text-[11px] font-semibold text-gray-700 sm:text-xs dark:text-gray-300">
                        {option.label}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-7 border-t border-gray-200/70 pt-5 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <label htmlFor="energy" className="text-sm font-bold text-gray-800 dark:text-gray-200">
                  Energi hari ini
                </label>
                <span className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                  {energy ? `${energy}/5` : 'Opsional'}
                </span>
              </div>
              <input
                id="energy"
                type="range"
                min={1}
                max={5}
                value={energy || 1}
                onChange={(e) => {
                  setEnergy(Number(e.target.value));
                  setSaved(false);
                }}
                className="mt-3 w-full accent-teal-500"
              />
              <div className="mt-1 flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
                <span>Rendah</span>
                <span>Tinggi</span>
              </div>
            </div>

            <label htmlFor="activity" className="mt-5 block text-sm font-bold text-gray-800 dark:text-gray-200">
              Apa yang paling mewarnai harimu?{' '}
              <small className="ml-1 font-normal text-gray-400">Opsional</small>
            </label>
            <select
              id="activity"
              value={activity}
              onChange={(e) => {
                setActivity(e.target.value);
                setSaved(false);
              }}
              className="mt-2 w-full rounded-xl border-2 border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-teal-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-200"
            >
              <option value="">Pilih aktivitas</option>
              {ACTIVITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!selectedMood}
                onClick={handleSave}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0891b2] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-teal-300/30 transition hover:from-[#0f766e] hover:to-[#0e7490] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saved ? 'Tersimpan ✓' : 'Simpan check-in'}
                <ArrowRight size={16} />
              </button>
              <span role="status" className="text-xs text-gray-500 dark:text-gray-400">
                {saved ? 'Catatan hari ini tersimpan.' : ''}
              </span>
            </div>
          </motion.section>

          <motion.aside
            variants={fadeUp}
            initial="hidden"
            animate="show"
            transition={{ delay: 0.1 }}
            className="rounded-3xl border-2 border-emerald-100 bg-gradient-to-br from-emerald-50/80 via-white/80 to-teal-50/80 p-5 shadow-xl backdrop-blur-xl sm:p-7 dark:border-emerald-800/50 dark:from-emerald-900/30 dark:via-gray-800/70 dark:to-teal-900/30"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-teal-700 dark:text-teal-300">
                <CalendarDays size={16} /> 02 / 7 HARI TERAKHIR
              </span>
              <ArrowDownRight size={18} className="text-teal-600 dark:text-teal-300" />
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl dark:text-gray-100">
              Jejak mood
            </h2>
            <p className="mt-2 text-sm text-gray-600 sm:text-base dark:text-gray-400">
              {recordedCount} dari 7 hari tercatat.
            </p>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/70 dark:bg-gray-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1ff498] to-[#50b7f7] transition-all"
                style={{ width: `${(recordedCount / 7) * 100}%` }}
              />
            </div>

            <div className="mt-6 grid grid-cols-7 gap-1.5">
              {last7Days.map((day) => {
                const key = dateKey(day);
                const mood = MOOD_OPTIONS.find((m) => m.id === moodMap[key]);
                return (
                  <div
                    key={key}
                    className="flex flex-col items-center gap-1.5"
                    title={`${key}: ${mood?.label || 'Belum tercatat'}`}
                  >
                    <span
                      className={[
                        'grid h-9 w-9 place-items-center rounded-full text-base transition',
                        mood
                          ? 'scale-105 bg-gradient-to-br from-[#1ff498] to-[#50b7f7] shadow-md'
                          : 'border-2 border-dashed border-teal-200 bg-white/50 text-gray-300 dark:border-gray-600',
                      ].join(' ')}
                    >
                      {mood?.emoji || '·'}
                    </span>
                    <small className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                      {day.toLocaleDateString('id-ID', { weekday: 'short' })}
                    </small>
                  </div>
                );
              })}
            </div>

            <Link
              to="/recap"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 underline decoration-teal-400/60 underline-offset-4 transition hover:text-teal-900 dark:text-teal-300"
            >
              Lihat rekap mingguan <ArrowRight size={15} />
            </Link>

            <div className="mt-5 flex items-start gap-2.5 border-t border-emerald-100 pt-5 text-sm text-emerald-800/80 dark:border-gray-700 dark:text-emerald-200/80">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-[#1ff498]" />
              <span>Tak perlu sempurna. Cukup mulai dari satu hari.</span>
            </div>
          </motion.aside>
        </div>

        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          className="mt-10 md:mt-12"
        >
          <span className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-teal-700 dark:text-teal-300">
            <Wind size={15} /> RUANG LAINNYA
          </span>
          <h2 className="mt-2 mb-5 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl dark:text-gray-100">
            Lanjutkan refleksi
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {NAV_CARDS.map(({ to, title, desc, Icon }) => (
              <Link
                key={to}
                to={to}
                className="group rounded-2xl border-2 border-gray-100 bg-white/80 p-5 shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl dark:border-gray-700 dark:bg-gray-800/80"
              >
                <div className="flex items-center justify-between">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-[#1ff498]/20 to-[#50b7f7]/20 text-teal-600 dark:text-teal-300">
                    <Icon size={20} />
                  </div>
                  <ArrowUpRight size={17} className="text-gray-300 transition group-hover:text-teal-500" />
                </div>
                <strong className="mt-4 block text-base font-bold text-gray-900 dark:text-gray-100">
                  {title}
                </strong>
                <small className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{desc}</small>
              </Link>
            ))}
          </div>
        </motion.section>

        <footer className="mt-12 flex flex-wrap items-center gap-3 border-t border-gray-200/70 pt-6 text-sm dark:border-gray-700">
          <span className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            sela<span className="text-[#1ff498]">.</span>
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Ruang refleksi pribadi · Bukan pengganti bantuan profesional.
          </span>
        </footer>
      </div>
    </div>
  );
}