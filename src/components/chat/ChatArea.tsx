import { useEffect, useRef, useCallback } from 'react';
import { useAppStore, UploadedFile, Message } from '@/store/useAppStore';
import { getGeminiModel, getVisionModel, fileToGenerativePart, buildPrompt, getFallbackModels } from '@/lib/gemini';
import MessageBubble from './MessageBubble';
import TypingIndicator from '@/components/ui/TypingIndicator';
import AIModeSelector from '@/components/ui/AIModeSelector';
import ChatInput from './ChatInput';
import { Sparkles, BookOpen, Zap, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const suggestions = [
  { icon: Sparkles, text: 'Explain quantum computing in simple terms', mode: 'Tutor' },
  { icon: BookOpen, text: 'Help me understand calculus derivatives', mode: 'Tutor' },
  { icon: Zap, text: 'Write a Python script to analyze CSV data', mode: 'Coding' },
  { icon: Sparkles, text: 'Analyze this research paper for me', mode: 'Research' },
];

export default function ChatArea() {
  const {
    conversations,
    currentConversationId,
    apiKey,
    isLoading,
    setIsLoading,
    streamingContent,
    setStreamingContent,
    addMessage,
    updateLastAssistantMessage,
    selectedModel,
    aiMode,
    setAiMode,
    clearCurrentMessages,
    setShowApiModal,
    apiError,
    setApiError,
  } = useAppStore();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const currentConversation = conversations.find((c) => c.id === currentConversationId);
  const messages = currentConversation?.messages || [];

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const handleRegenerate = useCallback(async () => {
    if (!apiKey || !currentConversationId || messages.length < 2) return;

    // Remove last assistant message and last user message, then resend
    const conv = conversations.find((c) => c.id === currentConversationId);
    if (!conv) return;

    const userMsgs = conv.messages.filter((m) => m.role === 'user');
    const lastUserMsg = userMsgs[userMsgs.length - 1];
    if (!lastUserMsg) return;

    // Remove last AI response
    setStreamingContent('');
    setIsLoading(true);
    setApiError(null);

    abortControllerRef.current = new AbortController();

    try {
      const hasFiles = !!(lastUserMsg.files && lastUserMsg.files.length > 0);
      const prompt = buildPrompt(aiMode, lastUserMsg.content, hasFiles);

      if (hasFiles && lastUserMsg.files) {
        const model = getVisionModel(apiKey);
        const parts = [
          { text: prompt },
          ...lastUserMsg.files.map((f) => fileToGenerativePart({ data: f.data, mimeType: f.mimeType })),
        ];

        const result = await model.generateContentStream(parts);
        let fullText = '';

        // Create a placeholder assistant message
        const assistantMsg: Message = {
          id: Math.random().toString(36).substring(2, 15),
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
        };
        addMessage(assistantMsg);

        for await (const chunk of result.stream) {
          const text = chunk.text();
          fullText += text;
          setStreamingContent(fullText);
          updateLastAssistantMessage(fullText);
        }
      } else {
        // Fallback: try models in order
        const modelsToTry = [selectedModel, ...getFallbackModels().filter(m => m !== selectedModel)];
        let streamResult: unknown = null;
        let lastError = '';

        for (const modelId of modelsToTry) {
          try {
            const model = getGeminiModel(apiKey, modelId);
            const chat = model.startChat({
              history: messages.slice(0, -1).map((m) => ({
                role: m.role === 'user' ? 'user' : 'model',
                parts: [{ text: m.content }],
              })),
            });
            streamResult = await chat.sendMessageStream(prompt);
            lastError = '';
            break;
          } catch (err: unknown) {
            const error = err as Error;
            const msg = error.message || '';
            lastError = msg;
            if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota') || msg.includes('rate')) {
              continue;
            }
            if (msg.includes('API_KEY_INVALID') || msg.includes('403') || msg.includes('PERMISSION_DENIED')) {
              throw error;
            }
            continue;
          }
        }

        if (!streamResult) throw new Error(lastError || 'All models failed');

        let fullText = '';
        const assistantMsg: Message = {
          id: Math.random().toString(36).substring(2, 15),
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
        };
        addMessage(assistantMsg);

        const response = streamResult as { stream: AsyncIterable<{ text: () => string }> };
        for await (const chunk of response.stream) {
          const text = chunk.text();
          fullText += text;
          setStreamingContent(fullText);
          updateLastAssistantMessage(fullText);
        }
      }
    } catch (error: unknown) {
      const err = error as Error;
      console.error('Gemini error:', err);
      const errMsg = err.message || '';

      let errorMsg: string;
      if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('API key not valid')) {
        errorMsg = '❌ **Invalid API Key** — Please update your key in Settings.';
      } else if (errMsg.includes('SAFETY')) {
        errorMsg = '⚠️ Response blocked by safety filters. Please rephrase.';
      } else if (errMsg.includes('quota') || errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')) {
        errorMsg = '⚠️ **Quota Exceeded** — Free tier resets daily. Try again tomorrow or use a different key.';
      } else {
        errorMsg = `⚠️ AI Error: ${errMsg.slice(0, 150)}. Please try again.`;
      }

      setApiError(errorMsg);
      const errorAssistantMsg: Message = {
        id: Math.random().toString(36).substring(2, 15),
        role: 'assistant',
        content: errorMsg,
        timestamp: Date.now(),
      };
      addMessage(errorAssistantMsg);
    } finally {
      setIsLoading(false);
      setStreamingContent('');
      abortControllerRef.current = null;
    }
  }, [apiKey, currentConversationId, messages, aiMode, selectedModel, addMessage, updateLastAssistantMessage, setIsLoading, setStreamingContent, setApiError, conversations]);

  const handleSubmit = useCallback(
    async (content: string, files: UploadedFile[]) => {
      if (!apiKey) {
        setShowApiModal(true);
        return;
      }

      setApiError(null);
      setStreamingContent('');

      const userMessage: Message = {
        id: Math.random().toString(36).substring(2, 15),
        role: 'user',
        content,
        files: files.length > 0 ? files : undefined,
        timestamp: Date.now(),
      };

      addMessage(userMessage);
      setIsLoading(true);
      setStreamingContent('');

      try {
        const hasFiles = files.length > 0;
        const prompt = buildPrompt(aiMode, content, hasFiles);

        if (hasFiles) {
          const model = getVisionModel(apiKey);
          const parts = [
            { text: prompt },
            ...files.map((f) => fileToGenerativePart({ data: f.data, mimeType: f.mimeType })),
          ];

          const result = await model.generateContentStream(parts);
          let fullText = '';

          const assistantMsg: Message = {
            id: Math.random().toString(36).substring(2, 15),
            role: 'assistant',
            content: '',
            timestamp: Date.now(),
          };
          addMessage(assistantMsg);

          for await (const chunk of result.stream) {
            const text = chunk.text();
            fullText += text;
            setStreamingContent(fullText);
            updateLastAssistantMessage(fullText);
          }
        } else {
          // Try preferred model, fall back to others on quota error
          const modelsToTry = [selectedModel, ...getFallbackModels().filter(m => m !== selectedModel)];
          let streamResult: unknown = null;
          let modelUsed = selectedModel;
          let lastError = '';

          for (const modelId of modelsToTry) {
            try {
              const model = getGeminiModel(apiKey, modelId);
              const chatHistory = messages.map((m) => ({
                role: m.role === 'user' ? 'user' : 'model',
                parts: [{ text: m.content }],
              }));
              const chat = model.startChat({ history: chatHistory });
              streamResult = await chat.sendMessageStream(prompt);
              modelUsed = modelId;
              lastError = '';
              break;
            } catch (err: unknown) {
              const error = err as Error;
              const msg = error.message || '';
              lastError = msg;

              // If quota/rate, try next model
              if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota') || msg.includes('rate')) {
                continue;
              }
              // If auth error, stop trying
              if (msg.includes('API_KEY_INVALID') || msg.includes('403') || msg.includes('PERMISSION_DENIED')) {
                throw error;
              }
              continue;
            }
          }

          if (!streamResult) {
            throw new Error(lastError || 'All models failed');
          }

          // If we fell back to a different model, notify user subtly
          let fullText = modelUsed !== selectedModel
            ? `*(Switched to **${modelUsed.replace('gemini-', '')}** — preferred model quota reached)*\n\n`
            : '';

          const assistantMsg: Message = {
            id: Math.random().toString(36).substring(2, 15),
            role: 'assistant',
            content: '',
            timestamp: Date.now(),
          };
          addMessage(assistantMsg);

          const response = streamResult as { stream: AsyncIterable<{ text: () => string }> };
          for await (const chunk of response.stream) {
            const text = chunk.text();
            fullText += text;
            setStreamingContent(fullText);
            updateLastAssistantMessage(fullText);
          }
        }
      } catch (error: unknown) {
        const err = error as Error;
        console.error('Gemini error:', err);

        let errorMsg: string;
        const errMsg = err.message || '';

        if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('API key not valid') || errMsg.includes('key is not valid')) {
          errorMsg = '❌ **Invalid API Key** — Your Gemini API key is not valid. It may have been revoked or deleted.\n\n👉 Go to [Google AI Studio](https://aistudio.google.com/apikey) to create a new key, then update it in Settings.';
        } else if (errMsg.includes('SAFETY')) {
          errorMsg = '⚠️ Response blocked by safety filters. Please rephrase your question.';
        } else if (errMsg.includes('quota') || errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('rate')) {
          errorMsg = '⚠️ **API Quota Exceeded** — You\'ve hit the free tier limit for today. Don\'t worry!\n\n• Free tier resets **daily**\n• You can use a different Google account for a new key\n• Or wait until tomorrow when quota resets\n\n👉 Get a new key: [Google AI Studio](https://aistudio.google.com/apikey)';
        } else if (errMsg.includes('PERMISSION_DENIED') || errMsg.includes('403')) {
          errorMsg = '🔒 **Permission Denied** — Your API key doesn\'t have access to this model. Check your key restrictions at [Google AI Studio](https://aistudio.google.com/api-keys).';
        } else {
          errorMsg = `⚠️ **AI Error**: ${errMsg.slice(0, 200)}. Please try again or check your API key.`;
        }

        setApiError(errorMsg);
        const errorAssistantMsg: Message = {
          id: Math.random().toString(36).substring(2, 15),
          role: 'assistant',
          content: errorMsg,
          timestamp: Date.now(),
        };
        addMessage(errorAssistantMsg);
      } finally {
        setIsLoading(false);
        setStreamingContent('');
      }
    },
    [apiKey, messages, aiMode, selectedModel, addMessage, updateLastAssistantMessage, setIsLoading, setStreamingContent, setApiError, setShowApiModal]
  );

  const handleSuggestion = (text: string, mode: string) => {
    setAiMode(mode);
    handleSubmit(text, []);
  };

  const handleClearChat = () => {
    clearCurrentMessages();
  };

  if (!currentConversationId) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center space-y-6 max-w-lg">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-edu-500 via-purple-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-edu-500/30 animate-pulse-glow"
          >
            <svg className="w-12 h-12 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </motion.div>
          <h2 className="text-2xl font-bold gradient-text">Welcome to EduMind AI</h2>
          <p className="text-white/50">
            Start a new conversation or select one from the sidebar to begin your learning journey.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full relative">
      {/* API Key Warning */}
      {!apiKey && (
        <div className="mx-4 mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
          <p className="text-xs text-amber-300">
            ⚠️ No API key connected. Chat features are disabled.
          </p>
          <button
            onClick={() => setShowApiModal(true)}
            className="text-xs px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 transition-all shrink-0 ml-3"
          >
            Connect Key
          </button>
        </div>
      )}

      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <AIModeSelector />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-4">
        <AnimatePresence mode="popLayout">
          {messages.length === 0 && !isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4 py-6"
            >
              <p className="text-center text-white/40 text-sm mb-6">
                Try these suggestions to get started:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
                {suggestions.map((s, i) => {
                  const Icon = s.icon;
                  return (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={() => handleSuggestion(s.text, s.mode)}
                      className="glass glass-hover rounded-xl p-4 text-left group"
                    >
                      <Icon className="w-5 h-5 text-edu-400 mb-2" />
                      <p className="text-sm text-white/70 group-hover:text-white/90 transition-colors line-clamp-2">
                        {s.text}
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {messages.map((msg, idx) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              onRegenerate={
                idx === messages.length - 1 && msg.role === 'assistant' && !isLoading
                  ? handleRegenerate
                  : undefined
              }
            />
          ))}

          {isLoading && !streamingContent && <TypingIndicator />}
        </AnimatePresence>

        {/* API Error Banner */}
        <AnimatePresence>
          {apiError && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mx-4 rounded-xl overflow-hidden border border-amber-500/30"
            >
              <div className="bg-amber-500/10 p-4">
                <div className="flex items-start gap-3">
                  <span className="text-xl shrink-0">⚠️</span>
                  <div className="space-y-2 min-w-0">
                    <p className="text-sm text-amber-200 leading-relaxed whitespace-pre-wrap">
                      {apiError.includes('Quota') || apiError.includes('quota')
                        ? "You've reached the free API quota for today. Your key still works — it just needs to reset!"
                        : apiError.includes('Invalid') || apiError.includes('invalid') || apiError.includes('revoked')
                          ? "Your API key is no longer valid. Let's fix that!"
                          : apiError}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setShowApiModal(true)}
                        className="text-xs px-4 py-2 rounded-lg bg-amber-500/20 border border-amber-500/30 text-amber-300 hover:bg-amber-500/30 transition-all font-medium"
                      >
                        🔑 Update API Key
                      </button>
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white/50 hover:bg-white/10 hover:text-white/70 transition-all font-medium"
                      >
                        ↗ Get New Key
                      </a>
                      <button
                        onClick={() => setApiError(null)}
                        className="text-xs px-4 py-2 rounded-lg text-white/30 hover:text-white/50 transition-all"
                      >
                        ✕ Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Clear chat button */}
      {messages.length > 0 && (
        <div className="px-4 flex justify-center">
          <button
            onClick={handleClearChat}
            className="flex items-center gap-2 text-xs text-white/30 hover:text-white/60 transition-colors py-1 px-3 rounded-lg hover:bg-white/5"
          >
            <Trash2 className="w-3 h-3" />
            Clear chat
          </button>
        </div>
      )}

      {/* Input */}
      <ChatInput onSubmit={handleSubmit} />
    </div>
  );
}
