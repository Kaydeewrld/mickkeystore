"use client";

import { create } from "zustand";
import { ChatId } from "@/api/messagingApi";

type MessagingState = {
  selectedChatId: ChatId | null;
  setSelectedChatId: (chatId: ChatId | null) => void;
  showSidebar: boolean;
  setShowSidebar: (show: boolean) => void;
  showRightPanel: boolean;
  setShowRightPanel: (show: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  chatTypeFilter: "group" | "direct" | undefined;
  setChatTypeFilter: (type: "group" | "direct" | undefined) => void;
  // Voice recording state
  audioBlob: Blob | null;
  audioUrl: string | null;
  setAudioBlob: (blob: Blob | null) => void;
  setAudioUrl: (url: string | null) => void;
  clearAudioRecording: () => void;
};

export const useMessagingStore = create<MessagingState>((set) => ({
  selectedChatId: null,
  setSelectedChatId: (chatId) => set({ selectedChatId: chatId }),
  showSidebar: false,
  setShowSidebar: (show) => set({ showSidebar: show }),
  showRightPanel: false,
  setShowRightPanel: (show) => set({ showRightPanel: show }),
  searchQuery: "",
  setSearchQuery: (query) => set({ searchQuery: query }),
  chatTypeFilter: undefined,
  setChatTypeFilter: (type) => set({ chatTypeFilter: type }),
  // Voice recording state
  audioBlob: null,
  audioUrl: null,
  setAudioBlob: (blob) => {
    console.log("🔄 Zustand: Setting audioBlob", blob?.size || "null");
    set({ audioBlob: blob });
  },
  setAudioUrl: (url) => {
    console.log("🔄 Zustand: Setting audioUrl", url || "null");
    set({ audioUrl: url });
  },
  clearAudioRecording: () => {
    console.log("🔄 Zustand: Clearing audio recording");
    set((state) => {
      if (state.audioUrl) {
        URL.revokeObjectURL(state.audioUrl);
      }
      return { audioBlob: null, audioUrl: null };
    });
  },
}));

