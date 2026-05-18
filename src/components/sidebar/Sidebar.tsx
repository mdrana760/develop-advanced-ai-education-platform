import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquarePlus,
  Search,
  Trash2,
  Settings,
  ChevronLeft,
  PanelLeftOpen,
  Sparkles,
  MessageSquare,
  LogOut,
} from 'lucide-react';
import { useState } from 'react';

interface SidebarProps {
  onSettingsClick: () => void;
}

export default function Sidebar({ onSettingsClick }: SidebarProps) {
  const {
    sidebarOpen,
    setSidebarOpen,
    conversations,
    currentConversationId,
    createConversation,
    setCurrentConversation,
    deleteConversation,
    searchQuery,
    setSearchQuery,
    setShowApiModal,
    apiKey,
    clearApiKey,
  } = useAppStore();

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirmDelete === id) {
      deleteConversation(id);
      setConfirmDelete(null);
    } else {
      setConfirmDelete(id);
      setTimeout(() => setConfirmDelete(null), 3000);
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={{ width: 320 }}
        animate={{ width: sidebarOpen ? 320 : 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={cn(
          'h-full flex-shrink-0 overflow-hidden border-r border-white/10 bg-surface-950/80 backdrop-blur-xl z-40',
          sidebarOpen ? 'block' : 'hidden lg:block'
        )}
      >
        <div className="w-[320px] h-full flex flex-col">
          {/* Header */}
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-edu-500 to-purple-600 flex items-center justify-center shadow-lg shadow-edu-500/30">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-lg gradient-text leading-tight">EduMind</h1>
                <p className="text-[10px] text-white/30 -mt-0.5">AI Learning Platform</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-white/40 hover:text-white/70 lg:hidden"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* New Chat Button */}
          <div className="px-3 mb-3">
            <button
              onClick={createConversation}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-edu-500/20 to-purple-500/20 border border-edu-500/30 hover:border-edu-500/50 transition-all duration-300 text-white/80 hover:text-white group"
            >
              <MessageSquarePlus className="w-5 h-5 text-edu-400 group-hover:text-edu-300 transition-colors" />
              <span className="font-medium text-sm">New Conversation</span>
              <kbd className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/30 font-mono">
                ⌘N
              </kbd>
            </button>
          </div>

          {/* Search */}
          <div className="px-3 mb-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-edu-500/50 focus:bg-white/[0.05] transition-all"
              />
            </div>
          </div>

          {/* Conversations */}
          <div className="flex-1 overflow-y-auto px-3 space-y-0.5">
            {filteredConversations.length === 0 && (
              <p className="text-center text-white/20 text-sm py-8">
                {searchQuery ? 'No conversations found' : 'No conversations yet'}
              </p>
            )}
            <AnimatePresence>
              {filteredConversations.map((conv) => (
                <motion.div
                  key={conv.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    'group flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200',
                    currentConversationId === conv.id
                      ? 'bg-edu-500/15 border border-edu-500/30'
                      : 'hover:bg-white/[0.04] border border-transparent'
                  )}
                  onClick={() => setCurrentConversation(conv.id)}
                >
                  <MessageSquare className="w-4 h-4 text-white/30 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white/70 truncate">{conv.title}</p>
                    <p className="text-[10px] text-white/25">
                      {new Date(conv.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={(e) => handleDelete(e, conv.id)}
                    className={cn(
                      'p-1 rounded-lg transition-all shrink-0',
                      confirmDelete === conv.id
                        ? 'bg-red-500/20 text-red-400'
                        : 'opacity-0 group-hover:opacity-100 hover:bg-red-500/10 text-white/30 hover:text-red-400'
                    )}
                    title={confirmDelete === conv.id ? 'Click again to confirm' : 'Delete'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-white/10 space-y-1">
            {/* API Key Status */}
            <button
              onClick={() => setShowApiModal(true)}
              className={cn(
                'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all',
                apiKey
                  ? 'bg-green-500/10 border border-green-500/20 text-green-300 hover:bg-green-500/15'
                  : 'bg-amber-500/10 border border-amber-500/20 text-amber-300 hover:bg-amber-500/15'
              )}
            >
              <div className={cn('w-2 h-2 rounded-full', apiKey ? 'bg-green-400' : 'bg-amber-400')} />
              {apiKey ? 'API Connected' : 'API Key Required'}
            </button>

            <button onClick={onSettingsClick} className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/[0.04] text-sm text-white/40 hover:text-white/70 transition-all">
              <Settings className="w-4 h-4" />
              Settings
            </button>

            {apiKey && (
              <button
                onClick={clearApiKey}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-red-500/5 text-sm text-white/30 hover:text-red-400 transition-all"
              >
                <LogOut className="w-4 h-4" />
                Disconnect API
              </button>
            )}
          </div>
        </div>
      </motion.aside>

      {/* Toggle button (when sidebar is closed on desktop) */}
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="hidden lg:flex fixed top-4 left-4 z-50 p-2.5 rounded-xl glass hover:bg-white/[0.08] transition-colors text-white/40 hover:text-white/70"
        >
          <PanelLeftOpen className="w-5 h-5" />
        </button>
      )}
    </>
  );
}
