"use client";

import { memo } from "react";
import { Icon } from "@iconify/react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import { useMessagingStore } from "@/stores/messaging-store";
import { type ChatResponse } from "@/api/messagingApi";
import { cn } from "@/lib/utils";
import {
  formatChatTime,
  getChatDisplayName,
  getChatInitials,
  getChatAvatar,
} from "./chat-helpers";
import { StartChatDialog } from "./start-chat-dialog";

interface ContactsSidebarProps {
  filteredChats: ChatResponse["data"][];
  chatsLoading: boolean;
  isUserOnline?: (userId: string) => boolean;
}

const ContactsSidebarComponent = ({
  filteredChats,
  chatsLoading,
  isUserOnline,
}: ContactsSidebarProps) => {
  const {
    showSidebar,
    setShowSidebar,
    searchQuery,
    setSearchQuery,
    chatTypeFilter,
    setChatTypeFilter,
    selectedChatId,
    setSelectedChatId,
    setShowRightPanel,
  } = useMessagingStore();

  return (
    <aside
      className={cn(
        "w-80 border-r border-border bg-card flex flex-col",
        "fixed lg:sticky lg:top-0 left-0 h-full z-50 lg:z-auto",
        "transition-transform duration-300 ease-in-out",
        showSidebar ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}
    >
      <div className="p-4 border-b border-border space-y-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Messages</h2>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setShowSidebar(false)}
          >
            <Icon icon="mage:close" className="h-5 w-5" />
          </Button>
        </div>

        <StartChatDialog />

        <div className="relative">
          <Icon
            icon="mage:search"
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          />
          <Input
            placeholder="Search chats..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background"
          />
        </div>

        <div className="flex gap-2">
          <Button
            variant={chatTypeFilter === undefined ? "default" : "outline"}
            size="sm"
            onClick={() => setChatTypeFilter(undefined)}
            className="flex-1"
          >
            All
          </Button>
          <Button
            variant={chatTypeFilter === "direct" ? "default" : "outline"}
            size="sm"
            onClick={() => setChatTypeFilter("direct")}
            className="flex-1"
          >
            Direct
          </Button>
          <Button
            variant={chatTypeFilter === "group" ? "default" : "outline"}
            size="sm"
            onClick={() => setChatTypeFilter("group")}
            className="flex-1"
          >
            Group
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        {chatsLoading ? (
          <div className="p-4 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Icon
              icon="mage:message"
              className="h-12 w-12 mx-auto mb-2 opacity-50"
            />
            <p className="text-sm">No chats found</p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {filteredChats.map((chat) => {
              const isSelected = selectedChatId === chat._id;
              const unreadParticipant = chat.participants.find(
                (participant) => participant.user._id === chat.createdBy._id
              );
              const unreadCount = unreadParticipant?.unreadCount || 0;

              return (
                <button
                  key={chat._id}
                  onClick={() => {
                    setSelectedChatId(chat._id);
                    setShowSidebar(false);
                    setShowRightPanel(true);
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors",
                    "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                    isSelected && "bg-primary/10 hover:bg-primary/15"
                  )}
                >
                  <Avatar className="h-12 w-12 flex-shrink-0">
                    <AvatarImage src={getChatAvatar() || ""} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {getChatInitials(chat)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-medium text-sm text-foreground truncate">
                        {chat.chatType === "group"
                          ? chat.name
                          : getChatDisplayName(chat)}
                      </h3>
                      {chat.lastMessageAt && (
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          {formatChatTime(chat.lastMessageAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground truncate">
                        {chat.lastMessage?.content || "No messages yet"}
                      </p>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {unreadCount > 0 && (
                          <Badge
                            variant="destructive"
                            className="h-5 min-w-5 px-1.5 text-xs"
                          >
                            {unreadCount > 99 ? "99+" : unreadCount}
                          </Badge>
                        )}
                        {chat.chatType === "group" && (
                          <Icon
                            icon="mage:users"
                            className="h-3.5 w-3.5 text-muted-foreground"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </ScrollArea>

      <div className="p-4 border-t border-border flex-shrink-0">
        <Button variant="ghost" className="w-full justify-start" size="sm">
          <Icon icon="mage:message" className="h-4 w-4 mr-2" />
          All Messages
        </Button>
      </div>
    </aside>
  );
};

const ContactsSidebar = memo(ContactsSidebarComponent);
ContactsSidebar.displayName = "ContactsSidebar";

export default ContactsSidebar;
