import {
  Brain,
  TrendingUp,
  BookOpen,
  Target,
  Lightbulb,
  Activity,
  Heart,
  Phone,
  CheckCircle,
  ChevronRight,
  Loader,
  Flower,
  BookLock,
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { GoogleGenAI } from '@google/genai';
import { motion, AnimatePresence } from 'framer-motion';
import Swal from 'sweetalert2';
import ReactMarkdown from 'react-markdown';
import GradientText from '../components/GradientText';

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
const model = 'gemini-2.5-flash-lite';

interface MoodData {
  [key: string]: string;
}

interface JournalEntry {
  id: string;
  date: string;
  content: string;
  summary?: string;
}

interface MoodAnalysisResult {
  avgMood: string;
  totalDays: number;
  moodCounts: { [key: string]: number };
  trend: 'positive' | 'negative' | 'stable';
  dominantMoodKey: string;
}

interface EmotionGuide {
  name: string;
  definition: string;
  triggers: string[];
  managementTips: string[];
  color: string;
  icon: string;
}

interface LockedWorry {
  text: string;
  type: string;
  date: string;
  aiAnalysis?: string;
}

interface Article {
  id: number;
  title: string;
  summary: string;
  category: string;
  readTime: string;
}

const EMOTION_GUIDES: Record<string, EmotionGuide> = {
  'very-happy': {
    name: 'Sangat Bahagia',
    definition:
      'Keadaan euforia dan kepuasan tertinggi. Anda merasakan kegembiraan dan optimisme yang meluap-luap.',
    triggers: [
      'Pencapaian besar atau tujuan tercapai',
      'Menerima kabar baik yang tak terduga',
      'Waktu berkualitas dengan orang terkasih',
    ],
    managementTips: [
      'Nikmati momen ini dan catat apa yang membuat Anda merasakannya.',
      'Salurkan energi positif ke proyek atau tujuan baru.',
      'Bagikan kegembiraan Anda dengan orang lain (tanpa berlebihan).',
    ],
    color: 'from-green-400 to-teal-500',
    icon: '😄',
  },
  happy: {
    name: 'Bahagia',
    definition:
      'Perasaan senang, puas, dan nyaman secara umum. Anda merasa optimis dan bersemangat.',
    triggers: [
      'Mencapai target kecil harian',
      'Interaksi sosial yang menyenangkan',
      'Menyelesaikan tugas yang tertunda',
    ],
    managementTips: [
      'Pertahankan rutinitas yang mendukung suasana hati ini (tidur cukup, olahraga).',
      'Lakukan *gratitude journaling* untuk menguatkan perasaan positif.',
      'Terus cari kegiatan yang memberi Anda kegembiraan yang berkelanjutan.',
    ],
    color: 'from-yellow-400 to-orange-500',
    icon: '😊',
  },
  neutral: {
    name: 'Netral',
    definition:
      'Kondisi emosional stabil, tenang, dan tidak didorong oleh emosi kuat. Baik untuk fokus dan refleksi.',
    triggers: [
      'Hari yang monoton atau rutin',
      'Istirahat mental dari stres dan drama',
      'Fokus pada tugas-tugas yang membutuhkan konsentrasi tinggi',
    ],
    managementTips: [
      'Gunakan waktu ini untuk refleksi dan perencanaan tanpa tekanan emosional.',
      'Hindari melakukan perubahan drastis; pertahankan stabilitas.',
      "Pastikan 'netral' bukanlah penghindaran dari emosi yang lebih dalam.",
    ],
    color: 'from-blue-400 to-blue-500',
    icon: '😐',
  },
  sad: {
    name: 'Sedih',
    definition:
      'Perasaan tidak bahagia, kecewa, atau kehilangan. Ini adalah sinyal bahwa ada kebutuhan emosional yang belum terpenuhi.',
    triggers: [
      'Kegagalan atau kekecewaan kecil',
      'Kesepian atau isolasi sebentar',
      'Kelelahan atau kurang tidur',
    ],
    managementTips: [
      'Izinkan diri Anda merasakan emosi tersebut tanpa menghakiminya.',
      'Cari dukungan dengan berbicara kepada orang yang Anda percayai.',
      'Lakukan self-care ringan seperti mendengarkan musik santai atau membuat teh hangat.',
    ],
    color: 'from-indigo-400 to-indigo-600',
    icon: '😔',
  },
  'very-sad': {
    name: 'Sangat Sedih/Tertekan',
    definition:
      'Rasa duka yang mendalam, putus asa, atau tertekan. Membutuhkan perhatian dan dukungan serius.',
    triggers: [
      'Peristiwa traumatis atau menyedihkan',
      'Stres berkepanjangan yang tidak tertangani',
      'Masalah kesehatan mental yang membutuhkan bantuan profesional',
    ],
    managementTips: [
      'Prioritaskan konsultasi dengan profesional kesehatan mental (terapis/psikolog).',
      'Fokus pada kebutuhan dasar: makan, tidur, dan hidrasi.',
      'Hindari isolasi; tetap terhubung dengan jaringan dukungan Anda dan minta bantuan.',
    ],
    color: 'from-purple-700 to-red-800',
    icon: '😭',
  },
};

const ARTICLES: Article[] = [
  {
    id: 1,
    title: 'Mengatasi Burnout Akademik',
    summary:
      'Strategi praktis untuk mengenali dan mengatasi kelelahan mental akibat tuntutan akademik.',
    category: 'Akademik',
    readTime: '5 menit',
  },
  {
    id: 2,
    title: 'Mindfulness untuk Pemula',
    summary:
      'Panduan sederhana memulai praktik mindfulness dalam kehidupan sehari-hari.',
    category: 'Teknik',
    readTime: '7 menit',
  },
  {
    id: 3,
    title: 'Membangun Resiliensi Mental',
    summary:
      'Cara mengembangkan ketahanan mental untuk menghadapi tantangan hidup.',
    category: 'Pengembangan Diri',
    readTime: '6 menit',
  },
  {
    id: 4,
    title: 'Mengelola Kecemasan Sosial',
    summary: 'Tips praktis mengatasi rasa gugup dalam situasi sosial.',
    category: 'Sosial',
    readTime: '5 menit',
  },
  {
    id: 5,
    title: 'Pola Tidur Sehat untuk Pelajar',
    summary:
      'Pentingnya tidur berkualitas dan cara memperbaiki sleep hygiene.',
    category: 'Kesehatan',
    readTime: '4 menit',
  },
  {
    id: 6,
    title: 'Teknik Grounding 5-4-3-2-1',
    summary: 'Latihan sederhana untuk mengatasi panic attack dan overwhelm.',
    category: 'Teknik',
    readTime: '3 menit',
  },
  {
    id: 7,
    title: 'Mengatur Ekspektasi Diri Sendiri',
    summary:
      'Belajar membedakan antara ambisi sehat dan perfeksionisme yang merusak.',
    category: 'Pengembangan Diri',
    readTime: '5 menit',
  },
  {
    id: 8,
    title: 'Digital Detox untuk Kesehatan Mental',
    summary:
      'Cara melepaskan ketergantungan pada layar dan kembali ke kehidupan nyata.',
    category: 'Kesehatan',
    readTime: '6 menit',
  },
  {
    id: 9,
    title: 'Menulis Jurnal sebagai Terapi Diri',
    summary:
      'Manfaat menulis harian untuk mengelola emosi dan meningkatkan kesadaran diri.',
    category: 'Teknik',
    readTime: '4 menit',
  },
  {
    id: 10,
    title: 'Mengenali dan Mengatasi Prokrastinasi',
    summary:
      'Memahami akar prokrastinasi dan cara mengubahnya menjadi aksi.',
    category: 'Akademik',
    readTime: '6 menit',
  },
  {
    id: 11,
    title: 'Menjaga Motivasi Jangka Panjang',
    summary: 'Strategi mempertahankan semangat saat tujuan terasa jauh.',
    category: 'Pengembangan Diri',
    readTime: '5 menit',
  },
  {
    id: 12,
    title: 'Menghadapi Kegagalan dengan Bijak',
    summary: 'Mengubah kegagalan dari akhir menjadi awal yang baru.',
    category: 'Pengembangan Diri',
    readTime: '5 menit',
  },
  {
    id: 13,
    title: 'Membangun Rutinitas Pagi yang Menenangkan',
    summary: 'Cara memulai hari dengan tenang dan penuh energi positif.',
    category: 'Kesehatan',
    readTime: '4 menit',
  },
  {
    id: 14,
    title: 'Mengelola Konflik dengan Teman atau Rekan',
    summary: 'Cara berkomunikasi asertif tanpa merusak hubungan.',
    category: 'Sosial',
    readTime: '6 menit',
  },
  {
    id: 15,
    title: 'Mengatasi Rasa Tidak Cukup (Impostor Syndrome)',
    summary:
      "Mengenali dan melawan perasaan sebagai 'penipu' meski sudah berprestasi.",
    category: 'Pengembangan Diri',
    readTime: '5 menit',
  },
  {
    id: 16,
    title: 'Latihan Pernapasan untuk Menenangkan Pikiran',
    summary:
      'Teknik pernapasan sederhana yang bisa dilakukan di mana saja.',
    category: 'Teknik',
    readTime: '3 menit',
  },
  {
    id: 17,
    title: 'Menjaga Keseimbangan Hidup Mahasiswa',
    summary:
      'Tips mengelola waktu antara kuliah, organisasi, dan kehidupan pribadi.',
    category: 'Akademik',
    readTime: '6 menit',
  },
  {
    id: 18,
    title: 'Mengelola Emosi Negatif dengan Sehat',
    summary:
      'Cara mengakui, memahami, dan menyalurkan emosi seperti marah, sedih, atau kecewa.',
    category: 'Kesehatan',
    readTime: '5 menit',
  },
  {
    id: 19,
    title: 'Membangun Kebiasaan Belajar yang Efektif',
    summary:
      'Strategi berbasis sains untuk belajar lebih cerdas, bukan lebih lama.',
    category: 'Akademik',
    readTime: '7 menit',
  },
  {
    id: 20,
    title: 'Menemukan Makna dalam Perjalanan Akademik',
    summary:
      'Menghubungkan studi dengan nilai dan tujuan hidup yang lebih besar.',
    category: 'Pengembangan Diri',
    readTime: '5 menit',
  },
];

const CRISIS_RESOURCES = [
  { title: 'Hotline Bunuh Diri (Kemenkes)', number: '119', type: 'danger' },
  { title: 'Ambulans', number: '118 / 119', type: 'emergency' },
  { title: 'Polisi', number: '110', type: 'emergency' },
  { title: 'Komnas Perempuan', number: '021-3903963', type: 'support' },
];

const analyzeGratitudeWithAI = async (gratitude: string) => {
  try {
    const prompt = `Analisis kalimat rasa syukur ini: "${gratitude}". Berikan respons singkat, positif, dan penuh makna (maksimal 3 kalimat) tentang pentingnya rasa syukur ini untuk kesehatan mental, seolah-olah Anda adalah seorang pendamping mental. Awali dengan emoji 🌟.`;
    const response = await ai.models.generateContent({
      model: model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    return response.text;
  } catch (error) {
    console.error('AI Gratitude Analysis Error:', error);
    return 'Gagal mendapatkan wawasan AI. Coba lagi nanti!';
  }
};

const analyzeWorryWithAI = async (worry: string, type: string, action: string) => {
  try {
    let prompt: string;
    if (type === 'Dapat Dikontrol') {
      prompt = `Kekhawatiran yang terkunci: "${worry}" dan rencana aksi: "${action}". Sebagai pendamping mental, berikan 1-2 kalimat penyemangat yang realistis tentang kekuatan diri untuk fokus pada aksi tersebut. Awali dengan emoji 💪.`;
    } else {
      prompt = `Kekhawatiran yang terkunci: "${worry}" adalah di luar kendali. Sebagai pendamping mental, berikan 1-2 kalimat yang menekankan penerimaan dan pentingnya melepaskan pikiran berlebihan, fokus pada masa kini. Awali dengan emoji 🌬️.`;
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    return response.text;
  } catch (error) {
    console.error('AI Worry Analysis Error:', error);
    return 'Gagal mendapatkan wawasan AI. Fokus pada rencana aksimu!';
  }
};

const analyzeCBTWorksheetWithAI = async (data: {
  situation: string;
  thought: string;
  evidence: string;
  alternative: string;
}) => {
  try {
    const prompt = `Lakukan analisis singkat (maksimal 4 kalimat) terhadap CBT Worksheet ini. Fokus pada perbandingan antara 'Pikiran Otomatis' dan 'Perspektif Alternatif'. Berikan validasi atas usaha mencari alternatif dan penekanan pada realistisnya perspektif baru. Gunakan bahasa yang suportif dan profesional. Awali dengan emoji 🧠.

Situasi: ${data.situation}
Pikiran Otomatis: ${data.thought}
Bukti: ${data.evidence}
Perspektif Alternatif: ${data.alternative}
`;

    const response = await ai.models.generateContent({
      model: model,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    return response.text;
  } catch (error) {
    console.error('AI CBT Analysis Error:', error);
    return 'Gagal melakukan analisis AI. Namun, usaha Anda untuk mengisi lembar kerja ini sudah merupakan langkah besar!';
  }
};

const Insight = () => {
  const [moodData, setMoodData] = useState<MoodData>({});
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'personal' | 'interactive' | 'education'>('personal');

  const [gardenSeeds, setGardenSeeds] = useState<number>(0);
  const [gardenFlowers, setGardenFlowers] = useState<string[]>([]);
  const [gratitudeText, setGratitudeText] = useState('');
  const [canPlantToday, setCanPlantToday] = useState(true);
  const [lastPlantDate, setLastPlantDate] = useState('');
  const [isDark, setIsDark] = useState(document.documentElement.classList.contains('dark'));
  const [aiGratitudeAnalysis, setAiGratitudeAnalysis] = useState<string | null>(null);
  const [isGratitudeLoading, setIsGratitudeLoading] = useState(false);

  const flowerEmojis = ['🌸', '🌺', '🌻', '🌷', '🌹', '🌼', '💮', '🏵️'];

  const [worryText, setWorryText] = useState('');
  const [worryType, setWorryType] = useState<'controllable' | 'uncontrollable' | null>(null);
  const [actionPlan, setActionPlan] = useState('');
  const [lockedWorries, setLockedWorries] = useState<LockedWorry[]>([]);
  const [showWorryVault, setShowWorryVault] = useState(false);
  const [isWorryLoading, setIsWorryLoading] = useState(false);

  const [worksheetStep, setWorksheetStep] = useState(0);
  const [worksheetData, setWorksheetData] = useState({
    situation: '',
    thought: '',
    evidence: '',
    alternative: '',
    aiAnalysis: '',
  });
  const [isCBTLoading, setIsCBTLoading] = useState(false);
  const [aiTriggerAnalysis, setAiTriggerAnalysis] = useState<string | null>(null);
  const [isTriggerLoading, setIsTriggerLoading] = useState(false);

  const [isDataLoaded, setIsDataLoaded] = useState(false);

  useEffect(() => {
    if (window.location.hash === '#artikel') {
      setActiveTab('education');
      setTimeout(() => {
        const artikelElement = document.getElementById('artikel');
        if (artikelElement) {
          artikelElement.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  }, []);

  useEffect(() => {
    const savedMood = localStorage.getItem('moodData');
    const savedJournal = localStorage.getItem('journalEntries');
    const savedSeeds = localStorage.getItem('gardenSeeds');
    const savedFlowers = localStorage.getItem('gardenFlowers');
    const savedLastPlantDate = localStorage.getItem('lastPlantDate');
    const savedWorries = localStorage.getItem('lockedWorries');

    if (savedMood) setMoodData(JSON.parse(savedMood));
    if (savedJournal) setJournalEntries(JSON.parse(savedJournal));
    if (savedSeeds) setGardenSeeds(parseInt(savedSeeds));
    if (savedFlowers) {
      try {
        const parsedFlowers = JSON.parse(savedFlowers);
        if (Array.isArray(parsedFlowers)) {
          setGardenFlowers(parsedFlowers);
        } else {
          setGardenFlowers([]);
        }
      } catch (e) {
        setGardenFlowers([]);
      }
    }
    if (savedWorries) {
      try {
        const parsedWorries = JSON.parse(savedWorries);
        if (Array.isArray(parsedWorries)) {
          setLockedWorries(parsedWorries);
        } else {
          setLockedWorries([]);
        }
      } catch (e) {
        setLockedWorries([]);
      }
    }

    const today = new Date().toISOString().split('T')[0];
    if (savedLastPlantDate && savedLastPlantDate === today) {
      setCanPlantToday(false);
    } else {
      setCanPlantToday(true);
    }
    setLastPlantDate(savedLastPlantDate || '');

    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
          setIsDark(document.documentElement.classList.contains('dark'));
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
    });

    setIsDataLoaded(true);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isDataLoaded) {
      localStorage.setItem('gardenSeeds', gardenSeeds.toString());
      localStorage.setItem('gardenFlowers', JSON.stringify(gardenFlowers));
      localStorage.setItem('lastPlantDate', lastPlantDate);
      localStorage.setItem('lockedWorries', JSON.stringify(lockedWorries));
    }
  }, [gardenSeeds, gardenFlowers, lastPlantDate, lockedWorries, isDataLoaded]);

  const moodAnalysis: MoodAnalysisResult | null = useMemo(() => {
    const entries = Object.entries(moodData);
    if (entries.length === 0) return null;

    const now = new Date();
    const last7Days = entries.filter(([dateKey]) => {
      const date = new Date(dateKey);
      const diffTime = now.getTime() - date.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      return diffDays <= 7;
    });

    const moodValues: { [key: string]: number } = {
      'very-happy': 5,
      happy: 4,
      neutral: 3,
      sad: 2,
      'very-sad': 1,
    };

    const avgMood =
      last7Days.length > 0
        ? last7Days.reduce((sum, [, mood]) => sum + (moodValues[mood] || 3), 0) / last7Days.length
        : 3;

    const moodCounts = last7Days.reduce(
      (acc, [, mood]) => {
        acc[mood] = (acc[mood] || 0) + 1;
        return acc;
      },
      {} as { [key: string]: number }
    );

    let dominantMoodKey = 'neutral';
    let maxCount = 0;

    for (const mood in moodCounts) {
      if (moodCounts[mood] > maxCount) {
        maxCount = moodCounts[mood];
        dominantMoodKey = mood;
      }
    }

    return {
      avgMood: avgMood.toFixed(1),
      totalDays: last7Days.length,
      moodCounts,
      dominantMoodKey,
      trend: avgMood >= 3.5 ? 'positive' : avgMood <= 2.5 ? 'negative' : 'stable',
    };
  }, [moodData]);

  const stopWords = [
    'aku', 'saya', 'kamu', 'dia', 'mereka', 'kita', 'kami',
    'yang', 'dan', 'atau', 'tapi', 'namun', 'juga', 'serta', 'seperti',
    'di', 'ke', 'dari', 'untuk', 'oleh', 'pada', 'tentang', 'dengan', 'tanpa',
    'ini', 'itu', 'adalah', 'ialah', 'merupakan', 'tidak', 'bukan', 'sudah',
    'belum', 'akan', 'sedang', 'saat', 'waktu', 'kalau', 'ketika', 'lagi',
    'ada', 'telah', 'tapi', 'jadi', 'bisa', 'harus', 'cuma', 'hanya',
    'mau', 'ingin', 'pun', 'nya', 'sangat', 'lebih', 'paling', 'kurang',
    'sekali', 'begitu', 'hanya', 'dan', 'juga', 'deh', 'loh', 'nih', 'ya',
  ];

  const topTriggers = useMemo(() => {
    const lowMoodEntries = journalEntries.filter((entry: any) => {
      const dateKey = entry.date.split('T')[0];
      const mood = moodData[dateKey];
      return mood === 'sad' || mood === 'very-sad';
    });

    const phraseFrequency: { [key: string]: number } = {};

    lowMoodEntries.forEach((entry: any) => {
      const content = entry.content.toLowerCase();
      const cleanedContent = content.replace(/[^\w\s]/g, '');
      const words = cleanedContent.split(/\s+/).filter((w) => w.length > 2);

      const hasStopWord = (phraseWords: string[]) => {
        return phraseWords.some((word) => stopWords.includes(word));
      };

      for (let i = 0; i < words.length - 1; i++) {
        const bigramWords = [words[i], words[i + 1]];
        if (!hasStopWord(bigramWords)) {
          const bigram = bigramWords.join(' ');
          phraseFrequency[bigram] = (phraseFrequency[bigram] || 0) + 1;
        }
      }

      for (let i = 0; i < words.length - 2; i++) {
        const trigramWords = [words[i], words[i + 1], words[i + 2]];
        if (!hasStopWord(trigramWords)) {
          const trigram = trigramWords.join(' ');
          phraseFrequency[trigram] = (phraseFrequency[trigram] || 0) + 1;
        }
      }
    });
    return Object.entries(phraseFrequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([word, count]) => ({ word, count }));
  }, [journalEntries, moodData]);

  const todayEmotion = useMemo(() => {
    if (moodAnalysis && moodAnalysis.dominantMoodKey) {
      return EMOTION_GUIDES[moodAnalysis.dominantMoodKey];
    }
    return EMOTION_GUIDES['neutral'];
  }, [moodAnalysis]);

  const analyzeEmotionTriggers = async () => {
    if (journalEntries.length < 5) {
      Swal.fire(
        'Peringatan',
        'Minimal diperlukan 5 entri jurnal untuk analisis pola yang akurat. Saat ini Anda memiliki ' +
          journalEntries.length +
          ' entri.',
        'warning'
      );
      return;
    }

    setIsTriggerLoading(true);
    setAiTriggerAnalysis(null);

    const recentJournals = journalEntries.slice(0, 8);
    const journalText = recentJournals
      .map((entry) => `[${new Date(entry.date).toLocaleDateString('id-ID')}] ${entry.content}`)
      .join('\n---\n');

    const prompt = `Anda adalah psikolog AI yang suportif. Analisis 5-8 entri jurnal terbaru ini untuk menemukan akar masalah emosi (pemicu utama). Buat ringkas dalam Markdown:

## Pemicu Emosi Utama
**Pola Utama:**
* [Pemicu 1]
* [Pemicu 2]
* [Pemicu 3]

**Wawasan Singkat:**
[1 paragraf maks 3 kalimat]

**Langkah Praktis:**
[1 paragraf maks 3 kalimat]

--- DATA JURNAL ---
${journalText}
`;

    try {
      const response = await ai.models.generateContent({
        model: model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      });

      setAiTriggerAnalysis(response.text || null);
    } catch (error) {
      console.error('AI Pattern Analysis Error:', error);
      setAiTriggerAnalysis('Gagal mendapatkan analisis pola emosi. Silakan coba lagi.');
    } finally {
      setIsTriggerLoading(false);
    }
  };

  const plantGratitudeSeed = async () => {
    if (!gratitudeText.trim()) {
      Swal.fire('Peringatan', 'Tuliskan sesuatu yang kamu syukuri terlebih dahulu! 🌱', 'warning');
      return;
    }

    if (!canPlantToday) {
      Swal.fire('Peringatan', 'Anda sudah menanam benih hari ini. Datang lagi besok! 😊', 'warning');
      return;
    }

    setIsGratitudeLoading(true);
    setAiGratitudeAnalysis(null);

    try {
      const aiResult = await analyzeGratitudeWithAI(gratitudeText);
      setAiGratitudeAnalysis(aiResult || null);

      const newFlower = flowerEmojis[Math.floor(Math.random() * flowerEmojis.length)];
      setGardenFlowers((prev) => [...prev, newFlower]);
      setGardenSeeds((prev) => prev + 1);

      const today = new Date().toISOString().split('T')[0];
      setLastPlantDate(today);
      setCanPlantToday(false);
      setGratitudeText('');

      Swal.fire('Sukses', '🌸 Benih rasa syukur berhasil ditanam!', 'success');
    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'Terjadi kesalahan saat menganalisis. Silakan coba lagi.', 'error');
    } finally {
      setIsGratitudeLoading(false);
    }
  };

  const lockWorry = async () => {
    if (!worryText.trim() || !worryType) {
      Swal.fire('Peringatan', 'Lengkapi kekhawatiranmu dan pilih kategorinya! 🔒', 'warning');
      return;
    }

    const typeLabel = worryType === 'controllable' ? 'Dapat Dikontrol' : 'Tidak Dapat Dikontrol';

    if (worryType === 'controllable' && !actionPlan.trim()) {
      Swal.fire('Peringatan', 'Tuliskan rencana aksi untuk kekhawatiran yang dapat dikontrol! 📝', 'warning');
      return;
    }

    setIsWorryLoading(true);

    try {
      const aiResult = await analyzeWorryWithAI(worryText, typeLabel, actionPlan);
      const newWorry: LockedWorry = {
        text: worryText,
        type: typeLabel,
        date: new Date().toLocaleDateString('id-ID'),
        aiAnalysis: aiResult || undefined,
      };

      setLockedWorries((prev) => [...prev, newWorry]);
      setWorryText('');
      setWorryType(null);
      setActionPlan('');
      setShowWorryVault(false);

      Swal.fire('Sukses', '🔒 Kekhawatiran berhasil dikunci!', 'success');
    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'Terjadi kesalahan saat menganalisis. Silakan coba lagi.', 'error');
    } finally {
      setIsWorryLoading(false);
    }
  };

  const worksheetSteps = [
    { title: 'Situasi', question: 'Apa situasi yang membuatmu merasa tertekan?', field: 'situation' },
    { title: 'Pikiran', question: 'Apa pikiran otomatis yang muncul?', field: 'thought' },
    { title: 'Bukti', question: 'Apa bukti yang mendukung pikiran ini?', field: 'evidence' },
    { title: 'Alternatif', question: 'Apa cara pandang alternatif yang lebih seimbang?', field: 'alternative' },
  ];

  const advanceWorksheetStep = async () => {
    if (worksheetStep < worksheetSteps.length - 1) {
      setWorksheetStep((prev) => prev + 1);
    } else {
      setIsCBTLoading(true);
      let aiResult = 'Gagal memuat analisis AI.';
      try {
        aiResult = (await analyzeCBTWorksheetWithAI(worksheetData)) || aiResult;
      } catch (error) {
        console.error(error);
      } finally {
        setWorksheetData((prev) => ({ ...prev, aiAnalysis: aiResult }));
        setWorksheetStep((prev) => prev + 1);
        setIsCBTLoading(false);
      }
    }
  };

  const saveWorksheet = () => {
    setWorksheetStep(0);
    setWorksheetData({
      situation: '',
      thought: '',
      evidence: '',
      alternative: '',
      aiAnalysis: '',
    });
    Swal.fire('Sukses', '✅ Worksheet berhasil disimpan ke Journal!', 'success');
  };

  return (
    <div className="home-aurora min-h-screen relative overflow-hidden transition-colors duration-500 bg-gradient-to-br from-indigo-50/70 via-white to-teal-50/70 dark:from-gray-900 dark:via-gray-950 dark:to-indigo-950">
      <div className="pointer-events-none absolute -top-24 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#50b7f7]/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/4 -right-32 h-[26rem] w-[26rem] rounded-full bg-[#1ff498]/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-violet-300/20 blur-3xl" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10 relative z-10">
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-[#1ff498]/20 to-[#50b7f7]/20 rounded-2xl flex items-center justify-center shadow-lg border-2 border-white/60">
              <Brain className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            </div>
<h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
  <span className="bg-gradient-to-r from-[#1ff498] via-[#50b7f7] to-[#40ffaa] bg-clip-text text-transparent">
    Reading
  </span>
</h1>
          </div>
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-400 ml-[60px]">
            Wawasan, latihan interaktif, dan bacaan untuk kesehatan mentalmu.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="flex flex-wrap gap-2 mb-6"
        >
          {[
            { id: 'personal', label: 'Analisis Personal', icon: Activity },
            { id: 'interactive', label: 'Latihan Interaktif', icon: Target },
            { id: 'education', label: 'Edukasi & Bacaan', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-[#0d9488] to-[#0891b2] text-white shadow-lg shadow-teal-300/30'
                    : 'bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 border border-white/70 dark:border-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </motion.div>

        <AnimatePresence mode="wait">
          {activeTab === 'personal' && (
            <motion.div
              key="personal"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="rounded-3xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-2 border-white/70 dark:border-gray-700 shadow-xl p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-5">
                  <TrendingUp className="w-6 h-6 text-[#1ff498]" />
                  <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white">
                    Pola Mood 7 Hari Terakhir
                  </h2>
                </div>

                {moodAnalysis ? (
                  <div className="space-y-5">
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="rounded-2xl p-4 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30 border border-indigo-100 dark:border-indigo-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Rata-rata Mood</p>
                        <p className="mt-1 text-3xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                          {moodAnalysis.avgMood}/5
                        </p>
                      </div>
                      <div className="rounded-2xl p-4 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/30 dark:to-teal-900/30 border border-emerald-100 dark:border-emerald-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Hari Dicatat</p>
                        <p className="mt-1 text-3xl font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                          {moodAnalysis.totalDays}
                        </p>
                      </div>
                      <div className="rounded-2xl p-4 bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-900/30 dark:to-pink-900/30 border border-rose-100 dark:border-rose-700">
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Tren Mood</p>
                        <p
                          className={`mt-1 text-2xl font-extrabold ${
                            moodAnalysis.trend === 'positive'
                              ? 'text-green-600'
                              : moodAnalysis.trend === 'negative'
                                ? 'text-red-600'
                                : 'text-yellow-600'
                          }`}
                        >
                          {moodAnalysis.trend === 'positive'
                            ? '📈 Membaik'
                            : moodAnalysis.trend === 'negative'
                              ? '📉 Menurun'
                              : '➡️ Stabil'}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-gray-50/80 dark:bg-gray-900/40 p-4 border border-gray-200/70 dark:border-gray-700">
                      <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Distribusi Mood
                      </p>
                      <div className="space-y-3">
                        {Object.entries(moodAnalysis.moodCounts).map(([mood, count]) => (
                          <div key={mood} className="flex items-center gap-3">
                            <span className="text-2xl">
                              {mood === 'very-happy'
                                ? '😄'
                                : mood === 'happy'
                                  ? '😊'
                                  : mood === 'neutral'
                                    ? '😐'
                                    : mood === 'sad'
                                      ? '😔'
                                      : '😢'}
                            </span>
                            <div className="flex-grow h-2.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-[#1ff498] to-[#50b7f7] transition-all duration-500"
                                style={{ width: `${(count / moodAnalysis.totalDays) * 100}%` }}
                              />
                            </div>
                            <span className="text-sm font-bold text-gray-700 dark:text-gray-300 min-w-[36px] text-right">
                              {count}x
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-10 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700">
                    <p className="text-gray-500 dark:text-gray-400">
                      Belum ada data mood. Mulai tracking di halaman Mood Tracker! 📊
                    </p>
                  </div>
                )}
              </div>

              <div className={`bg-gradient-to-br ${todayEmotion.color} rounded-3xl p-5 sm:p-6 shadow-xl text-white border-2 border-white/30`}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-4xl">{todayEmotion.icon}</span>
                  <h2 className="text-xl sm:text-2xl font-extrabold">
                    Emosi Dominan: {todayEmotion.name}
                  </h2>
                </div>
                <p className="text-base sm:text-lg mb-5 opacity-95 leading-relaxed">
                  {todayEmotion.definition}
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4 border border-white/30">
                    <h3 className="font-bold text-sm mb-2">Pemicu Umum</h3>
                    <ul className="space-y-1.5 text-sm">
                      {todayEmotion.triggers.map((trigger, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span>•</span>
                          <span>{trigger}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4 border border-white/30">
                    <h3 className="font-bold text-sm mb-2">Tips Mengelola</h3>
                    <ul className="space-y-2 text-sm">
                      {todayEmotion.managementTips.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-2 border-white/70 dark:border-gray-700 shadow-xl p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Lightbulb className="w-6 h-6 text-fuchsia-600 dark:text-fuchsia-400" />
                  <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white">
                    Pemicu Emosi Utama <span className="text-sm font-medium text-gray-500">(AI)</span>
                  </h2>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 border-l-4 border-indigo-400 pl-3">
                  Analisis pola pemicu emosi dari jurnal mood terbaru Anda.
                </p>

                <button
                  onClick={analyzeEmotionTriggers}
                  disabled={isTriggerLoading || journalEntries.length < 5}
                  className={`w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-white shadow-lg transition ${
                    isTriggerLoading
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-fuchsia-500 to-purple-600 hover:from-fuchsia-600 hover:to-purple-700'
                  }`}
                >
                  {isTriggerLoading ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      <span>Memproses Wawasan Emosi...</span>
                    </>
                  ) : (
                    <>
                      <Brain className="w-4 h-4" />
                      <span>
                        Mulai Analisis Pola Journal (
                        {journalEntries.length < 5
                          ? 'Min. 5 Entri'
                          : `5-${Math.min(journalEntries.length, 8)} Entri Terbaru`}
                        )
                      </span>
                    </>
                  )}
                </button>

                {journalEntries.length < 5 && (
                  <p className="text-xs text-center text-rose-500 mt-3 p-2 bg-rose-50/70 dark:bg-rose-900/20 rounded-lg">
                    ⚠️ Diperlukan minimal 5 entri jurnal untuk memulai analisis AI. (Anda punya:{' '}
                    {journalEntries.length}).
                  </p>
                )}

                {aiTriggerAnalysis && (
                  <div className="mt-5 p-4 bg-fuchsia-50/70 dark:bg-gray-900/60 rounded-2xl border border-fuchsia-200 dark:border-fuchsia-700 overflow-hidden">
                    <h3 className="text-sm font-extrabold text-fuchsia-800 dark:text-fuchsia-400 mb-3 flex items-center gap-2 border-b border-fuchsia-200 dark:border-fuchsia-700 pb-2">
                      <Brain className="w-4 h-4" />
                      Hasil Analisis AI
                    </h3>
                    <div className="prose prose-sm prose-fuchsia dark:prose-invert max-w-none text-gray-800 dark:text-gray-200">
                      <ReactMarkdown>{aiTriggerAnalysis}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'interactive' && (
            <motion.div
              key="interactive"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25 }}
              className="grid lg:grid-cols-2 gap-6 items-start"
            >
              <div className="rounded-3xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-2 border-white/70 dark:border-gray-700 shadow-xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <Flower className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
                      The Gratitude Garden
                    </h2>
                  </div>
                  <span className="text-sm sm:text-base font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent whitespace-nowrap">
                    {gardenSeeds} Benih 🌳
                  </span>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Tulis hal yang kamu syukuri, lalu satu bunga akan mekar di tamanmu. Maksimal satu benih per hari.
                </p>

<div className="bg-gradient-to-b from-sky-50 to-emerald-100 dark:from-gray-900 dark:to-green-950 rounded-2xl p-4 mb-4 h-52 sm:h-56 border-2 border-emerald-300/70 dark:border-emerald-700 relative overflow-hidden flex flex-col justify-between">
  <div className="absolute top-3 right-3 text-2xl z-20">
    {isDark ? '🌙' : '☀️'}
  </div>

                    <div className="relative z-20 flex flex-grow flex-wrap gap-1.5 items-end justify-center pb-12 pt-8">
    {gardenFlowers.length === 0 ? (
      <div className="text-center my-auto">
        <p className="text-gray-600 dark:text-gray-300 text-sm font-medium mb-1">
          Tamanmu masih kosong 🌱
        </p>
        <p className="text-gray-500 dark:text-gray-400 text-xs">
          Mulai tanam benih syukur pertamamu!
        </p>
      </div>
    ) : (
      gardenFlowers.map((flower, index) => (
        <motion.span
          key={index}
          initial={{ scale: 0, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 150, damping: 10 }}
          className="text-3xl sm:text-4xl"
        >
          {flower}
        </motion.span>
      ))
    )}
  </div>


  <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-green-700 to-green-600 dark:from-green-900 dark:to-green-800 z-10 rounded-b-2xl" />
</div>
                <textarea
                  value={gratitudeText}
                  onChange={(e) => {
                    setGratitudeText(e.target.value);
                    setAiGratitudeAnalysis(null);
                  }}
                  className="w-full h-20 px-4 py-3 bg-white dark:bg-gray-900 border-2 border-emerald-200 dark:border-emerald-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400/50 resize-none text-sm text-gray-800 dark:text-gray-200"
                  placeholder="Apa yang kamu syukuri hari ini?"
                  disabled={isGratitudeLoading}
                />

                <button
                  onClick={plantGratitudeSeed}
                  disabled={!canPlantToday || !gratitudeText.trim() || isGratitudeLoading}
                  className="mt-3 w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold rounded-xl text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md"
                >
                  {isGratitudeLoading ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      <span>Menganalisis...</span>
                    </>
                  ) : (
                    <span>{canPlantToday ? '🌱 Tanam Benih Syukur' : 'Sudah Menanam Hari Ini'}</span>
                  )}
                </button>

                {aiGratitudeAnalysis && (
                  <div className="mt-4 bg-blue-50/80 dark:bg-blue-900/20 rounded-xl p-3.5 border border-blue-200 dark:border-blue-700">
                    <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                      <strong className="text-blue-700 dark:text-blue-400">Wawasan AI: </strong>
                      {aiGratitudeAnalysis}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-3xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-2 border-white/70 dark:border-gray-700 shadow-xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <BookLock className="w-6 h-6 text-amber-600" />
                    <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
                      Worry Vault
                    </h2>
                  </div>
                  <span className="text-sm font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                    {lockedWorries.length} Terkunci
                  </span>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Tulis kekhawatiranmu, lalu pisahkan mana yang bisa dikontrol dan mana yang harus dilepas.
                </p>

                {!showWorryVault ? (
                  <button
                    onClick={() => setShowWorryVault(true)}
                    className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl text-sm shadow-md"
                  >
                    Buka Worry Vault
                  </button>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      value={worryText}
                      onChange={(e) => setWorryText(e.target.value)}
                      className="w-full h-20 px-4 py-3 bg-white dark:bg-gray-900 border-2 border-amber-200 dark:border-amber-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400/50 resize-none text-sm text-gray-800 dark:text-gray-200"
                      placeholder="Apa yang membuatmu khawatir?"
                      disabled={isWorryLoading}
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => setWorryType('controllable')}
                        disabled={isWorryLoading}
                        className={`p-3 rounded-xl border-2 text-left transition ${
                          worryType === 'controllable'
                            ? 'border-blue-400 bg-blue-50/70 dark:bg-blue-900/20'
                            : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        <Target className="w-5 h-5 text-blue-600 mb-1" />
                        <p className="font-bold text-sm text-gray-900 dark:text-white">Bisa Dikontrol</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Ada yang bisa kulakukan</p>
                      </button>

                      <button
                        onClick={() => setWorryType('uncontrollable')}
                        disabled={isWorryLoading}
                        className={`p-3 rounded-xl border-2 text-left transition ${
                          worryType === 'uncontrollable'
                            ? 'border-purple-400 bg-purple-50/70 dark:bg-purple-900/20'
                            : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        <Heart className="w-5 h-5 text-purple-600 mb-1" />
                        <p className="font-bold text-sm text-gray-900 dark:text-white">Di Luar Kendali</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Harus dilepaskan</p>
                      </button>
                    </div>

                    {worryType === 'controllable' && (
                      <div className="bg-white dark:bg-gray-900 rounded-xl p-3 border border-amber-200 dark:border-amber-700">
                        <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                          Rencana aksi 5 menit:
                        </label>
                        <input
                          type="text"
                          value={actionPlan}
                          onChange={(e) => setActionPlan(e.target.value)}
                          className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-amber-200 dark:border-amber-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                          placeholder="contoh: Bicara dengan guru, buat jadwal..."
                          disabled={isWorryLoading}
                        />
                      </div>
                    )}

                    {worryType === 'uncontrollable' && (
                      <div className="bg-purple-50/70 dark:bg-purple-900/20 rounded-xl p-3 border border-purple-200 dark:border-purple-700">
                        <p className="text-xs text-gray-700 dark:text-gray-400">
                          <strong>Reminder:</strong> Karena ini di luar kontrolmu, fokus pada menerima dan melepaskan.
                        </p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setShowWorryVault(false);
                          setWorryText('');
                          setWorryType(null);
                          setActionPlan('');
                        }}
                        disabled={isWorryLoading}
                        className="px-4 py-2.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-semibold"
                      >
                        Batal
                      </button>
                      <button
                        onClick={lockWorry}
                        disabled={
                          !worryText.trim() ||
                          !worryType ||
                          (worryType === 'controllable' && !actionPlan.trim()) ||
                          isWorryLoading
                        }
                        className="flex-grow px-4 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {isWorryLoading ? (
                          <>
                            <Loader className="w-4 h-4 animate-spin" />
                            <span>Mengunci...</span>
                          </>
                        ) : (
                          <span>🔒 Kunci Kekhawatiran</span>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {lockedWorries.length > 0 && (
                  <div className="mt-5 space-y-2.5">
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                      Terkunci Terbaru:
                    </h3>
                    {lockedWorries
                      .slice(-3)
                      .reverse()
                      .map((worry, index) => (
                        <div
                          key={index}
                          className="bg-gray-50/80 dark:bg-gray-900/50 rounded-xl p-3 border border-gray-200 dark:border-gray-700"
                        >
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <p className="font-medium text-sm text-gray-900 dark:text-gray-200">
                              {worry.text}
                            </p>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
                                worry.type === 'Dapat Dikontrol'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
                              }`}
                            >
                              {worry.type}
                            </span>
                          </div>
                          {worry.aiAnalysis && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1.5">
                              <strong>AI: </strong>
                              {worry.aiAnalysis}
                            </p>
                          )}
                          <p className="text-[10px] text-gray-400 mt-1.5">🗓️ {worry.date}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-2 border-white/70 dark:border-gray-700 shadow-xl p-5 sm:p-6 lg:col-span-2">
                <div className="flex items-center gap-2.5 mb-4">
                  <Lightbulb className="w-6 h-6 text-purple-600" />
                  <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
                    Buku Latihan CBT
                  </h2>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Latihan singkat untuk menganalisis dan mengubah pola pikirmu dengan metode Cognitive Behavioral Therapy (CBT).
                </p>

                <div className="mb-4 flex items-center gap-1.5">
                  {worksheetSteps.map((_, index) => (
                    <div
                      key={index}
                      className={`h-1.5 flex-grow rounded-full transition-all ${
                        index <= worksheetStep
                          ? 'bg-gradient-to-r from-purple-500 to-indigo-500'
                          : 'bg-gray-200 dark:bg-gray-700'
                      }`}
                    />
                  ))}
                </div>

                {worksheetStep < worksheetSteps.length ? (
                  <div className="space-y-4">
                    <div className="bg-purple-50/60 dark:bg-gray-900 rounded-xl p-4 border border-purple-200 dark:border-purple-700/50">
                      <h3 className="text-base font-bold text-gray-900 dark:text-white mb-1">
                        Langkah {worksheetStep + 1}: {worksheetSteps[worksheetStep].title}
                      </h3>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {worksheetSteps[worksheetStep].question}
                      </p>
                    </div>

                    <textarea
                      value={
                        worksheetData[worksheetSteps[worksheetStep].field as keyof typeof worksheetData]
                      }
                      onChange={(e) =>
                        setWorksheetData((prev) => ({
                          ...prev,
                          [worksheetSteps[worksheetStep].field]: e.target.value,
                        }))
                      }
                      className="w-full h-24 px-4 py-3 bg-white dark:bg-gray-900 border-2 border-purple-200 dark:border-purple-700/50 rounded-xl focus:outline-none resize-none text-sm text-gray-800 dark:text-gray-200"
                      placeholder="Tulis jawabanmu di sini..."
                      disabled={isCBTLoading}
                    />

                    <div className="flex gap-2">
                      {worksheetStep > 0 && (
                        <button
                          onClick={() => setWorksheetStep((prev) => prev - 1)}
                          disabled={isCBTLoading}
                          className="px-4 py-2.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-semibold"
                        >
                          ← Kembali
                        </button>
                      )}
                      <button
                        onClick={advanceWorksheetStep}
                        disabled={
                          !worksheetData[
                            worksheetSteps[worksheetStep].field as keyof typeof worksheetData
                          ].trim() || isCBTLoading
                        }
                        className="flex-grow px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {isCBTLoading && worksheetStep === worksheetSteps.length - 1 ? (
                          <>
                            <Loader className="w-4 h-4 animate-spin" />
                            <span>Menganalisis...</span>
                          </>
                        ) : (
                          <span>
                            {worksheetStep === worksheetSteps.length - 1
                              ? 'Analisis & Selesai →'
                              : 'Lanjut →'}
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-xl p-4 border border-purple-200 dark:border-purple-700/50 bg-purple-50/40 dark:bg-gray-900/50">
                      <h3 className="text-base font-bold text-purple-600 dark:text-purple-400 mb-3">
                        Rangkuman & Analisis CBT
                      </h3>
                      <div className="grid sm:grid-cols-2 gap-3 text-sm">
                        <div className="bg-white dark:bg-gray-900 rounded-xl p-3">
                          <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1 text-xs">
                            Situasi
                          </p>
                          <p className="text-gray-600 dark:text-gray-400">{worksheetData.situation}</p>
                        </div>
                        <div className="bg-white dark:bg-gray-900 rounded-xl p-3">
                          <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1 text-xs">
                            Pikiran Otomatis
                          </p>
                          <p className="text-gray-600 dark:text-gray-400">{worksheetData.thought}</p>
                        </div>
                        <div className="bg-white dark:bg-gray-900 rounded-xl p-3">
                          <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1 text-xs">
                            Perspektif Alternatif
                          </p>
                          <p className="text-gray-600 dark:text-gray-400">{worksheetData.alternative}</p>
                        </div>
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-3 border border-yellow-200 dark:border-yellow-700">
                          <p className="font-semibold text-yellow-800 dark:text-yellow-400 mb-1 text-xs">
                            Analisis AI
                          </p>
                          <p className="text-gray-700 dark:text-gray-300">
                            {worksheetData.aiAnalysis || 'Sedang memuat analisis AI...'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setWorksheetStep(0);
                          setWorksheetData({
                            situation: '',
                            thought: '',
                            evidence: '',
                            alternative: '',
                            aiAnalysis: '',
                          });
                        }}
                        className="px-4 py-2.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-semibold"
                      >
                        Mulai Ulang
                      </button>
                      <button
                        onClick={saveWorksheet}
                        className="flex-grow px-4 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl text-sm font-semibold"
                      >
                        Simpan ke Journal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'education' && (
            <motion.div
              key="education"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="rounded-3xl bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-2 border-white/70 dark:border-gray-700 shadow-xl p-5 sm:p-6">
                <div className="flex items-center gap-2.5 mb-5">
                  <BookOpen className="w-6 h-6 text-emerald-600" />
                  <h2 id="artikel" className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
                    Pusat Artikel & Wawasan
                  </h2>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ARTICLES.map((article) => (
                    <a
                      key={article.id}
                      href={`/insight/artikel/${article.id}`}
                      className="group block bg-white/80 dark:bg-gray-900/70 rounded-2xl p-4 border border-white/70 dark:border-gray-700 hover:border-teal-300 hover:shadow-lg transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 rounded-full">
                          {article.category}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                          {article.readTime}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm sm:text-base text-gray-900 dark:text-white mb-1.5 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                        {article.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 leading-relaxed mb-3">
                        {article.summary}
                      </p>
                      <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                        Baca <ChevronRight className="w-4 h-4 ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/40 dark:to-teal-900/40 border-2 border-emerald-200 dark:border-emerald-700 shadow-xl p-5 sm:p-6">
                <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  Tips Menjaga Kesehatan Mental
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    'Tidur 7-9 jam setiap malam',
                    'Olahraga ringan 20-30 menit/hari',
                    'Batasi konsumsi media sosial',
                    'Praktikkan gratitude journaling',
                    'Jaga koneksi sosial yang bermakna',
                    'Makan makanan bergizi seimbang',
                    'Luangkan waktu untuk hobi',
                    'Jangan ragu mencari bantuan profesional',
                  ].map((tip, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2.5 bg-white/80 dark:bg-gray-800/80 rounded-xl p-3 border border-emerald-100 dark:border-emerald-700"
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-700 dark:text-gray-200 font-medium">{tip}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900/30 dark:to-rose-900/30 border-2 border-red-200 dark:border-red-700 shadow-xl p-5 sm:p-6">
                <div className="flex items-center gap-2.5 mb-4">
                  <Phone className="w-5 h-5 text-red-600" />
                  <h2 className="text-lg sm:text-xl font-extrabold text-red-900 dark:text-red-200">
                    Pusat Bantuan Krisis
                  </h2>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                  Jika kamu atau seseorang yang kamu kenal dalam keadaan darurat, segera hubungi layanan berikut:
                </p>

                <div className="space-y-3">
                  {CRISIS_RESOURCES.map((resource, index) => (
                    <div
                      key={index}
                      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl border-2 ${
                        resource.type === 'danger'
                          ? 'bg-red-100/70 border-red-300 dark:bg-red-950/50 dark:border-red-700'
                          : resource.type === 'emergency'
                            ? 'bg-yellow-100/70 border-yellow-300 dark:bg-yellow-950/50 dark:border-yellow-700'
                            : 'bg-blue-100/70 border-blue-300 dark:bg-blue-950/50 dark:border-blue-700'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-gray-900 dark:text-white text-sm sm:text-base">
                          {resource.title}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">Tersedia 24/7</p>
                      </div>
                      <a
                        href={`tel:${resource.number.split('/')[0].trim()}`}
                        className={`text-center px-4 py-2 rounded-xl font-bold text-sm text-white ${
                          resource.type === 'danger'
                            ? 'bg-red-600 hover:bg-red-700'
                            : resource.type === 'emergency'
                              ? 'bg-yellow-600 hover:bg-yellow-700'
                              : 'bg-blue-600 hover:bg-blue-700'
                        } transition`}
                      >
                        📞 {resource.number}
                      </a>
                    </div>
                  ))}
                </div>

                <div className="mt-5 bg-white/80 dark:bg-gray-800/80 rounded-xl p-4 border border-red-200 dark:border-red-700">
                  <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                    ⚠️ <strong className="text-red-700 dark:text-red-400">Penting:</strong> Jika kamu merasa dalam bahaya, segera hubungi nomor darurat di atas atau cari bantuan dari orang terdekat. Kamu tidak sendirian. 💙
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Insight;