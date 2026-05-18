import { UploadedFile } from '@/store/useAppStore';

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1] || result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function getFileType(file: File): UploadedFile['type'] {
  const mime = file.type;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ext === 'docx'
  )
    return 'docx';
  if (mime === 'text/plain' || ext === 'txt') return 'txt';
  return 'other';
}

export function getFileMimeType(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  const mimeMap: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
  };

  return file.type || mimeMap[ext] || 'application/octet-stream';
}

export async function processFile(file: File): Promise<UploadedFile> {
  const base64 = await fileToBase64(file);
  const type = getFileType(file);
  const mimeType = getFileMimeType(file);

  return {
    id: Math.random().toString(36).substring(2, 11),
    name: file.name,
    type,
    data: base64,
    mimeType,
  };
}

export function getFileIcon(type: UploadedFile['type']): string {
  switch (type) {
    case 'image':
      return '🖼️';
    case 'pdf':
      return '📄';
    case 'docx':
      return '📝';
    case 'txt':
      return '📃';
    default:
      return '📎';
  }
}

export function getFileLabel(type: UploadedFile['type']): string {
  switch (type) {
    case 'image':
      return 'Image';
    case 'pdf':
      return 'PDF';
    case 'docx':
      return 'DOCX';
    case 'txt':
      return 'Text';
    default:
      return 'File';
  }
}

export const ACCEPTED_FILE_TYPES = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
};

export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
