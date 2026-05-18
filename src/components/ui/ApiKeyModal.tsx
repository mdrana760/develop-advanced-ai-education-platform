import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { validateApiKey, quickValidateApiKey } from '@/lib/gemini';
import { motion, AnimatePresence } from 'framer-motion';
import { Key, X, ExternalLink, Loader2, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';

export default function ApiKeyModal() {
  const {
    showApiModal,
    setShowApiModal,
    showGetKeyModal,
    setShowGetKeyModal,
    apiKey,
    setApiKey,
    apiError,
    setApiError,
  } = useAppStore();

  const [keyInput, setKeyInput] = useState(apiKey || '');
  const [validating, setValidating] = useState(false);
  const [validationStatus, setValidationStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [showKey, setShowKey] = useState(false);

  const handleValidateAndSave = async () => {
    const trimmed = keyInput.trim();
    if (!trimmed) {
      setApiError('Please enter your Gemini API key.');
      setValidationStatus('error');
      return;
    }

    // Quick offline format check first
    const quickOk = quickValidateApiKey(trimmed);
    if (!quickOk) {
      if (!trimmed.startsWith('AIza')) {
        setApiError('❌ Invalid format. Gemini API keys always start with "AIza".');
        setValidationStatus('error');
        return;
      }
      if (trimmed.length < 35) {
        setApiError(`❌ Key too short (${trimmed.length} chars). Gemini keys are ~39 characters.`);
        setValidationStatus('error');
        return;
      }
      if (trimmed.includes(' ')) {
        setApiError('❌ Key contains spaces. Remove any extra spaces or line breaks.');
        setValidationStatus('error');
        return;
      }
    }

    setValidating(true);
    setValidationStatus('idle');
    setApiError(null);

    try {
      const result = await validateApiKey(trimmed);
      if (result.valid) {
        setApiKey(trimmed);
        setValidationStatus('success');
        // If there's a warning (e.g., quota exceeded), show it
        if (result.error) {
          setApiError(result.error);
        }
        setTimeout(() => {
          setShowApiModal(false);
          setValidationStatus('idle');
          setApiError(null);
        }, 2500);
      } else {
        setApiError(result.error || 'Could not validate API key.');
        setValidationStatus('error');
      }
    } catch {
      setApiError('Network error. Please check your internet connection and try again.');
      setValidationStatus('error');
    } finally {
      setValidating(false);
    }
  };

  if (!showApiModal && !showGetKeyModal) return null;

  return (
    <AnimatePresence>
      {showApiModal && (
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
            className="glass-strong rounded-3xl w-full max-w-md p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-edu-500 to-purple-600 flex items-center justify-center shadow-lg shadow-edu-500/30">
                  <Key className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-lg text-white">Connect Your API</h2>
                  <p className="text-xs text-white/40">Google Gemini API Key</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowApiModal(false);
                  setValidationStatus('idle');
                  setApiError(null);
                }}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors text-white/40 hover:text-white/70"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Description */}
            <p className="text-sm text-white/60">
              Connect your Google Gemini API key to unlock all AI features. 
              Your key is stored locally and never sent to any server.
            </p>

            {/* API Key Format Info */}
            <div className="glass-card rounded-xl p-3 text-xs text-white/40 space-y-1">
              <p className="text-white/50 font-medium mb-1">🔑 Key format:</p>
              <p>• Starts with: <code className="text-edu-400">AIzaSy</code></p>
              <p>• Length: ~39 characters</p>
              <p>• Get it from: Google AI Studio</p>
            </div>

            {/* Input */}
            <div className="space-y-2">
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    setApiError(null);
                    setValidationStatus('idle');
                  }}
                  placeholder="Paste your Gemini API Key (starts with AIza...)..."
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-4 pr-12 py-3 text-sm text-white placeholder-white/25 outline-none focus:border-edu-500/50 focus:bg-white/[0.05] transition-all font-mono"
                  onKeyDown={(e) => e.key === 'Enter' && handleValidateAndSave()}
                  autoFocus
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-white/10 transition-colors text-white/30 hover:text-white/60"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Validation Status */}
              <AnimatePresence>
                {validationStatus === 'success' && !apiError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 text-green-400 text-sm px-1"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    ✅ API key validated successfully! You're ready to go.
                  </motion.div>
                )}
                {validationStatus === 'success' && apiError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-start gap-2 text-amber-400 text-sm px-1 bg-amber-500/5 rounded-lg p-3 border border-amber-500/10"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="whitespace-pre-wrap">{apiError}</span>
                  </motion.div>
                )}
                {validationStatus === 'error' && apiError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-start gap-2 text-red-400 text-sm px-1 bg-red-500/5 rounded-lg p-3 border border-red-500/10"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="whitespace-pre-wrap">{apiError}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Buttons */}
            <div className="space-y-2">
              <button
                onClick={handleValidateAndSave}
                disabled={!keyInput.trim() || validating}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-edu-500 to-purple-600 text-white font-semibold text-sm hover:from-edu-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-edu-500/20"
              >
                {validating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Testing API Key...
                  </>
                ) : (
                  'Connect API'
                )}
              </button>

              <button
                onClick={() => {
                  setShowApiModal(false);
                  setShowGetKeyModal(true);
                }}
                className="w-full py-2.5 rounded-xl glass glass-hover text-sm text-white/50 hover:text-white/80 transition-all"
              >
                Need an API Key? <span className="text-edu-400">Get API Key →</span>
              </button>

              <button
                onClick={() => {
                  setShowApiModal(false);
                  setValidationStatus('idle');
                  setApiError(null);
                }}
                className="w-full py-2 text-sm text-white/20 hover:text-white/40 transition-colors"
              >
                Skip for now
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Get Key Modal */}
      {showGetKeyModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="glass-strong rounded-3xl w-full max-w-md p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-white">How to Get a Gemini API Key</h2>
              <button
                onClick={() => setShowGetKeyModal(false)}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors text-white/40 hover:text-white/70"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {[
                'Go to Google AI Studio',
                'Sign in with your Google account',
                'Click "Get API Key" in the left menu',
                'Click "Create API Key"',
                'Choose a Google Cloud project (or create new)',
                'Copy the API key (starts with AIzaSy)',
                'Paste it inside EduMind AI',
              ].map((step, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <div className="w-7 h-7 rounded-lg bg-edu-500/20 border border-edu-500/30 flex items-center justify-center text-edu-400 font-semibold text-xs shrink-0">
                    {i + 1}
                  </div>
                  <span className="text-white/70">{step}</span>
                </div>
              ))}
            </div>

            <div className="glass-card rounded-xl p-3 text-xs text-white/40">
              <p className="text-white/50 mb-1">💡 <strong>Note:</strong> Gemini API is free with generous quotas:</p>
              <p>• Gemini 2.0 Flash: 1,500 requests/day (free)</p>
              <p>• Gemini 2.5 Flash: 100 requests/day (free)</p>
            </div>

            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-edu-500/20 border border-edu-500/30 text-edu-400 hover:bg-edu-500/30 transition-all font-medium text-sm"
            >
              <ExternalLink className="w-4 h-4" />
              Open Google AI Studio → Get API Key
            </a>

            <button
              onClick={() => {
                setShowGetKeyModal(false);
                setShowApiModal(true);
              }}
              className="w-full py-2.5 rounded-xl glass glass-hover text-sm text-white/50 hover:text-white/80 transition-all"
            >
              ← Back to API Setup
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
