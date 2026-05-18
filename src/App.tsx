import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import Sidebar from '@/components/sidebar/Sidebar';
import ChatArea from '@/components/chat/ChatArea';
import ApiKeyModal from '@/components/ui/ApiKeyModal';
import SettingsPanel from '@/components/ui/SettingsPanel';
import Particles from '@/components/ui/Particles';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export default function App() {
  const {
    sidebarOpen,
    setSidebarOpen,
    currentConversationId,
    createConversation,
    apiKey,
    setShowApiModal,
    conversations,
  } = useAppStore();

  const [settingsOpen, setSettingsOpen] = useState(false);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault();
        createConversation();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        setSidebarOpen(!sidebarOpen);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setSettingsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen, createConversation, setSidebarOpen]);

  // Auto-open API modal if no key (only once per session)
  useEffect(() => {
    const hasSeenModal = sessionStorage.getItem('edumind-api-modal-shown');
    const timer = setTimeout(() => {
      if (!apiKey && !hasSeenModal) {
        setShowApiModal(true);
        sessionStorage.setItem('edumind-api-modal-shown', '1');
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, []); // Only runs once on mount

  const hasNoConversations = conversations.length === 0;

  return (
    <div className="h-full flex bg-surface-950 relative overflow-hidden">
      <div className="gradient-line absolute top-0 left-0 right-0 z-20" />
      <Particles />

      <Sidebar onSettingsClick={() => setSettingsOpen(true)} />

      <main className="flex-1 flex flex-col h-full relative z-10 min-w-0">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <svg className="w-5 h-5 text-white/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M3 12h18M3 6h18M3 18h18" />
              </svg>
            </button>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-edu-400" />
              <span className="font-bold text-sm gradient-text">EduMind AI</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!apiKey && (
              <button
                onClick={() => setShowApiModal(true)}
                className="text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300"
              >
                Connect API
              </button>
            )}
            <button
              onClick={() => setSettingsOpen(true)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-white/40"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {hasNoConversations && !currentConversationId ? (
            <motion.div
              key="welcome"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex items-center justify-center p-8"
            >
              <div className="text-center space-y-8 max-w-xl">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.6, type: 'spring' }}
                  className="w-28 h-28 mx-auto rounded-3xl bg-gradient-to-br from-edu-500 via-purple-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-edu-500/30 animate-pulse-glow"
                >
                  <svg className="w-14 h-14 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <path d="M12 2L2 7l10 5 10-5-10-5z" />
                    <path d="M2 17l10 5 10-5" />
                    <path d="M2 12l10 5 10-5" />
                  </svg>
                </motion.div>

                <div className="space-y-3">
                  <h1 className="text-4xl font-bold gradient-text tracking-tight">
                    Welcome to EduMind AI
                  </h1>
                  <p className="text-white/40 text-lg">
                    The most advanced AI learning platform. Upload files, ask questions,
                    and learn with the power of Gemini.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={createConversation}
                    className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-edu-500 to-purple-600 text-white font-semibold text-sm hover:from-edu-600 hover:to-purple-700 transition-all shadow-lg shadow-edu-500/30"
                  >
                    Start Learning
                  </button>
                  {!apiKey && (
                    <button
                      onClick={() => setShowApiModal(true)}
                      className="px-8 py-3.5 rounded-2xl glass glass-hover text-white/70 hover:text-white font-semibold text-sm transition-all"
                    >
                      Connect API Key
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { icon: '🧠', label: 'AI Tutor' },
                    { icon: '📄', label: 'PDF Analysis' },
                    { icon: '👁️', label: 'Vision AI' },
                    { icon: '💻', label: 'Coding Help' },
                    { icon: '📝', label: 'Smart Notes' },
                    { icon: '🔬', label: 'Research' },
                  ].map((f) => (
                    <div key={f.label} className="glass-card p-3 text-center hover:bg-white/[0.06] transition-colors cursor-default">
                      <span className="text-xl">{f.icon}</span>
                      <p className="text-xs text-white/50 mt-1">{f.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <ChatArea />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <ApiKeyModal />
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
