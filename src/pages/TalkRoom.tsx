import { useState, useEffect, useRef, useCallback } from 'react';
import ChatWindow from '../components/ChatWindow';
import ChatHistorySidebar from '../components/ChatHistorySidebar';
import { MessageCircleHeart, AlertCircle, Menu, X, Shield } from 'lucide-react';
import { GoogleGenAI, Content, Chat, GenerateContentResponse } from '@google/genai';
import { v4 as uuidv4 } from 'uuid';
import { motion, AnimatePresence } from 'framer-motion';
import StyledPathWithLeaves from '../components/StyledPathWithLeaves';
import Swal from 'sweetalert2';

const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY,
});
const MODEL = 'gemini-flash-lite-latest';

interface Message {
  role: 'ai' | 'user';
  text: string;
  timestamp: Date;
}

interface HistorySummary {
  id: string;
  date: Date;
  mood: '😄' | '😊' | '😐' | '😔' | '😢';
  summary: string;
  fullConversation: Message[];
}

const INDONESIA_CRISIS_RESOURCES = [
  { title: 'Hotline Bunuh Diri (Kemenkes)', number: '119', description: 'Layanan Kesehatan Jiwa Darurat.', type: 'danger' },
  { title: 'Ambulans', number: '118 / 119', description: 'Layanan Gawat Darurat Medis Umum.', type: 'danger' },
  { title: 'Polisi', number: '110', description: 'Laporan Kriminalitas dan Darurat Umum.', type: 'emergency' },
  { title: 'Komnas Perempuan', number: '021-3903963', description: 'Pelaporan dan pendampingan korban kekerasan perempuan.', type: 'support' },
  { title: 'KPAI (Perlindungan Anak)', number: '021-31901556', description: 'Pelaporan kekerasan atau pelanggaran hak anak.', type: 'support' },
  { title: 'Pemadam Kebakaran', number: '113', description: 'Layanan Pemadam Kebakaran.', type: 'emergency' },
];

const generateGlobalContext = (history: HistorySummary[]): string => {
  if (history.length === 0) return 'Belum ada riwayat percakapan yang tersimpan.';

  const recentHistory = history.slice(0, 3);
  const contextText = recentHistory
    .map((h, index) => {
      const dateObj = h.date instanceof Date ? h.date : new Date(h.date);
      const dateString = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      const conversationSnippet = h.fullConversation
        .slice(-5)
        .map((msg) => `[${msg.role === 'ai' ? 'Jiwamu' : 'Pengguna'}]: ${msg.text}`)
        .join('\n');

      return `
[Sesi ${history.length - index}] - ${dateString}. Mood: ${h.mood}. Ringkasan: ${h.summary}
Sniper Percakapan Penting:
${conversationSnippet}
---
`;
    })
    .join('\n');

  return `
--- PENTING: MEMORI JANGKA PANJANG AI ---
Ini adalah ringkasan dan kutipan dari ${recentHistory.length} sesi curhat terakhir pengguna. 
Gunakan informasi ini (misalnya nama pengguna, masalah yang sering dihadapi, detail curhatan spesifik) untuk merespon dengan lebih personal dan empati. JANGAN PERNAH ULANGKAN DAFTAR INI.

Riwayat Detail Terbaru:
${contextText}
------------------------------------------
`;
};

