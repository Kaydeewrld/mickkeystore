"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CrossConversation, CrossMessagingConfig } from "./types";

interface ConversationListProps {
  conversations: CrossConversation[];
  selectedConversationId: string | null;
  onSelectConversation: (conversation: CrossConversation) => void;
  isLoading?: boolean;
  config: CrossMessagingConfig;
  onNewChat?: () => void;
}

type TabType = "all" | "unread" | "pending";

export function ConversationList({
  conversations,
  selectedConversationId,
  onSelectConversation,
  isLoading = false,
  config,
  onNewChat,
}: ConversationListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<TabType>("all");

  const filteredConversations = conversations.filter((conv) => {
    const matchesSearch =
      conv.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeTab === "unread") return matchesSearch && conv.unreadCount > 0;
    if (activeTab === "pending") return matchesSearch; // Add pending logic if needed
    return matchesSearch;
  });

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const totalMessages = conversations.length;

  return (
    <div className="flex flex-col h-full bg-card border-r border-border">
      {/* Header */}
      <div className="p-4 border-b border-border flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold text-foreground">Messages</h2>
            <Badge variant="secondary" className="rounded-full">
              {totalMessages}
            </Badge>
          </div>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Icon icon="mage:filter" className="h-5 w-5" />
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Icon
            icon="mage:search"
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          />
          <Input
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-muted/50"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 py-3 border-b border-border flex gap-2 flex-shrink-0">
        {(["all", "unread", "pending"] as TabType[]).map((tab) => (
          <Button
            key={tab}
            variant={activeTab === tab ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab(tab)}
            className={cn(
              "capitalize",
              activeTab === tab && `bg-[${config.primaryColor}]`
            )}
            style={{
              backgroundColor:
                activeTab === tab ? config.primaryColor : undefined,
            }}
          >
            {tab}
            {tab === "all" && onNewChat && (
              <Icon icon="mage:plus" className="ml-1 h-4 w-4" />
            )}
          </Button>
        ))}
      </div>

      {/* Conversation List */}
      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="p-4 space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Icon
              icon="mage:message"
              className="h-12 w-12 mx-auto mb-2 opacity-50"
            />
            <p className="text-sm">No conversations found</p>
          </div>
        ) : (
          <div className="p-2">
            {filteredConversations.map((conv) => {
              const isSelected = selectedConversationId === conv.id;

              return (
                <button
                  key={conv.id}
                  onClick={() => onSelectConversation(conv)}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all",
                    "hover:bg-muted/60",
                    isSelected && "bg-primary/10"
                  )}
                >
                  <div className="relative">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={conv.avatar} alt={conv.name} />
                      <AvatarFallback
                        className="text-sm"
                        style={{ backgroundColor: config.secondaryColor }}
                      >
                        {getInitials(conv.name)}
                      </AvatarFallback>
                    </Avatar>
                    {conv.isVerified && (
                      <div
                        className="absolute -bottom-0.5 -right-0.5 rounded-full p-0.5"
                        style={{ backgroundColor: config.primaryColor }}
                      >
                        <Icon
                          icon="mage:check"
                          className="h-2.5 w-2.5 text-white"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="font-semibold text-sm text-foreground truncate">
                          {conv.name}
                        </h3>
                        {config.channel === "instagram" && conv.username && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-1.5 py-0"
                            style={{ backgroundColor: config.secondaryColor }}
                          >
                            <Icon
                              icon="mdi:instagram"
                              className="h-2.5 w-2.5 mr-0.5"
                            />
                            Instagram
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {conv.time}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground truncate">
                        {conv.lastMessage}
                      </p>
                      {conv.unreadCount > 0 && (
                        <Badge
                          className="h-5 min-w-5 px-1.5 text-xs rounded-full"
                          style={{ backgroundColor: config.primaryColor }}
                        >
                          {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* New Chat Button */}
      {onNewChat && (
        <div className="p-4 border-t border-border flex-shrink-0">
          <Button
            onClick={onNewChat}
            className="w-full gap-2"
            style={{ backgroundColor: config.primaryColor }}
          >
            <Icon icon="mage:plus" className="h-4 w-4" />
            Add New Chat
          </Button>
        </div>
      )}
    </div>
  );
}

