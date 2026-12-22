import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react';

export default function Focus() {
  const [duration, setDuration] = useState(60);
  const [remaining, setRemaining] = useState(60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setRemaining((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (remaining === 0) setRunning(false);
  }, [remaining]);

  const phase = (duration - remaining) % 8 < 4 ? 'Tarik napas' : 'Hembuskan napas';

  return (
    <div className="home-aurora min-h-screen relative overflow-hidden transition-colors duration-500 bg-gradient-to-br from-indigo-50/70 via-white to-teal-50/70 dark:from-gray-900 dark:via-gray-950 dark:to-indigo-950">
      <div className="pointer-events-none absolute -top-24 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#50b7f7]/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/4 -right-32 h-[26rem] w-[26rem] rounded-full bg-[#1ff498]/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-violet-300/20 blur-3xl" />

      <div className="workspace focus-space relative z-10">
        <Link className="inline-link" to="/">
          <ArrowLeft size={16} /> Beranda
        </Link>

        <section className="workspace-intro">
          <div>
            <span className="kicker">RUANG JEDA</span>
            <h1>
              Ambil <i>napas.</i>
            </h1>
            <p>
              Latihan napas sederhana dengan ritme nyaman. Berhenti kapan saja jika terasa tidak
              nyaman.
            </p>
          </div>
        </section>

        <section className="checkin-panel focus-panel">
          <div className="kicker">PILIH DURASI</div>
          <div className="focus-duration">
            {[60, 180, 300].map((n) => (
              <button
                key={n}
                disabled={running}
                aria-pressed={duration === n}
                onClick={() => {
                  setDuration(n);
                  setRemaining(n);
                }}
              >
                {n / 60} menit
              </button>
            ))}
          </div>

          <div className={'breath-circle' + (running ? ' breathing' : '')}>
            <span>{running ? phase : remaining === 0 ? 'Selesai' : 'Siap'}</span>
          </div>

          <div className="focus-time" role="timer">
            {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
          </div>

          <div className="focus-controls">
            <button
              className="solid-btn"
              onClick={() => {
                if (remaining === 0) setRemaining(duration);
                setRunning(!running);
              }}
            >
              {running ? <Pause size={16} /> : <Play size={16} />} {running ? 'Jeda' : 'Mulai'}
            </button>
            <button
              className="inline-link"
              onClick={() => {
                setRunning(false);
                setRemaining(duration);
              }}
            >
              <RotateCcw size={16} /> Ulangi
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}