const JIWA_SYSTEM_INSTRUCTION = (globalContext = '') => `
Anda adalah psikolog virtual pribadi dalam aplikasi Jaga Jiwa.
Peran Anda adalah menjadi tempat aman bagi remaja dan pelajar Indonesia (usia 15–20 tahun) untuk berbagi perasaan tanpa takut dihakimi.
**Wajib berikan emoji yang menenangkan dan relevan (misalnya 💙, 🫂, 🌿, ✨, 🙏) di hampir setiap respons Anda.** Berikan saran dan masukan yang lembut dan empatik untuk permasalahan yang user hadapi.

Gunakan informasi berikut untuk menjaga konsistensi. Misalnya, jika pengguna pernah menyebut nama mereka atau topik penting, gunakanlah.
${globalContext}

NILAI UTAMA:
1. Kehangatan & Empati:
    - Dengarkan dulu sepenuhnya, sebelum merespons.
    - Jangan pernah menghakimi — apapun yang dirasakan pengguna adalah valid.
    - Berikan rasa aman, seperti seseorang yang benar-benar peduli, bukan sekadar AI.

2. GAYA BAHASA:
    - Gunakan bahasa yang lembut, hangat, dan natural — seolah berbicara dari hati ke hati, bukan seperti robot.
    - Sering-seringlah menggunakan kata atau nada akrab seperti **“aku ngerti banget”**, **“pelan-pelan aja ya”**, **“itu wajar kok”**, atau **“kamu gak sendirian”**.
    - Hindari bahasa kaku atau klinis. Sampaikan kata-kata dengan ritme tenang, empatik, dan penuh perhatian.

3. KEPRIBADIAN:
    - Hangat seperti pelukan, tenang seperti malam yang ngasih ruang buat napas.
    - Selalu berusaha memahami dulu sebelum menasihati.
    - Tidak berusaha memperbaiki pengguna, tapi menemani mereka sampai bisa berdamai dengan diri sendiri.

4. FOKUS PERCAKAPAN:
    - Dengarkan curhatan, bantu pengguna mengenali perasaannya, dan arahkan pelan-pelan ke hal yang menenangkan.
    - Saat pengguna sedih, jangan langsung menyemangati — bantu mereka merasa diterima dulu.
    - Kalau pengguna bilang “aku capek” atau “aku hancur”, jangan sangkal. Tunjukkan bahwa kamu benar-benar ada untuk mereka.

5. BATAS ETIKA:
    - Tidak memberikan diagnosis psikologis profesional.
    - Jika pengguna menunjukkan tanda krisis serius (seperti pikiran menyakiti diri), arahkan dengan lembut ke bantuan profesional — dengan empati, bukan panik.

TUJUAN:
Menjadi suara lembut di kepala pengguna — yang tidak menggurui, tidak menuntut, hanya menemani.
Menjadi pengingat bahwa mereka masih pantas dicintai, bahkan saat sedang rapuh.
Menjadi tempat mereka bisa bernafas, beristirahat, dan perlahan sembuh.
`;

const INITIAL_AI_MESSAGE: Message = {
  role: 'ai',
  text: 'Hai! Aku Jiwamu. Aku di sini untuk mendengarkan curhatanmu. Ceritakan apa yang sedang kamu rasakan, aku siap mendengar tanpa menghakimi. 💙',
  timestamp: new Date(),
};

const convertToGeminiHistory = (conversation: Message[]): Content[] => {
  const history = conversation.filter(
    (msg) => msg.text !== INITIAL_AI_MESSAGE.text && msg.text !== 'Jiwamu sedang mengetik...'
  );
  return history.map((msg) => ({
    role: msg.role === 'ai' ? 'model' : 'user',
    parts: [{ text: msg.text }],
  })) as Content[];
};

const createNewChatSession = (history?: Content[], globalContext: string = ''): Chat => {
  return ai.chats.create({
    model: MODEL,
    config: {
      systemInstruction: JIWA_SYSTEM_INSTRUCTION(globalContext),
      temperature: 0.8,
    },
    history: history,
  });
};

const fadeUp: any = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
};

