import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  files?: UploadedFile[];
}

export interface UploadedFile {
  id: string;
  name: string;
  type: 'image' | 'pdf' | 'docx' | 'txt' | 'other';
  data: string; // base64
  mimeType: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  model: 'gemini-2.5-pro' | 'gemini-2.5-flash' | 'gemini-2.5-flash-lite';
}

export type AIModel = 'gemini-2.5-pro' | 'gemini-2.5-flash' | 'gemini-2.5-flash-lite';

interface AppState {
  // API Key
  apiKey: string;
  setApiKey: (key: string) => void;
  clearApiKey: () => void;

  // Conversations
  conversations: Conversation[];
  currentConversationId: string | null;
  createConversation: () => string;
  setCurrentConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  addMessage: (message: Message) => void;
  updateLastAssistantMessage: (content: string) => void;
  clearCurrentMessages: () => void;

  // UI
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  streamingContent: string;
  setStreamingContent: (content: string) => void;

  // Model
  selectedModel: AIModel;
  setSelectedModel: (model: AIModel) => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // AI Mode
  aiMode: string;
  setAiMode: (mode: string) => void;

  // Misc
  showApiModal: boolean;
  setShowApiModal: (show: boolean) => void;
  showGetKeyModal: boolean;
  setShowGetKeyModal: (show: boolean) => void;
  apiError: string | null;
  setApiError: (error: string | null) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      apiKey: '',
      setApiKey: (key: string) => set({ apiKey: key, apiError: null }),
      clearApiKey: () => set({ apiKey: '' }),

      conversations: [],
      currentConversationId: null,
      createConversation: () => {
        const id = generateId();
        const conversation: Conversation = {
          id,
          title: 'New Conversation',
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          model: get().selectedModel,
        };
        set((state) => ({
          conversations: [conversation, ...state.conversations],
          currentConversationId: id,
        }));
        return id;
      },
      setCurrentConversation: (id: string) => set({ currentConversationId: id }),
      deleteConversation: (id: string) =>
        set((state) => {
          const filtered = state.conversations.filter((c) => c.id !== id);
          return {
            conversations: filtered,
            currentConversationId:
              state.currentConversationId === id
                ? filtered[0]?.id || null
                : state.currentConversationId,
          };
        }),
      addMessage: (message: Message) =>
        set((state) => {
          const conversations = state.conversations.map((c) => {
            if (c.id === state.currentConversationId) {
              const updated = {
                ...c,
                messages: [...c.messages, message],
                updatedAt: Date.now(),
                title:
                  c.messages.length === 0 && message.role === 'user'
                    ? message.content.slice(0, 60) + (message.content.length > 60 ? '...' : '')
                    : c.title,
              };
              return updated;
            }
            return c;
          });
          return { conversations };
        }),
      updateLastAssistantMessage: (content: string) =>
        set((state) => {
          const conversations = state.conversations.map((c) => {
            if (c.id === state.currentConversationId) {
              const messages = [...c.messages];
              const lastIndex = messages.length - 1;
              if (lastIndex >= 0 && messages[lastIndex].role === 'assistant') {
                messages[lastIndex] = { ...messages[lastIndex], content };
              }
              return { ...c, messages, updatedAt: Date.now() };
            }
            return c;
          });
          return { conversations };
        }),
      clearCurrentMessages: () =>
        set((state) => {
          const conversations = state.conversations.map((c) => {
            if (c.id === state.currentConversationId) {
              return { ...c, messages: [], title: 'New Conversation', updatedAt: Date.now() };
            }
            return c;
          });
          return { conversations };
        }),

      sidebarOpen: true,
      setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
      isLoading: false,
      setIsLoading: (loading: boolean) => set({ isLoading: loading }),
      streamingContent: '',
      setStreamingContent: (content: string) => set({ streamingContent: content }),

      selectedModel: 'gemini-2.5-flash',
      setSelectedModel: (model: AIModel) => set({ selectedModel: model }),

      searchQuery: '',
      setSearchQuery: (query: string) => set({ searchQuery: query }),

      aiMode: 'Tutor',
      setAiMode: (mode: string) => set({ aiMode: mode }),

      showApiModal: false,
      setShowApiModal: (show: boolean) => set({ showApiModal: show }),
      showGetKeyModal: false,
      setShowGetKeyModal: (show: boolean) => set({ showGetKeyModal: show }),
      apiError: null,
      setApiError: (error: string | null) => set({ apiError: error }),
    }),
    {
      name: 'edumind-storage',
      partialize: (state) => ({
        apiKey: state.apiKey,
        conversations: state.conversations,
        currentConversationId: state.currentConversationId,
        selectedModel: state.selectedModel,
      }),
    }
  )
);
