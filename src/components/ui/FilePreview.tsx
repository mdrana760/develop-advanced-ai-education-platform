import { UploadedFile } from '@/store/useAppStore';
import { getFileIcon, getFileLabel } from '@/lib/fileHandler';
import { X } from 'lucide-react';

interface FilePreviewProps {
  file: UploadedFile;
  onRemove?: (id: string) => void;
  compact?: boolean;
}

export default function FilePreview({ file, onRemove, compact = false }: FilePreviewProps) {
  const isImage = file.type === 'image';

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 glass-card rounded-lg px-3 py-1.5 text-sm group relative">
        <span>{getFileIcon(file.type)}</span>
        <span className="text-white/80 truncate max-w-[120px]">{file.name}</span>
        {onRemove && (
          <button
            onClick={() => onRemove(file.id)}
            className="ml-1 p-0.5 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-3 h-3 text-white/50" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="glass-card rounded-xl overflow-hidden group relative">
      {isImage ? (
        <div className="relative">
          <img
            src={`data:${file.mimeType};base64,${file.data}`}
            alt={file.name}
            className="w-full max-h-48 object-cover"
          />
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      ) : (
        <div className="p-4 flex items-center gap-3">
          <span className="text-2xl">{getFileIcon(file.type)}</span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{file.name}</p>
            <p className="text-xs text-white/50">{getFileLabel(file.type)}</p>
          </div>
        </div>
      )}
      {onRemove && (
        <button
          onClick={() => onRemove(file.id)}
          className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 hover:bg-black/70 transition-colors opacity-0 group-hover:opacity-100"
        >
          <X className="w-3.5 h-3.5 text-white" />
        </button>
      )}
    </div>
  );
}
