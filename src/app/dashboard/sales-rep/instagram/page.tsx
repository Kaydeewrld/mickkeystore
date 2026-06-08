"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { Icon } from "@iconify/react";

import {
  useInstagramMessagesQuery,
  useSendInstagramMessageMutation,
  crossMessagingApi,
  CrossMessage,
} from "@/api/crossMessagingApi";
import { useAuth } from "@/hooks/useAuth";
import { useCrossMessagingSocket } from "@/hooks/useCrossMessagingSocket";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { EmojiPickerComponent } from "@/components/ui/emoji-picker";

// Types
interface Conversation {
  id: string;
  name: string;
  username: string;
  lastMessage: string;
  time: string;
  unreadCount: number;
}

interface ChatMessage {
  id: string;
  type: "sent" | "received";
  content: string;
  time: string;
  status?: string;
  reactions?: string[];
}

// Instagram brand colors
const INSTAGRAM_PINK = "#E866B7";
const INSTAGRAM_PURPLE = "#833AB4";
const INSTAGRAM_GRADIENT = "linear-gradient(45deg, #833AB4, #E866B7, #F77737)";

export default function InstagramPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Info dialog state
  const [showInfoDialog, setShowInfoDialog] = useState(false);

  // Initialize socket connection for Instagram
  const { isConnected, getMessageReactions } = useCrossMessagingSocket({
    channel: "instagram",
    autoConnect: true,
    enableNotifications: true,
  });

  const {
    data: instagramConnection,
    isLoading: connectionLoading,
    isError: connectionIsError,
    error: connectionError,
  } = useQuery({
    queryKey: ["instagram-connection-verify"],
    queryFn: async () => {
      const result = await crossMessagingApi.verifyInstagramConnection();
      if (!result.success) {
        throw new Error(result.error || "Instagram is not connected");
      }
      return result;
    },
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  // Fetch Instagram messages
  const { data: messagesData, isLoading: messagesLoading } =
    useInstagramMessagesQuery();

  // Send message mutation
  const { mutateAsync: sendMessage, isPending: isSending } =
    useSendInstagramMessageMutation({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["instagram-messages"] });
        toast.success("Message sent!");
      },
      onError: (error) => {
        if (error instanceof AxiosError) {
          const data = error.response?.data as
            | { error?: string; message?: string }
            | undefined;
          const errorText = data?.error || data?.message || "";
          if (errorText.includes("190") || errorText.toLowerCase().includes("access token")) {
            toast.error(
              "Instagram token expired or invalid. Ask an admin to update INSTAGRAM_TOKEN on the server."
            );
          } else {
            toast.error(errorText || "Failed to send message. Please try again.");
          }
        } else {
          toast.error("Failed to send message. Please try again.");
        }
      },
    });

  const envPageId = process.env.NEXT_PUBLIC_IG_ID?.trim() || "";

  const pageId = useMemo(() => {
    if (envPageId) return envPageId;
    if (!messagesData?.messages?.length) return "";

    const idScores = new Map<string, number>();
    for (const msg of messagesData.messages) {
      idScores.set(msg.to, (idScores.get(msg.to) || 0) + 1);
      idScores.set(msg.from, (idScores.get(msg.from) || 0) + 1);
    }

    let bestId = "";
    let bestScore = 0;
    for (const [id, score] of idScores) {
      if (score > bestScore) {
        bestScore = score;
        bestId = id;
      }
    }

    return bestId;
  }, [envPageId, messagesData?.messages]);

  // Transform messages into conversations
  const conversations = useMemo<Conversation[]>(() => {
    if (!messagesData?.messages) return [];

    const conversationMap = new Map<
      string,
      { messages: CrossMessage[]; lastMessage: CrossMessage }
    >();

    messagesData.messages.forEach((msg) => {
      const otherParty = msg.from === pageId ? msg.to : msg.from;
      const existing = conversationMap.get(otherParty);

      if (existing) {
        existing.messages.push(msg);
        if (
          new Date(msg.timestamp || 0) >
          new Date(existing.lastMessage.timestamp || 0)
        ) {
          existing.lastMessage = msg;
        }
      } else {
        conversationMap.set(otherParty, { messages: [msg], lastMessage: msg });
      }
    });

    return Array.from(conversationMap.entries()).map(
      ([recipientId, { messages, lastMessage }]) => {
        const unreadCount = messages.filter(
          (m) => m.from !== pageId && m.labels?.includes("pending")
        ).length;

        const username = recipientId.includes("@")
          ? recipientId.split("@")[0]
          : recipientId;

        return {
          id: recipientId,
          name: username,
          username,
          lastMessage: lastMessage.content,
          time: lastMessage.timestamp
            ? new Date(lastMessage.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          unreadCount,
        };
      }
    );
  }, [messagesData?.messages, pageId]);

  // Filter conversations by search
  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const query = searchQuery.toLowerCase();
    return conversations.filter(
      (conv) =>
        conv.name.toLowerCase().includes(query) ||
        conv.lastMessage.toLowerCase().includes(query)
    );
  }, [conversations, searchQuery]);

  // Get selected conversation
  const selectedConversation = conversations.find(
    (c) => c.id === selectedConversationId
  );

  // Get messages for selected conversation
  const chatMessages = useMemo<ChatMessage[]>(() => {
    if (!messagesData?.messages || !selectedConversationId) return [];

    return messagesData.messages
      .filter(
        (msg) =>
          msg.from === selectedConversationId ||
          msg.to === selectedConversationId
      )
      .map((msg) => {
        const reactions = getMessageReactions(msg._id);
        const reactionEmojis = reactions.map((r) => r.emoji);

        return {
          id: msg._id,
          type:
            msg.from === pageId
              ? ("sent" as const)
              : ("received" as const),
          content: msg.content,
          time: msg.timestamp
            ? new Date(msg.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          status: msg.status || msg.labels?.[0],
          reactions: reactionEmojis.length > 0 ? reactionEmojis : undefined,
        };
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [
    messagesData?.messages,
    selectedConversationId,
    pageId,
    getMessageReactions,
  ]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Auto-select first conversation
  useEffect(() => {
    if (!selectedConversationId && conversations.length > 0) {
      setSelectedConversationId(conversations[0].id);
    }
  }, [conversations, selectedConversationId]);

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConversationId(conv.id);
    setShowMobileChat(true);
  };

  const handleSendMessage = async () => {
    if (!selectedConversation?.id || !messageInput.trim()) return;

    try {
      await sendMessage({
        from: pageId,
        to: selectedConversation.id,
        content: messageInput.trim(),
        labels: ["pending"],
      });
      setMessageInput("");
    } catch {
      // Error handled by mutation
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleNewChat = () => {
    setShowInfoDialog(true);
  };

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "@";

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "sent":
        return (
          <Icon icon="mage:check" className="h-3 w-3 text-muted-foreground" />
        );
      case "delivered":
        return (
          <div className="flex -space-x-1">
            <Icon icon="mage:check" className="h-3 w-3 text-muted-foreground" />
            <Icon icon="mage:check" className="h-3 w-3 text-muted-foreground" />
          </div>
        );
      case "read":
        return (
          <div className="flex -space-x-1">
            <Icon icon="mage:check" className="h-3 w-3 text-blue-500" />
            <Icon icon="mage:check" className="h-3 w-3 text-blue-500" />
          </div>
        );
      case "failed":
        return (
          <Icon
            icon="mage:warning-triangle"
            className="h-3 w-3 text-red-500"
          />
        );
      default:
        return null;
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessageInput((prev) => prev + emoji);
  };

  const showTokenAlert = !connectionLoading && connectionIsError;
  const tokenAlertMessage =
    connectionError instanceof Error
      ? connectionError.message
      : "Instagram access token is invalid or expired.";

  return (
    <div className="flex h-[calc(100svh-110px)] bg-background overflow-hidden flex-col">
      {showTokenAlert && (
        <Alert variant="destructive" className="m-3 mb-0 rounded-lg shrink-0">
          <Icon icon="mage:warning-triangle" className="h-4 w-4" />
          <AlertTitle>Instagram cannot send messages</AlertTitle>
          <AlertDescription>
            {tokenAlertMessage} Generate a new Page Access Token in Meta Business
            Suite and update <strong>INSTAGRAM_TOKEN</strong> and{" "}
            <strong>INSTAGRAM_PAGE_ID</strong> on Render, then redeploy the
            backend.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Connection status indicator (development only) */}
      {process.env.NODE_ENV === "development" && (
        <div
          className={cn(
            "fixed bottom-4 right-4 z-50 px-3 py-1.5 rounded-full text-xs font-medium",
            isConnected
              ? "bg-green-500/20 text-green-500"
              : "bg-red-500/20 text-red-500"
          )}
        >
          {isConnected ? "● Instagram Connected" : "○ Disconnected"}
        </div>
      )}

      {/* ==================== LEFT SIDEBAR - Conversations ==================== */}
      <aside
        className={cn(
          "w-full lg:w-80 flex-shrink-0 flex flex-col h-full bg-card border-r border-border overflow-hidden",
          showMobileChat ? "hidden lg:flex" : "flex"
        )}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-border flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Icon
                icon="mdi:instagram"
                className="h-6 w-6"
                style={{ color: INSTAGRAM_PINK }}
              />
              <h2 className="text-xl font-semibold text-foreground">
                Messages
              </h2>
              <Badge variant="secondary" className="rounded-full">
                {conversations.length}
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
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-muted/50"
            />
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <ScrollArea className="h-full">
            {messagesLoading ? (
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
                {filteredConversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all",
                      "hover:bg-muted/60",
                      selectedConversationId === conv.id && "bg-pink-500/10"
                    )}
                  >
                    <Avatar className="h-12 w-12 flex-shrink-0">
                      <AvatarFallback
                        style={{ backgroundColor: INSTAGRAM_PURPLE }}
                        className="text-white"
                      >
                        {getInitials(conv.name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <h3 className="font-semibold text-sm text-foreground truncate">
                            {conv.name}
                          </h3>
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-1.5 py-0 text-white"
                            style={{ backgroundColor: INSTAGRAM_PURPLE }}
                          >
                            <Icon
                              icon="mdi:instagram"
                              className="h-2.5 w-2.5 mr-0.5"
                            />
                            IG
                          </Badge>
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
                            className="h-5 min-w-5 px-1.5 text-xs rounded-full text-white"
                            style={{ backgroundColor: INSTAGRAM_PINK }}
                          >
                            {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* New Chat Button */}
        <div className="p-4 border-t border-border flex-shrink-0">
          <Button
            onClick={handleNewChat}
            className="w-full gap-2 text-white"
            style={{ backgroundColor: INSTAGRAM_PINK }}
          >
            <Icon icon="mage:plus" className="h-4 w-4" />
            Add New Chat
          </Button>
        </div>
      </aside>

      {/* ==================== RIGHT SIDE - Chat Area ==================== */}
      <main
        className={cn(
          "flex-1 flex flex-col h-full min-w-0 overflow-hidden",
          !showMobileChat && "hidden lg:flex"
        )}
        style={{ backgroundColor: `${INSTAGRAM_PURPLE}15` }}
      >
        {!selectedConversation ? (
          /* Empty state */
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-4">
              <Icon
                icon="mdi:instagram"
                className="h-20 w-20 mx-auto opacity-30"
                style={{ color: INSTAGRAM_PINK }}
              />
              <h3 className="text-lg font-medium text-foreground">
                Select a conversation
              </h3>
              <p className="text-sm text-muted-foreground">
                Choose a chat from the sidebar to start messaging
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Chat Header - Fixed */}
            <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                {/* Mobile back button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setShowMobileChat(false)}
                >
                  <Icon icon="mage:arrow-left" className="h-5 w-5" />
                </Button>

                <Avatar className="h-10 w-10">
                  <AvatarFallback
                    style={{ backgroundColor: INSTAGRAM_PURPLE }}
                    className="text-white"
                  >
                    {getInitials(selectedConversation.name)}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-foreground">
                      {selectedConversation.name}
                    </h3>
                    <Badge
                      variant="secondary"
                      className="text-xs text-white"
                      style={{ backgroundColor: INSTAGRAM_PURPLE }}
                    >
                      <Icon icon="mdi:instagram" className="h-3 w-3 mr-1" />
                      Instagram
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    @{selectedConversation.username}
                  </p>
                </div>
              </div>
            </header>

            {/* Messages Area - Scrollable */}
            <div className="flex-1 min-h-0 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-4 max-w-3xl mx-auto">
                  {/* Date separator */}
                  <div className="flex justify-center">
                    <Badge
                      variant="secondary"
                      className="rounded-full px-3 py-1 text-xs"
                    >
                      {new Date().toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "long",
                      })}
                    </Badge>
                  </div>

                  {messagesLoading ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div
                          key={i}
                          className={cn(
                            "flex items-end gap-2",
                            i % 2 === 0 ? "justify-start" : "justify-end"
                          )}
                        >
                          {i % 2 === 0 && (
                            <Skeleton className="h-8 w-8 rounded-full" />
                          )}
                          <Skeleton
                            className={cn(
                              "h-16 rounded-2xl",
                              i % 2 === 0 ? "w-64" : "w-48"
                            )}
                          />
                        </div>
                      ))}
                    </div>
                  ) : chatMessages.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Icon
                        icon="mage:message"
                        className="h-12 w-12 mx-auto mb-2 opacity-50"
                      />
                      <p className="text-sm">
                        No messages yet. Reply to start the conversation!
                      </p>
                    </div>
                  ) : (
                    chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex items-end gap-2",
                          msg.type === "sent" ? "justify-end" : "justify-start"
                        )}
                      >
                        {msg.type === "received" && (
                          <Avatar className="h-8 w-8 flex-shrink-0">
                            <AvatarFallback
                              style={{ backgroundColor: INSTAGRAM_PURPLE }}
                              className="text-white text-xs"
                            >
                              {getInitials(selectedConversation.name)}
                            </AvatarFallback>
                          </Avatar>
                        )}

                        <div
                          className={cn(
                            "max-w-[70%] space-y-1",
                            msg.type === "sent" && "items-end"
                          )}
                        >
                          <div className="relative">
                            <div
                              className={cn(
                                "px-4 py-2.5 rounded-2xl",
                                msg.type === "sent"
                                  ? "text-white rounded-br-md"
                                  : "bg-card border text-foreground rounded-bl-md"
                              )}
                              style={{
                                background:
                                  msg.type === "sent"
                                    ? INSTAGRAM_GRADIENT
                                    : undefined,
                              }}
                            >
                              <p className="text-sm whitespace-pre-wrap">
                                {msg.content}
                              </p>
                            </div>

                            {/* Reactions */}
                            {msg.reactions && msg.reactions.length > 0 && (
                              <div
                                className={cn(
                                  "absolute -bottom-3 flex items-center gap-0.5 bg-card border rounded-full px-1.5 py-0.5 shadow-sm",
                                  msg.type === "sent" ? "right-2" : "left-2"
                                )}
                              >
                                {msg.reactions.slice(0, 3).map((emoji, idx) => (
                                  <span key={idx} className="text-sm">
                                    {emoji}
                                  </span>
                                ))}
                                {msg.reactions.length > 3 && (
                                  <span className="text-xs text-muted-foreground ml-0.5">
                                    +{msg.reactions.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div
                            className={cn(
                              "flex items-center gap-1 text-xs text-muted-foreground",
                              msg.type === "sent"
                                ? "justify-end"
                                : "justify-start",
                              msg.reactions &&
                                msg.reactions.length > 0 &&
                                "mt-3"
                            )}
                          >
                            <span>{msg.time}</span>
                            {msg.type === "sent" && getStatusIcon(msg.status)}
                            {msg.type === "sent" && msg.status && (
                              <span
                                className={cn(
                                  "ml-1 capitalize",
                                  msg.status === "failed" && "text-red-500"
                                )}
                              >
                                {msg.status}
                              </span>
                            )}
                          </div>
                        </div>

                        {msg.type === "sent" && (
                          <Avatar className="h-8 w-8 flex-shrink-0">
                            <AvatarFallback
                              style={{ backgroundColor: INSTAGRAM_PINK }}
                              className="text-white text-xs"
                            >
                              You
                            </AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                    ))
                  )}

                  {/* Sending indicator */}
                  {isSending && (
                    <div className="flex items-center gap-2 justify-end">
                      <div
                        className="text-white rounded-2xl rounded-br-md px-4 py-3"
                        style={{ background: INSTAGRAM_GRADIENT }}
                      >
                        <div className="flex gap-1">
                          <span
                            className="w-2 h-2 bg-white rounded-full animate-bounce"
                            style={{ animationDelay: "0ms" }}
                          />
                          <span
                            className="w-2 h-2 bg-white rounded-full animate-bounce"
                            style={{ animationDelay: "150ms" }}
                          />
                          <span
                            className="w-2 h-2 bg-white rounded-full animate-bounce"
                            style={{ animationDelay: "300ms" }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>
            </div>

            {/* Input Area - Fixed at bottom */}
            <div className="bg-card border-t border-border p-4 flex-shrink-0">
              <div className="flex items-end gap-3 max-w-3xl mx-auto">
                <div className="flex-1 relative">
                  <button className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-muted transition-colors">
                    <Icon
                      icon="clarity:paperclip-line"
                      className="h-5 w-5"
                      style={{ color: INSTAGRAM_PINK }}
                    />
                  </button>
                  <textarea
                    ref={textareaRef}
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Send a message..."
                    rows={1}
                    className={cn(
                      "w-full min-h-[52px] max-h-32 py-3.5 pl-12 pr-4 rounded-2xl resize-none",
                      "bg-muted/50 border border-border",
                      "text-foreground placeholder:text-muted-foreground",
                      "focus:outline-none focus:ring-2 focus:ring-pink-500/40 focus:border-transparent"
                    )}
                  />
                </div>

                <div className="flex items-center gap-1 pb-1">
                  <EmojiPickerComponent onEmojiSelect={handleEmojiSelect}>
                    <button
                      type="button"
                      className="p-2 rounded-full hover:bg-muted transition-colors"
                      title="Emoji"
                    >
                      <Icon
                        icon="ph:smiley"
                        className="h-5 w-5 text-amber-500"
                      />
                    </button>
                  </EmojiPickerComponent>
                  <button className="p-2 rounded-full hover:bg-muted transition-colors">
                    <Icon
                      icon="mage:heart"
                      className="h-5 w-5"
                      style={{ color: INSTAGRAM_PINK }}
                    />
                  </button>
                  <Button
                    size="sm"
                    onClick={handleSendMessage}
                    disabled={isSending || !messageInput.trim()}
                    className="rounded-full px-4 gap-1.5 text-white"
                    style={{ backgroundColor: INSTAGRAM_PINK }}
                  >
                    Send
                    <Icon icon="mage:send" className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
      </div>

      {/* ==================== Instagram Info Dialog ==================== */}
      <Dialog open={showInfoDialog} onOpenChange={setShowInfoDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Icon
                icon="mdi:instagram"
                className="h-6 w-6"
                style={{ color: INSTAGRAM_PINK }}
              />
              Instagram Messaging Requirements
            </DialogTitle>
            <DialogDescription>
              Instagram has specific requirements for initiating conversations.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Important Alert */}
            <Alert className="border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30">
              <Icon
                icon="mage:warning-triangle"
                className="h-4 w-4 text-amber-600 dark:text-amber-400"
              />
              <AlertTitle className="text-amber-800 dark:text-amber-300">
                Important Limitation
              </AlertTitle>
              <AlertDescription className="text-amber-700 dark:text-amber-400">
                You can only reply to users who have messaged you first. You
                cannot initiate new conversations on Instagram.
              </AlertDescription>
            </Alert>

            {/* Requirements Info */}
            <div className="bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-800 rounded-lg p-4">
              <h4 className="text-sm font-medium text-pink-800 dark:text-pink-300 mb-3">
                Instagram Requirements:
              </h4>
              <ul className="text-sm text-pink-700 dark:text-pink-400 space-y-2">
                <li className="flex items-start gap-2">
                  <span className="text-pink-500 mt-0.5">•</span>
                  <span>
                    <code className="bg-pink-100 dark:bg-pink-900 px-1.5 py-0.5 rounded text-xs font-mono">
                      from
                    </code>
                    : Your Instagram Page ID (numeric ID from Meta Business)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-pink-500 mt-0.5">•</span>
                  <span>
                    <code className="bg-pink-100 dark:bg-pink-900 px-1.5 py-0.5 rounded text-xs font-mono">
                      to
                    </code>
                    : Recipient&apos;s Instagram-scoped ID (IGSID)
                  </span>
                </li>
              </ul>
            </div>

            {/* How to get IGSID */}
            <div className="bg-muted/50 border rounded-lg p-4">
              <h4 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                <Icon
                  icon="mage:light-bulb"
                  className="h-4 w-4 text-yellow-500"
                />
                How to Get the IGSID:
              </h4>
              <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                <li>Wait for a user to message you first on Instagram</li>
                <li>
                  Receive the webhook event at{" "}
                  <code className="bg-purple-100 dark:bg-purple-900 px-1.5 py-0.5 rounded text-xs font-mono text-purple-700 dark:text-purple-300">
                    /api/messages/webhook/instagram
                  </code>
                </li>
                <li>
                  Extract the IGSID from the webhook payload:{" "}
                  <code className="bg-purple-100 dark:bg-purple-900 px-1.5 py-0.5 rounded text-xs font-mono text-purple-700 dark:text-purple-300">
                    entry[0].messaging[0].sender.id
                  </code>
                </li>
                <li>Use that IGSID to reply within 24 hours</li>
              </ol>
            </div>

            {/* Time Limit Warning */}
            <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg">
              <Icon
                icon="mage:clock"
                className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5"
              />
              <div>
                <p className="text-sm font-medium text-red-800 dark:text-red-300">
                  24-Hour Reply Window
                </p>
                <p className="text-xs text-red-700 dark:text-red-400 mt-1">
                  You must reply within 24 hours of receiving a message, or you
                  will lose the ability to respond to that user.
                </p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={() => setShowInfoDialog(false)}
              style={{ backgroundColor: INSTAGRAM_PINK }}
              className="text-white"
            >
              <Icon icon="mage:check" className="h-4 w-4 mr-2" />
              Got It
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
