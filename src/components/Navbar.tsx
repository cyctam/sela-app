import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import {
  Menu,
  X,
  ArrowUpRight,
  Home,
  Smile,
  BarChart,
  BookOpen,
  MessageCircle,
  Book,
} from 'lucide-react';

const links = [
  { path: '/', label: 'Home', Icon: Home },
  { path: '/tracker', label: 'Mood', Icon: Smile },
  { path: '/recap', label: 'Recap', Icon: BarChart },
  { path: '/journal', label: 'Journal', Icon: BookOpen },
  { path: '/talkroom', label: 'Talk', Icon: MessageCircle },
  { path: '/insight', label: 'Reading', Icon: Book },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sela-header">
      <div className="sela-nav">
        <Link to="/" className="sela-brand" aria-label="Sela home">
          <span className="sela-symbol" aria-hidden="true">
            <svg viewBox="0 0 40 40">
              <defs>
                <linearGradient id="selaLogo" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2aa3a8" />
                  <stop offset="100%" stopColor="#1f6f8b" />
                </linearGradient>
              </defs>
              <path
                d="M5 26C10 10 19 7 35 10M5 33C12 19 22 16 35 19"
                fill="none"
                stroke="url(#selaLogo)"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="sela-brand-text">
            sela<span className="brand-dot">.</span>
          </span>
        </Link>

        <nav
          className={open ? 'sela-links open' : 'sela-links'}
          aria-label="Main navigation"
        >
          {links.map(({ path, label, Icon }) => {
            const active = pathname === path;
            return (
              <Link
                key={path}
                to={path}
                aria-current={active ? 'page' : undefined}
                className={active ? 'active' : ''}
              >
                <Icon size={18} strokeWidth={active ? 2.4 : 2} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sela-nav-right">
          <Link className="sela-nav-action" to="/tracker">
            <span>Start check-in</span>
            <ArrowUpRight size={15} />
          </Link>

          <button
            className="sela-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
    </header>
  );
}