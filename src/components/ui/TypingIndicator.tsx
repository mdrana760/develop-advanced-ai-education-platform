import { motion } from 'framer-motion';

export default function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-3 px-4 py-3"
    >
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-edu-500 to-purple-600 flex items-center justify-center shadow-lg shadow-edu-500/30">
        <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
        </svg>
      </div>
      <div className="glass-card rounded-2xl px-5 py-3 flex items-center gap-1.5">
        <span className="typing-dot w-2 h-2 rounded-full bg-edu-400 inline-block" />
        <span className="typing-dot w-2 h-2 rounded-full bg-edu-400 inline-block" />
        <span className="typing-dot w-2 h-2 rounded-full bg-edu-400 inline-block" />
      </div>
    </motion.div>
  );
}
