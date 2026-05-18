import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  X,
  Key,
  Cpu,
  Zap,
  User,
  Trash2,
} from 'lucide-react';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const {
    apiKey,
    clearApiKey,
    selectedModel,
    setSelectedModel,
    conversations,
    deleteConversation,
    setShowApiModal,
  } = useAppStore();

  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const handleClearAll = () => {
    if (confirmClearAll) {
      conversations.forEach((c) => deleteConversation(c.id));
      setConfirmClearAll(false);
    } else {
      setConfirmClearAll(true);
      setTimeout(() => setConfirmClearAll(false), 3000);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="glass-strong rounded-3xl w-full max-w-lg p-6 space-y-6 max-h-[80vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-edu-500 to-purple-600 flex items-center justify-center">
                  <Settings className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-lg text-white">Settings</h2>
                  <p className="text-xs text-white/40">Manage your preferences</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors text-white/40 hover:text-white/70"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* API Key */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white/80 flex items-center gap-2">
                <Key className="w-4 h-4 text-edu-400" />
                API Key
              </h3>
              <div className="glass-card rounded-xl p-4 space-y-3">
                {apiKey ? (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-400" />
                      <span className="text-sm text-green-400">Connected</span>
                    </div>
                    <p className="text-xs text-white/40 font-mono truncate">
                      {apiKey.slice(0, 12)}...{apiKey.slice(-8)}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowApiModal(true)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-edu-500/20 border border-edu-500/30 text-edu-400 hover:bg-edu-500/30 transition-all"
                      >
                        Change Key
                      </button>
                      <button
                        onClick={clearApiKey}
                        className="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all"
                      >
                        Disconnect
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-3">
                    <p className="text-sm text-white/40 mb-3">No API key connected</p>
                    <button
                      onClick={() => setShowApiModal(true)}
                      className="text-sm px-4 py-2 rounded-xl bg-edu-500/20 border border-edu-500/30 text-edu-400 hover:bg-edu-500/30 transition-all"
                    >
                      Connect API Key
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Model Selection */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white/80 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-edu-400" />
                AI Model
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setSelectedModel('gemini-2.5-pro')}
                  className={`p-3 rounded-xl text-left transition-all ${
                    selectedModel === 'gemini-2.5-pro'
                      ? 'bg-edu-500/20 border border-edu-500/50'
                      : 'glass-card hover:bg-white/[0.06]'
                  }`}
                >
                  <Zap className="w-4 h-4 text-edu-400 mb-1.5" />
                  <p className="text-xs font-semibold text-white">2.5 Pro</p>
                  <p className="text-[10px] text-white/40 mt-0.5">Most capable</p>
                </button>
                <button
                  onClick={() => setSelectedModel('gemini-2.5-flash')}
                  className={`p-3 rounded-xl text-left transition-all ${
                    selectedModel === 'gemini-2.5-flash'
                      ? 'bg-edu-500/20 border border-edu-500/50'
                      : 'glass-card hover:bg-white/[0.06]'
                  }`}
                >
                  <Zap className="w-4 h-4 text-amber-400 mb-1.5" />
                  <p className="text-xs font-semibold text-white">2.5 Flash</p>
                  <p className="text-[10px] text-white/40 mt-0.5">Best balance</p>
                </button>
                <button
                  onClick={() => setSelectedModel('gemini-2.5-flash-lite')}
                  className={`p-3 rounded-xl text-left transition-all ${
                    selectedModel === 'gemini-2.5-flash-lite'
                      ? 'bg-edu-500/20 border border-edu-500/50'
                      : 'glass-card hover:bg-white/[0.06]'
                  }`}
                >
                  <Zap className="w-4 h-4 text-green-400 mb-1.5" />
                  <p className="text-xs font-semibold text-white">Flash-Lite</p>
                  <p className="text-[10px] text-white/40 mt-0.5">Highest quota</p>
                </button>
              </div>
            </div>

            {/* Profile */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white/80 flex items-center gap-2">
                <User className="w-4 h-4 text-edu-400" />
                Profile
              </h3>
              <div className="glass-card rounded-xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  <User className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">EduMind User</p>
                  <p className="text-xs text-white/40">Local storage mode</p>
                </div>
              </div>
            </div>

            {/* Clear Data */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white/80 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-400" />
                Data Management
              </h3>
              <button
                onClick={handleClearAll}
                className={`w-full py-3 rounded-xl text-sm font-medium transition-all ${
                  confirmClearAll
                    ? 'bg-red-500/20 border border-red-500/50 text-red-400'
                    : 'glass-card hover:bg-red-500/5 text-white/50 hover:text-red-400'
                }`}
              >
                {confirmClearAll ? 'Click again to confirm — Delete ALL conversations' : 'Clear All Conversations'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
