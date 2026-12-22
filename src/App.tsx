import { Routes, Route, useLocation } from 'react-router-dom';
import { useRef, useEffect } from 'react';

import Navbar from './components/Navbar';
import Home from './pages/Home';
import Recap from './pages/Recap';
import Focus from './pages/Focus';
import MoodTracker from './pages/MoodTracker';
import JournalMood from './pages/JournalMood';
import TalkRoom from './pages/TalkRoom';
import About from './pages/About';
import Insight from './pages/Insight';
import ArticleDetail from './pages/ArticleDetail';

function App() {
  const mainContentRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    mainContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [pathname]);

  return (
    <div className="min-h-screen sela-canvas">
      <Navbar />
      <main ref={mainContentRef} className="site-main relative z-10">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recap" element={<Recap />} />
          <Route path="/jeda" element={<Focus />} />
          <Route path="/about" element={<About />} />
          <Route path="/tracker" element={<MoodTracker />} />
          <Route path="/journal" element={<JournalMood />} />
          <Route path="/talkroom" element={<TalkRoom />} />
          <Route path="/insight" element={<Insight />} />
          <Route path="/insight/artikel/:articleId" element={<ArticleDetail />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;