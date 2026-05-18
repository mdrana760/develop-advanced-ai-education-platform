import { useState, useRef, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useAppStore, UploadedFile } from '@/store/useAppStore';
import { processFile, MAX_FILE_SIZE } from '@/lib/fileHandler';
import FilePreview from '@/components/ui/FilePreview';
import { Send, Paperclip, Image, Mic, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ChatInputProps {
  onSubmit: (message: string, files: UploadedFile[]) => void;
}

export default function ChatInput({ onSubmit }: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { isLoading } = useAppStore();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
      const processed = await Promise.all(
      acceptedFiles.map((file) => processFile(file))
    );
    setFiles((prev) => [...prev, ...processed]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/webp': ['.webp'],
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxSize: MAX_FILE_SIZE,
    multiple: true,
    noClick: true,
  });

  const handleSubmit = () => {
    if ((!message.trim() && files.length === 0) || isLoading) return;
    onSubmit(message.trim(), files);
    setMessage('');
    setFiles([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <div {...getRootProps()} className="relative">
      <input {...getInputProps()} />

      {/* Drag overlay */}
      <AnimatePresence>
        {isDragActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-edu-950/80 backdrop-blur-sm flex items-center justify-center"
          >
            <div className="glass-card p-12 rounded-3xl text-center border-2 border-dashed border-edu-500/50">
              <Upload className="w-16 h-16 text-edu-400 mx-auto mb-4" />
              <p className="text-xl font-semibold text-white mb-2">Drop files to upload</p>
              <p className="text-white/50">PNG, JPG, PDF, DOCX, TXT (max 20MB)</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-4 pb-4">
        <div className="glass-strong rounded-2xl p-1.5 relative gradient-border">
          {/* File previews */}
          <AnimatePresence>
            {files.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex flex-wrap gap-2 px-3 pt-2 pb-1"
              >
                {files.map((file) => (
                  <FilePreview key={file.id} file={file} onRemove={removeFile} compact />
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-end gap-2">
            {/* Upload button - triggers file picker */}
            <button
              type="button"
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.png,.jpg,.jpeg,.webp,.pdf,.docx,.txt';
                input.multiple = true;
                input.onchange = async (ev) => {
                  const fileList = (ev.target as HTMLInputElement).files;
                  if (fileList) {
                    const processed = await Promise.all(
                      Array.from(fileList).map((f) => processFile(f))
                    );
                    setFiles((prev) => [...prev, ...processed]);
                  }
                };
                input.click();
              }}
              className="p-2.5 rounded-xl hover:bg-white/10 transition-colors text-white/40 hover:text-white/70 shrink-0"
              title="Attach files"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              onInput={handleInput}
              placeholder="Ask anything...  (Shift+Enter for new line)"
              rows={1}
              disabled={isLoading}
              className="flex-1 bg-transparent resize-none text-sm text-white placeholder-white/30 outline-none py-2.5 max-h-[200px]"
            />

            <div className="flex items-center gap-1 shrink-0">
              {/* Quick image button */}
              <button
                type="button"
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = 'image/*';
                  input.multiple = true;
                  input.onchange = async (e) => {
                    const fileList = (e.target as HTMLInputElement).files;
                    if (fileList) {
                      const processed = await Promise.all(
                        Array.from(fileList).map((f) => processFile(f))
                      );
                      setFiles((prev) => [...prev, ...processed]);
                    }
                  };
                  input.click();
                }}
                className="p-2 rounded-xl hover:bg-white/10 transition-colors text-white/40 hover:text-white/70"
                title="Upload image"
              >
                <Image className="w-4 h-4" />
              </button>

              {/* Voice button (placeholder) */}
              <button
                type="button"
                className="p-2 rounded-xl hover:bg-white/10 transition-colors text-white/40 hover:text-white/70"
                title="Voice input (coming soon)"
              >
                <Mic className="w-4 h-4" />
              </button>

              {/* Send button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSubmit}
                disabled={!message.trim() && files.length === 0 || isLoading}
                className={`p-2.5 rounded-xl transition-all duration-200 ${
                  (message.trim() || files.length > 0) && !isLoading
                    ? 'bg-gradient-to-r from-edu-500 to-purple-600 text-white shadow-lg shadow-edu-500/30'
                    : 'bg-white/5 text-white/20 cursor-not-allowed'
                }`}
              >
                <Send className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </div>

        <p className="text-[10px] text-white/20 text-center mt-2">
          EduMind AI can make mistakes. Verify important information. Your API key is used for all requests.
        </p>
      </div>
    </div>
  );
}
