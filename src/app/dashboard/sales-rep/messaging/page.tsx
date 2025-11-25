"use client";

import React, { useMemo } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";

import { useMessagingStore } from "@/stores/messaging-store";
import { useChatsQuery } from "@/api/messagingApi";
import ContactsSidebar from "./_components/contacts-sidebar";
import ChatArea from "./_components/chat-area";
import ChatInfoPanel, {
  ChatInfoPanelContent,
} from "./_components/chat-info-panel";
import { getChatDisplayName } from "./_components/chat-helpers";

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

  React.useEffect(() => {
    if (!selectedChatId && filteredChats.length > 0) {
      setSelectedChatId(filteredChats[0]._id);
    }
  }, [filteredChats, selectedChatId, setSelectedChatId]);

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-background">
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
      />

      <ChatArea selectedChat={selectedChat} />

      <Sheet open={showRightPanel} onOpenChange={setShowRightPanel}>
        <SheetContent side="right" className="w-80 p-0">
          {selectedChat ? (
            <ChatInfoPanelContent selectedChat={selectedChat} />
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