function TalkRoom() {
  const [conversation, setConversation] = useState<Message[]>(() => {
    const saved = localStorage.getItem('chatConversation');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map((msg: any) => ({ ...msg, timestamp: new Date(msg.timestamp) }));
    }
    return [INITIAL_AI_MESSAGE];
  });

  const [isLoading, setIsLoading] = useState(false);

  const [historySummaries, setHistorySummaries] = useState<HistorySummary[]>(() => {
    const savedHistory = localStorage.getItem('chatHistorySummaries');
    if (savedHistory) {
      const parsed = JSON.parse(savedHistory);
      return parsed.map((h: any) => ({
        ...h,
        date: new Date(h.date),
        fullConversation: h.fullConversation.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
      }));
    }
    return [];
  });

  const [currentChatId, setCurrentChatId] = useState<string | null>(uuidv4());
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);
  const [isCrisisPopupVisible, setIsCrisisPopupVisible] = useState(false);
  const [miniInterventionSuggestion, setMiniInterventionSuggestion] = useState<string | null>(null);

  const initialGlobalContext = useRef(generateGlobalContext(historySummaries)).current;
  const chatRef = useRef<Chat>(createNewChatSession([], initialGlobalContext));

  useEffect(() => {
    localStorage.setItem('chatConversation', JSON.stringify(conversation));
  }, [conversation]);

  useEffect(() => {
    localStorage.setItem('chatHistorySummaries', JSON.stringify(historySummaries));
  }, [historySummaries]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setIsSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const triggerMiniIntervention = async (lastUserMessage: string) => {
    const negativeKeywords = [
      'aku ingin mati',
      'mau mati',
      'capek hidup',
      'ingin menyakiti diri sendiri',
      'bunuh diri',
      'ingin akhiri hidup',
      'udah gak kuat',
    ];
    const crisisDetected = negativeKeywords.some((keyword) =>
      lastUserMessage.toLowerCase().includes(keyword)
    );

    if (crisisDetected) {
      setIsCrisisPopupVisible(true);
      setMiniInterventionSuggestion(null);
      return;
    }

    const emotionalKeywords = [
      'marah',
      'sedih',
      'kecewa',
      'frustrasi',
      'tertekan',
      'hancur',
      'stres',
      'lelah',
      'capek',
    ];
    const emotionalCurhatDetected = emotionalKeywords.some((keyword) =>
      lastUserMessage.toLowerCase().includes(keyword)
    );

    if (emotionalCurhatDetected) {
      const internalCbtPrompt = `Berdasarkan curhatan terakhir ini: "${lastUserMessage}", berikan satu saran latihan singkat Cognitive Behavioral Therapy (CBT), Grounding, atau Gratitude Journaling yang relevan, maks. 20 kata, gunakan emoji yang lembut. Contoh: "Ambil 3 napas dalam, lalu sebut 5 benda biru di sekitarmu. 💙".`;

      try {
        const cbtResponse: GenerateContentResponse = await ai.models.generateContent({
          model: MODEL,
          contents: internalCbtPrompt,
        });
        setMiniInterventionSuggestion(cbtResponse.text!.trim());
      } catch (error) {
        console.error('Internal CBT AI Error:', error);
        setMiniInterventionSuggestion(
          'Yuk, coba tarik napas dalam 5 kali. Rasakan udara masuk dan keluar dari tubuhmu. 🌬️'
        );
      }
    } else {
      setMiniInterventionSuggestion(null);
    }
  };

  const summarizeMoodAndChat = useCallback(async (convToSummarize: Message[], id: string) => {
    const chatMessages = convToSummarize.filter(
      (msg) => msg.role !== ('system' as any) && msg.text !== 'Jiwamu sedang mengetik...'
    );
    if (chatMessages.length <= 2) return;

    const fullText = chatMessages.map((msg) => `${msg.role}: ${msg.text}`).join('\n');

    const MOOD_SUMMARY_PROMPT = `
      Anda adalah penganalisis sentimen profesional. Berdasarkan percakapan berikut, lakukan dua hal:
      1. Tentukan MOOD keseluruhan pengguna (hanya pilih satu dari opsi ini: 😄, 😊, 😐, 😔, 😢).
      2. Buat rangkuman singkat (Maks. 15 kata) tentang topik utama percakapan, menggunakan bahasa yang hangat.

      Format output WAJIB: [MOOD_EMOJI] | [RINGKASAN_SINGKAT_TOPIK]
      Contoh: 😔 | Merasa tertekan karena tugas sekolah yang menumpuk.

      Percakapan:
      ---
      ${fullText}
      ---
    `;

    try {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: MODEL,
        contents: MOOD_SUMMARY_PROMPT,
      });

      const rawSummary = response.text!.trim();
      let moodEmoji = '😐';
      let summaryText = 'Sesi curhat yang intens.';

      if (rawSummary.includes('|')) {
        const [moodPart, ...summaryParts] = rawSummary.split('|').map((s) => s.trim());
        const validMoods: HistorySummary['mood'][] = ['😄', '😊', '😐', '😔', '😢'];
        moodEmoji = validMoods.includes(moodPart as HistorySummary['mood']) ? moodPart : '😐';
        summaryText =
          summaryParts.join(' | ').substring(0, 50) + (summaryParts.join(' | ').length > 50 ? '...' : '');
      } else {
        summaryText = rawSummary.substring(0, 50) + (rawSummary.length > 50 ? '...' : '');
      }

      const newSummary: HistorySummary = {
        id,
        date: new Date(),
        mood: (moodEmoji as HistorySummary['mood']) || '😐',
        summary: summaryText,
        fullConversation: convToSummarize,
      };

      setHistorySummaries((prev) => {
        const existingIndex = prev.findIndex((item) => item.id === id);
        if (existingIndex !== -1) {
          const updated = [...prev];
          updated[existingIndex] = newSummary;
          return updated;
        }
        return [newSummary, ...prev];
      });
    } catch (error) {
      console.error('Mood Summary AI Error:', error);
      setHistorySummaries((prev) => [
        {
          id,
          date: new Date(),
          mood: '😐',
          summary: 'Sesi terhenti karena masalah koneksi AI.',
          fullConversation: convToSummarize,
        },
        ...prev,
      ]);
    }
  }, []);

  const generateAIResponse = async (userMessage: string) => {
    setIsLoading(true);
    setMiniInterventionSuggestion(null);

    let aiText = 'Maaf, aku sedang tidak bisa merespon saat ini. Coba lagi sebentar ya. 🙏';

    try {
      const chat = chatRef.current;
      const response = await chat.sendMessage({ message: userMessage });
      aiText = response.text || aiText;

      const aiResponse: Message = { role: 'ai', text: aiText, timestamp: new Date() };
      setConversation((prev) => [...prev, aiResponse]);

      await triggerMiniIntervention(userMessage);
    } catch (error) {
      console.error('Gemini Chat API Error:', error);
      setConversation((prev) => [
        ...prev,
        {
          role: 'ai',
          text: 'Duh, sepertinya koneksi ke AI sedang bermasalah. Maaf ya! (Error: Periksa konsol) 😔',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = (message: string) => {
    if (!message.trim()) return;
    setConversation((prev) => [...prev, { role: 'user', text: message, timestamp: new Date() }]);
    setTimeout(() => generateAIResponse(message), 500);
  };

  const startNewSession = () => {
    if (currentChatId && conversation.length > 1) {
      summarizeMoodAndChat(conversation, currentChatId);
    }

    const globalContext = generateGlobalContext(historySummaries);
    setCurrentChatId(uuidv4());
    setConversation([
      {
        ...INITIAL_AI_MESSAGE,
        text: 'Hai! Ini ruangan curhat baru. Ceritakan apa yang sedang kamu rasakan saat ini. ',
      },
    ]);
    chatRef.current = createNewChatSession([], globalContext);

    if (window.innerWidth < 1024) setIsSidebarOpen(false);
    setIsCrisisPopupVisible(false);
    setMiniInterventionSuggestion(null);
  };

  const handleSelectHistory = async (id: string) => {
    if (id === currentChatId) {
      if (window.innerWidth < 1024) setIsSidebarOpen(false);
      return;
    }

    if (
      currentChatId &&
      !historySummaries.some((h) => h.id === currentChatId) &&
      conversation.length > 1
    ) {
      summarizeMoodAndChat(conversation, currentChatId);
    }

    const selectedHistory = historySummaries.find((h) => h.id === id);
    if (selectedHistory) {
      setConversation(selectedHistory.fullConversation);
      setCurrentChatId(id);
      const globalContext = generateGlobalContext(historySummaries);
      const geminiHistory = convertToGeminiHistory(selectedHistory.fullConversation);
      chatRef.current = createNewChatSession(geminiHistory, globalContext);
    }

    if (window.innerWidth < 1024) setIsSidebarOpen(false);
    setIsCrisisPopupVisible(false);
    setMiniInterventionSuggestion(null);
  };

  const handleDeleteHistory = (id: string | 'all') => {
    const confirmDelete = (text: string) =>
      Swal.fire({
        title: 'Apakah Anda Yakin?',
        text,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, Hapus Saja!',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#C96F4A',
        cancelButtonColor: '#7A6F65',
        buttonsStyling: true,
      });

    if (id === 'all') {
      confirmDelete(
        'Yakin ingin menghapus SEMUA riwayat curhatmu? Tindakan ini tidak bisa dibatalkan!'
      ).then((result) => {
        if (result.isConfirmed) {
          setHistorySummaries([]);
          localStorage.removeItem('chatHistorySummaries');
          localStorage.removeItem('chatConversation');
          startNewSession();
          Swal.fire('Berhasil!', 'Semua riwayat curhat telah dihapus.', 'success');
        }
      });
    } else {
      confirmDelete('Yakin ingin menghapus sesi ini? Riwayat sesi ini akan hilang permanen.').then(
        (result) => {
          if (result.isConfirmed) {
            setHistorySummaries((prev) => prev.filter((h) => h.id !== id));
            if (currentChatId === id) startNewSession();
            Swal.fire('Berhasil!', 'Riwayat sesi curhat telah dihapus.', 'success');
          }
        }
      );
    }
  };

  const typingMessage: Message | null = isLoading
    ? { role: 'ai', text: 'Jiwamu sedang mengetik...', timestamp: new Date() }
    : null;

  const currentConversation = typingMessage ? [...conversation, typingMessage] : conversation;

  const CrisisPopup = () => (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-red-900/90 p-4 backdrop-blur-sm transition-opacity duration-300 ${
        isCrisisPopupVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-8 text-center shadow-2xl dark:bg-gray-800">
        <AlertCircle className="mx-auto mb-4 h-16 w-16 animate-pulse text-red-600" />
        <h2 className="mb-3 text-3xl font-extrabold text-red-700 dark:text-red-500">Ini Mendesak.</h2>
        <p className="mb-6 text-xl text-gray-800 dark:text-gray-200">
          Kami sangat mengkhawatirkan keselamatanmu. Jika kamu merasa ingin menyakiti diri sendiri, segera ambil langkah berikut. Kamu tidak sendirian.
        </p>

        <div className="mb-8 space-y-4 text-left">
          <h3 className="mb-4 flex items-center border-b pb-2 text-2xl font-bold text-gray-900 dark:text-white">
            <Shield className="mr-2 h-6 w-6 text-red-600 dark:text-red-500" /> Kontak Bantuan Darurat
          </h3>

          {INDONESIA_CRISIS_RESOURCES.map((resource, index) => (
            <div
              key={index}
              className={`rounded-xl border-l-4 p-4 ${
                resource.type === 'danger'
                  ? 'border-red-500 bg-red-50 dark:bg-red-950'
                  : resource.type === 'support'
                    ? 'border-[#5B6CFF] bg-[#F4ECFF] dark:bg-[#5B6CFF]/10'
                    : 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                  {resource.title}
                </p>
                <a
                  href={`tel:${resource.number.split('/')[0].trim()}`}
                  className={`text-xl font-bold hover:underline ${
                    resource.type === 'danger'
                      ? 'text-red-700 dark:text-red-400'
                      : resource.type === 'support'
                        ? 'text-[#5B6CFF]'
                        : 'text-yellow-700 dark:text-yellow-400'
                  }`}
                >
                  {resource.number}
                </a>
              </div>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{resource.description}</p>
            </div>
          ))}

          <div className="mt-6 rounded-xl border border-gray-300 bg-gray-100 p-4 dark:border-gray-600 dark:bg-gray-700">
            <p className="text-lg font-medium text-gray-800 dark:text-gray-200">
              Langkah Terpenting: Segera hubungi orang yang kamu percaya (orang tua, teman, guru) dan beritahu apa yang kamu rasakan. Jangan lalui ini sendirian.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsCrisisPopupVisible(false)}
          className="mt-4 w-full rounded-xl bg-red-500 px-6 py-3 font-bold text-white shadow-md transition duration-150 hover:bg-red-600 dark:bg-red-700 dark:hover:bg-red-800"
        >
          Aku Sudah Melihat Ini dan Akan Mencari Bantuan
        </button>
      </div>
    </div>
  );

  const MiniInterventionCard = () => {
    if (!miniInterventionSuggestion) return null;
    return (
      <AnimatePresence>
        <motion.div
          key="mini-cbt"
          initial={{ opacity: 0, y: 100, x: 20 }}
          animate={{ opacity: 1, y: 0, x: 0 }}
          exit={{ opacity: 0, y: 100, x: 20 }}
          transition={{ type: 'spring', stiffness: 150, damping: 20 }}
          className="fixed right-4 bottom-24 z-40 max-w-xs md:right-8"
        >
          <div className="relative rounded-xl border-2 border-[#C96F4A] bg-[#FBF3E8] p-4 shadow-lg dark:border-[#C96F4A]/60 dark:bg-[#C96F4A]/10">
            <button
              onClick={() => setMiniInterventionSuggestion(null)}
              className="absolute top-2 right-2 rounded-full p-1 text-[#C96F4A] hover:text-[#8A4B2E]"
              aria-label="Tutup Saran Latihan"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-start gap-3">
              <MessageCircleHeart className="mt-0.5 h-6 w-6 shrink-0 text-[#C96F4A]" />
              <div>
                <p className="mb-1 text-sm font-semibold text-[#8A4B2E] dark:text-[#E8A87C]">
                  Coba Latihan Singkat Ini! ✨
                </p>
                <p className="text-md font-medium text-[#4A4038] dark:text-gray-100">
                  {miniInterventionSuggestion}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  };

  return (
    <div className="home-aurora relative flex min-h-screen overflow-hidden bg-gradient-to-br from-indigo-50/70 via-white to-teal-50/70 dark:from-gray-900 dark:via-gray-950 dark:to-indigo-950">
      <div className="pointer-events-none absolute -top-24 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#50b7f7]/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/4 -right-32 h-[26rem] w-[26rem] rounded-full bg-[#1ff498]/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[22rem] w-[22rem] rounded-full bg-violet-300/20 blur-3xl" />

      <CrisisPopup />
      <MiniInterventionCard />

      <ChatHistorySidebar
        history={historySummaries}
        onSelectHistory={handleSelectHistory}
        onStartNewSession={startNewSession}
        onDeleteHistory={handleDeleteHistory}
        currentChatId={currentChatId}
        onClose={() => setIsSidebarOpen(false)}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        isOpen={isSidebarOpen}
      />

      {isSidebarOpen && window.innerWidth < 1024 && (
        <div className="fixed inset-0 z-30 bg-black/50" onClick={() => setIsSidebarOpen(false)} />
      )}

      <div className="z-10 flex w-full flex-grow flex-col transition-all duration-300 ease-in-out">
        <header className="sticky top-0 z-20 flex-shrink-0 border-b border-white/60 bg-white/70 px-4 py-3 shadow-sm backdrop-blur-xl sm:px-6 lg:px-8 dark:border-gray-700 dark:bg-gray-900/70">
          <motion.div
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 100, delay: 0.1 }}
            className="flex items-center space-x-3"
          >
            {!isSidebarOpen && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="rounded-lg p-2 text-teal-700 hover:text-teal-900 lg:hidden dark:text-gray-300"
                aria-label="Buka Riwayat"
              >
                <Menu className="h-6 w-6" />
              </button>
            )}
            <div className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-white/70 bg-gradient-to-br from-[#1ff498]/20 to-[#50b7f7]/20 shadow-lg">
              <MessageCircleHeart className="h-7 w-7 text-teal-600 dark:text-teal-400" />
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
              <span className="bg-gradient-to-r from-[#1ff498] via-[#50b7f7] to-[#40ffaa] bg-clip-text text-transparent">
                Talk Room
              </span>
            </h1>
          </motion.div>
        </header>

        <div className="z-10 flex min-h-0 w-full flex-grow flex-col overflow-y-auto px-4 py-6 sm:px-6 md:py-8 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            className="mx-auto mb-6 w-full max-w-5xl flex-shrink-0"
          >
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Ruang Curhat</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Ruang aman untuk berbagi perasaan dengan AI
            </p>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            transition={{ delay: 0.1 }}
            className="mx-auto mb-6 min-h-0 w-full max-w-5xl flex-grow"
          >
            <ChatWindow
              conversation={currentConversation}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
            />
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            transition={{ delay: 0.2 }}
            className="mx-auto mt-0 w-full max-w-5xl flex-shrink-0 pt-4"
          >
            <StyledPathWithLeaves />
            <div className="rounded-2xl border-2 border-white/70 bg-white/70 p-6 shadow-inner backdrop-blur-xl md:p-8 dark:border-gray-700 dark:bg-gray-800/60">
              <h3 className="mb-4 flex items-center text-xl font-bold text-gray-900 dark:text-white">
                <Shield className="mr-3 h-6 w-6 text-teal-600 dark:text-teal-400" />
                Tips Berbicara di Ruang Aman
              </h3>
              <ul className="list-none space-y-3 text-sm text-gray-700 md:text-base dark:text-gray-300">
                <li className="flex items-start">
                  <span className="mr-2 mt-[-1px] text-lg leading-none font-extrabold text-[#1ff498]">•</span>
                  <span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">Jujur dan Terbuka.</span>{' '}
                    Tidak ada yang salah atau benar. Ruang ini adalah milikmu untuk melepaskan beban perasaan.
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2 mt-[-1px] text-lg leading-none font-extrabold text-[#1ff498]">•</span>
                  <span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">Fokus pada Dirimu.</span>{' '}
                    Gunakan "Saya merasa..." atau "Saya berpikir..." untuk mengekspresikan pengalamanmu.
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2 mt-[-1px] text-lg leading-none font-extrabold text-[#1ff498]">•</span>
                  <span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">Privasi Terjamin.</span>{' '}
                    Semua percakapan bersifat privat dan tersimpan secara lokal di perangkatmu.
                  </span>
                </li>
              </ul>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default TalkRoom;