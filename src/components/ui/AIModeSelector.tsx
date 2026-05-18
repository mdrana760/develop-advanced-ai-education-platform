import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';
import { motion } from 'framer-motion';
import {
  Brain,
  BookOpen,
  GraduationCap,
  Code2,
  Eye,
  FileText,
  StickyNote,
  HelpCircle,
  Layers,
  Search,
} from 'lucide-react';

const modes = [
  { id: 'Tutor', label: 'Tutor', icon: Brain, desc: 'Expert teaching', color: 'from-edu-400 to-purple-400' },
  { id: 'Deep', label: 'Deep Analysis', icon: Search, desc: 'Comprehensive breakdown', color: 'from-blue-400 to-cyan-400' },
  { id: 'Research', label: 'Research', icon: BookOpen, desc: 'Academic research', color: 'from-emerald-400 to-teal-400' },
  { id: 'Homework', label: 'Homework', icon: GraduationCap, desc: 'Step-by-step solve', color: 'from-orange-400 to-amber-400' },
  { id: 'Coding', label: 'Coding', icon: Code2, desc: 'Code & algorithms', color: 'from-rose-400 to-pink-400' },
  { id: 'Vision', label: 'Vision', icon: Eye, desc: 'Image analysis', color: 'from-cyan-400 to-blue-400' },
  { id: 'PDF', label: 'PDF Analysis', icon: FileText, desc: 'Document insights', color: 'from-yellow-400 to-orange-400' },
  { id: 'Notes', label: 'Smart Notes', icon: StickyNote, desc: 'Auto-generated notes', color: 'from-green-400 to-emerald-400' },
  { id: 'Quiz', label: 'Quiz', icon: HelpCircle, desc: 'Test yourself', color: 'from-pink-400 to-rose-400' },
  { id: 'Flashcards', label: 'Flashcards', icon: Layers, desc: 'Study cards', color: 'from-violet-400 to-purple-400' },
];

export default function AIModeSelector() {
  const { aiMode, setAiMode } = useAppStore();

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none mask-gradient-right">
      {modes.map((mode) => {
        const Icon = mode.icon;
        const isActive = aiMode === mode.id;
        return (
          <motion.button
            key={mode.id}
            onClick={() => setAiMode(mode.id)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={cn(
              'flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 shrink-0',
              isActive
                ? `bg-gradient-to-r ${mode.color} text-white shadow-lg`
                : 'glass text-white/60 hover:text-white hover:bg-white/[0.06]'
            )}
          >
            <Icon className="w-4 h-4" />
            <span>{mode.label}</span>
            {isActive && (
              <motion.div
                layoutId="activeMode"
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-white/10 to-transparent"
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
