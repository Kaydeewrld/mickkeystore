"use client";

import React, { useMemo, useEffect } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";

import { useMessagingStore } from "@/stores/messaging-store";
import { useChatsQuery } from "@/api/messagingApi";
import { useSocket } from "@/hooks/useSocket";
import ContactsSidebar from "../../sales-rep/messaging/_components/contacts-sidebar";
import ChatArea from "../../sales-rep/messaging/_components/chat-area";
import { ChatInfoPanelContent } from "../../sales-rep/messaging/_components/chat-info-panel";
import { getChatDisplayName } from "../../sales-rep/messaging/_components/chat-helpers";

export default function MessagingPage() {
  const {
    selectedChatId,
    setSelectedChatId,
    showSidebar,
    setShowSidebar,
    showRightPanel,
    setShowRightPanel,
    searchQuery,
    chatTypeFilter,
  } = useMessagingStore();

  // Initialize socket connection with auto-connect
  const {
    isConnected,
    joinChat,
    leaveChat,
    getTypingUsersForChat,
    isUserOnline,
  } = useSocket({
    autoConnect: true,
    enableNotifications: true,
  });

  const { data: chatsData, isLoading: chatsLoading } = useChatsQuery({
    chatType: chatTypeFilter,
    isArchived: false,
    page: 1,
    limit: 50,
  });

  const chats = useMemo(
    () => chatsData?.data?.chats || [],
    [chatsData?.data?.chats]
  );
  const selectedChat = chats.find((chat) => chat._id === selectedChatId);

  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats;
    const query = searchQuery.toLowerCase();
    return chats.filter((chat) => {
      const name = getChatDisplayName(chat).toLowerCase();
      const description = chat.description?.toLowerCase() || "";
      return name.includes(query) || description.includes(query);
    });
  }, [chats, searchQuery]);

  // Auto-select first chat if none selected
  useEffect(() => {
    if (!selectedChatId && filteredChats.length > 0) {
      setSelectedChatId(filteredChats[0]._id);
    }
  }, [filteredChats, selectedChatId, setSelectedChatId]);

  // Handle chat room joining/leaving when selected chat changes
  useEffect(() => {
    if (!isConnected) return;

    // Join the selected chat room
    if (selectedChatId) {
      joinChat(selectedChatId);
    }

    // Cleanup: leave chat when component unmounts or chat changes
    return () => {
      if (selectedChatId) {
        leaveChat(selectedChatId);
      }
    };
  }, [selectedChatId, isConnected, joinChat, leaveChat]);

  // Get typing users for the selected chat
  const typingUsers = selectedChatId
    ? getTypingUsersForChat(selectedChatId)
    : [];

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-background">
      {/* Connection status indicator (optional, for debugging) */}
      {process.env.NODE_ENV === "development" && (
        <div
          className={`fixed bottom-4 right-4 z-50 px-3 py-1.5 rounded-full text-xs font-medium ${
            isConnected
              ? "bg-green-500/20 text-green-500"
              : "bg-red-500/20 text-red-500"
          }`}
        >
          {isConnected ? "● Connected" : "○ Disconnected"}
        </div>
      )}

      {(showSidebar || showRightPanel) && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => {
            setShowSidebar(false);
            setShowRightPanel(false);
          }}
        />
      )}

      <ContactsSidebar
        filteredChats={filteredChats}
        chatsLoading={chatsLoading}
        isUserOnline={isUserOnline}
      />

      <ChatArea
        selectedChat={selectedChat}
        typingUsers={typingUsers}
        isUserOnline={isUserOnline}
      />

      <Sheet open={showRightPanel} onOpenChange={setShowRightPanel}>
        <SheetContent side="right" className="w-80 p-0">
          {selectedChat ? (
            <ChatInfoPanelContent
              selectedChat={selectedChat}
              isUserOnline={isUserOnline}
            />
          ) : (
            <div className="p-6 text-center text-sm text-muted-foreground">
              Select a chat to view details
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
