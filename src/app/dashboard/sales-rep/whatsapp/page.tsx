"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { Icon } from "@iconify/react";

import {
  useWhatsAppMessagesQuery,
  useSendWhatsAppMessageMutation,
  useUploadWhatsAppMediaMutation,
  useSendWhatsAppMediaMessageMutation,
  useGetWhatsAppMediaUrl,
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EmojiPickerComponent } from "@/components/ui/emoji-picker";

// Types
interface Conversation {
  id: string;
  name: string;
  phoneNumber: string;
  lastMessage: string;
  time: string;
  unreadCount: number;
}

interface ChatMessage {
  id: string;
  type: "sent" | "received";
  content: string;
  time: string;
  timestamp?: number; // For sorting purposes
  status?: string;
  messageType?: string;
  mediaId?: string;
}

// WhatsApp brand colors
const WHATSAPP_GREEN = "#25D366";
const WHATSAPP_DARK = "#128C7E";

// Component to render message with media
function MessageWithMedia({
  message,
  type,
}: {
  message: ChatMessage;
  type: "sent" | "received";
}) {
  const [shouldLoadMedia, setShouldLoadMedia] = useState(false);
  const { data: mediaData, isLoading: isLoadingMedia } = useGetWhatsAppMediaUrl(
    message.mediaId,
    shouldLoadMedia
  );

  const hasMedia = message.mediaId && message.messageType;
  const isImage = message.messageType === "image";
  const isVideo = message.messageType === "video";
  const isAudio = message.messageType === "audio";
  const isDocument = message.messageType === "document";

  const handleLoadMedia = () => {
    if (!shouldLoadMedia) {
      setShouldLoadMedia(true);
    }
  };

  return (
    <div
      className={cn(
        "px-4 py-2.5 rounded-2xl",
        type === "sent"
          ? "bg-[#25D366] text-white rounded-br-md"
          : "bg-card border text-foreground rounded-bl-md"
      )}
    >
      {/* Media Display */}
      {hasMedia && (
        <div className="mb-2">
          {isImage ? (
            // For images: show placeholder, fetch on click
            !shouldLoadMedia ? (
              <button
                type="button"
                onClick={handleLoadMedia}
                className="w-full flex flex-col items-center justify-center p-8 bg-black/10 hover:bg-black/20 rounded-lg transition-colors cursor-pointer"
              >
                <Icon
                  icon="mage:image"
                  className="h-12 w-12 mb-2 text-muted-foreground"
                />
                <span className="text-sm font-medium text-foreground">
                  Click to view image
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  {message.content
                    ? `Caption: ${message.content}`
                    : "No caption"}
                </span>
              </button>
            ) : isLoadingMedia ? (
              <div className="flex items-center justify-center p-8 bg-black/10 rounded-lg">
                <Icon
                  icon="mage:loader"
                  className="h-6 w-6 animate-spin text-muted-foreground"
                />
              </div>
            ) : mediaData?.data?.url ? (
              <img
                src={mediaData.data.url}
                alt={message.content || "Image"}
                className="max-w-full max-h-64 rounded-lg object-cover"
              />
            ) : (
              <div className="flex items-center gap-2 p-3 bg-black/10 rounded-lg">
                <Icon
                  icon="mage:file"
                  className="h-6 w-6 text-muted-foreground"
                />
                <span className="text-sm text-muted-foreground">
                  Image unavailable or expired
                </span>
              </div>
            )
          ) : // For other media types: auto-fetch or show placeholder
          !shouldLoadMedia ? (
            <button
              type="button"
              onClick={handleLoadMedia}
              className="w-full flex items-center gap-3 p-4 bg-black/10 hover:bg-black/20 rounded-lg transition-colors cursor-pointer"
            >
              <Icon
                icon={
                  isVideo ? "mage:video" : isAudio ? "mage:music" : "mage:file"
                }
                className="h-8 w-8 text-muted-foreground"
              />
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-foreground">
                  {isVideo
                    ? "Click to view video"
                    : isAudio
                    ? "Click to play audio"
                    : "Click to download document"}
                </p>
                {message.content && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {message.content}
                  </p>
                )}
              </div>
            </button>
          ) : isLoadingMedia ? (
            <div className="flex items-center justify-center p-8 bg-black/10 rounded-lg">
              <Icon
                icon="mage:loader"
                className="h-6 w-6 animate-spin text-muted-foreground"
              />
            </div>
          ) : mediaData?.data?.url ? (
            <>
              {isVideo && (
                <video
                  src={mediaData.data.url}
                  controls
                  className="max-w-full max-h-64 rounded-lg"
                >
                  Your browser does not support the video tag.
                </video>
              )}
              {isAudio && (
                <audio src={mediaData.data.url} controls className="w-full">
                  Your browser does not support the audio tag.
                </audio>
              )}
              {isDocument && (
                <div className="flex items-center gap-2 p-3 bg-black/10 rounded-lg">
                  <Icon
                    icon="mage:file"
                    className="h-8 w-8 text-muted-foreground"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {message.content || "Document"}
                    </p>
                    <a
                      href={mediaData.data.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs underline hover:no-underline"
                    >
                      Download
                    </a>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 p-3 bg-black/10 rounded-lg">
              <Icon
                icon="mage:file"
                className="h-6 w-6 text-muted-foreground"
              />
              <span className="text-sm text-muted-foreground">
                Media unavailable or expired
              </span>
            </div>
          )}
        </div>
      )}

      {/* Caption/Content - Only show if not already shown in image placeholder */}
      {message.content && (!hasMedia || !isImage || shouldLoadMedia) && (
        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
      )}
    </div>
  );
}

export default function WhatsAppPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // New chat dialog state
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState("");
  const [newChatMessage, setNewChatMessage] = useState("");

  // Media upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize socket connection for WhatsApp
  const { isConnected } = useCrossMessagingSocket({
    channel: "whatsapp",
    autoConnect: true,
    enableNotifications: true,
  });

  // Fetch WhatsApp messages
  const { data: messagesData, isLoading: messagesLoading } =
    useWhatsAppMessagesQuery();

  // Send message mutation
  const { mutateAsync: sendMessage, isPending: isSending } =
    useSendWhatsAppMessageMutation({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["whatsapp-messages"] });
      },
      onError: (error) => {
        if (error instanceof AxiosError && error.response?.data?.message) {
          toast.error(error.response.data.message);
        } else {
          toast.error("Failed to send message. Please try again.");
        }
      },
    });

  // Upload media mutation
  const { mutateAsync: uploadMedia } = useUploadWhatsAppMediaMutation({
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Failed to upload media. Please try again.");
      }
      setIsUploadingMedia(false);
    },
  });

  // Send media message mutation
  const { mutateAsync: sendMediaMessage, isPending: isSendingMedia } =
    useSendWhatsAppMediaMessageMutation({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["whatsapp-messages"] });
        setSelectedFile(null);
        setMediaPreview(null);
        setIsUploadingMedia(false);
        toast.success("Media message sent!");
      },
      onError: (error) => {
        if (error instanceof AxiosError && error.response?.data?.message) {
          toast.error(error.response.data.message);
        } else {
          toast.error("Failed to send media message. Please try again.");
        }
        setIsUploadingMedia(false);
      },
    });

  // Your WhatsApp Business phone number
  const currentUserPhone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";

  // Transform messages into conversations
  const conversations = useMemo<Conversation[]>(() => {
    if (!messagesData?.messages) return [];

    const conversationMap = new Map<
      string,
      { messages: CrossMessage[]; lastMessage: CrossMessage }
    >();

    messagesData.messages.forEach((msg) => {
      const otherParty = msg.from === currentUserPhone ? msg.to : msg.from;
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
      ([phoneNumber, { messages, lastMessage }]) => {
        const unreadCount = messages.filter(
          (m) => m.from !== currentUserPhone && m.labels?.includes("pending")
        ).length;

        return {
          id: phoneNumber,
          name: phoneNumber,
          phoneNumber,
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
  }, [messagesData?.messages, currentUserPhone]);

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
        // Convert timestamp to number if it's a string
        const timestampNum =
          typeof msg.timestamp === "string"
            ? new Date(msg.timestamp).getTime()
            : typeof msg.timestamp === "number"
            ? msg.timestamp
            : 0;

        return {
          id: msg._id,
          type:
            msg.from === currentUserPhone
              ? ("sent" as const)
              : ("received" as const),
          content: msg.content,
          time: timestampNum
            ? new Date(timestampNum).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          timestamp: timestampNum, // Store original timestamp for sorting
          status: msg.labels?.[0],
          messageType: msg.messageType,
          mediaId: msg.mediaId,
        };
      })
      .sort((a, b) => {
        // Sort by timestamp (ascending: oldest first, newest last)
        return (a.timestamp || 0) - (b.timestamp || 0);
      });
  }, [messagesData?.messages, selectedConversationId, currentUserPhone]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop =
        messagesContainerRef.current.scrollHeight;
    }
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

  // Helper to determine media type from file
  const getMediaType = (
    file: File
  ): "image" | "video" | "audio" | "document" => {
    if (file.type.startsWith("image/")) return "image";
    if (file.type.startsWith("video/")) return "video";
    if (file.type.startsWith("audio/")) return "audio";
    return "document";
  };

  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size based on type
    const mediaType = getMediaType(file);
    const maxSizes = {
      image: 5 * 1024 * 1024, // 5 MB
      video: 16 * 1024 * 1024, // 16 MB
      audio: 16 * 1024 * 1024, // 16 MB
      document: 100 * 1024 * 1024, // 100 MB
    };

    if (file.size > maxSizes[mediaType]) {
      toast.error(
        `File size exceeds maximum allowed size for ${mediaType} (${
          maxSizes[mediaType] / 1024 / 1024
        } MB)`
      );
      return;
    }

    setSelectedFile(file);

    // Create preview for images
    if (mediaType === "image") {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setMediaPreview(null);
    }

    // Reset input
    if (e.target) {
      e.target.value = "";
    }
  };

  const handleSendMessage = async () => {
    if (!selectedConversation?.phoneNumber) return;

    // If we have a file, upload it first, then send media message
    if (selectedFile) {
      setIsUploadingMedia(true);
      try {
        const mediaType = getMediaType(selectedFile);
        const uploadResult = await uploadMedia({
          file: selectedFile,
          mediaType,
        });

        await sendMediaMessage({
          channel: "whatsapp",
          from: currentUserPhone,
          to: selectedConversation.phoneNumber,
          mediaId: uploadResult.mediaId,
          mediaType,
          caption: ` ${user?.name}: \n ${messageInput.trim()}` || undefined,
          filename: mediaType === "document" ? selectedFile.name : undefined,
        });

        setMessageInput("");
      } catch {
        // Error handled by mutations
      }
      return;
    }

    // Regular text message
    if (!messageInput.trim()) return;

    try {
      await sendMessage({
        from: currentUserPhone,
        to: selectedConversation.phoneNumber,
        content: ` ${user?.name}: \n ${messageInput.trim()}`,
        labels: ["pending"],
      });
      setMessageInput("");
      toast.success("Message sent!");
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
    setNewChatPhone("");
    setNewChatMessage("");
    setShowNewChatDialog(true);
  };

  const handleSendNewChat = async () => {
    if (!newChatPhone.trim() || !newChatMessage.trim()) {
      toast.error("Please enter both phone number and message");
      return;
    }

    const phoneRegex = /^\+?[1-9]\d{7,14}$/;
    const cleanPhone = newChatPhone.replace(/[\s-()]/g, "");

    if (!phoneRegex.test(cleanPhone)) {
      toast.error(
        "Please enter a valid phone number with country code (e.g., +2348098765432)"
      );
      return;
    }

    try {
      await sendMessage({
        from: currentUserPhone,
        to: cleanPhone,
        content: newChatMessage.trim(),
        labels: ["pending"],
      });

      toast.success("Message sent!");
      setShowNewChatDialog(false);
      setSelectedConversationId(cleanPhone);
      setShowMobileChat(true);
    } catch {
      // Error handled by mutation
    }
  };

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "+";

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
      default:
        return null;
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessageInput((prev) => prev + emoji);
  };

  const handleRemoveMedia = () => {
    setSelectedFile(null);
    if (mediaPreview) {
      URL.revokeObjectURL(mediaPreview);
    }
    setMediaPreview(null);
  };

  return (
    <>
      {/* Main container - fixed height, no scroll */}
      <div className="flex h-[calc(100vh-4rem)] bg-background">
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
            {isConnected ? "● WhatsApp Connected" : "○ Disconnected"}
          </div>
        )}

        {/* ==================== LEFT SIDEBAR - Conversations ==================== */}
        <aside
          className={cn(
            "sticky top-16 w-full lg:w-80 flex-shrink-0 flex flex-col bg-card border-r border-border",
            showMobileChat ? "hidden lg:flex" : "flex"
          )}
        >
          {/* Sidebar Header - Fixed */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Icon icon="logos:whatsapp-icon" className="h-6 w-6" />
                <h2 className="text-xl font-semibold text-foreground">
                  Messages
                </h2>
                <Badge variant="secondary" className="rounded-full">
                  {conversations.length}
                </Badge>
              </div>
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

          {/* Conversations List - Scrollable */}
          <div className="flex-1 overflow-y-auto">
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
                      selectedConversationId === conv.id && "bg-green-500/10"
                    )}
                  >
                    <Avatar className="h-12 w-12 flex-shrink-0">
                      <AvatarFallback
                        style={{ backgroundColor: WHATSAPP_DARK }}
                        className="text-white"
                      >
                        {getInitials(conv.name)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <h3 className="font-semibold text-sm text-foreground truncate">
                          {conv.name}
                        </h3>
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
                            style={{ backgroundColor: WHATSAPP_GREEN }}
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
          </div>
        </aside>

        {/* ==================== RIGHT SIDE - Chat Area ==================== */}
        <main
          className={cn(
            "flex-1 flex flex-col min-w-0",
            !showMobileChat && "hidden lg:flex"
          )}
          style={{ backgroundColor: `${WHATSAPP_DARK}15` }}
        >
          {!selectedConversation ? (
            /* Empty state */
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-4">
                <Icon
                  icon="logos:whatsapp-icon"
                  className="h-20 w-20 mx-auto opacity-30"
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
                      style={{ backgroundColor: WHATSAPP_DARK }}
                      className="text-white"
                    >
                      {getInitials(selectedConversation.name)}
                    </AvatarFallback>
                  </Avatar>

                  <div>
                    <h3 className="font-semibold text-foreground">
                      {selectedConversation.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">Online</p>
                  </div>
                </div>

                {/* <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon">
                    <Icon icon="mage:phone" className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Icon icon="mage:video" className="h-5 w-5" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Icon icon="mage:dots-vertical" className="h-5 w-5" />
                  </Button>
                </div> */}
              </header>

              {/* Messages Area - This is the ONLY scrollable part */}
              <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto p-4"
              >
                <div className="space-y-4 max-w-3xl mx-auto">
                  {/* Date separator */}
                  <div className="flex justify-center sticky top-0 z-10">
                    <Badge
                      variant="secondary"
                      className="rounded-full px-3 py-1 text-xs shadow-sm"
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
                        No messages yet. Start the conversation!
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
                              style={{ backgroundColor: WHATSAPP_DARK }}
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
                          <MessageWithMedia message={msg} type={msg.type} />

                          <div
                            className={cn(
                              "flex items-center gap-1 text-xs text-muted-foreground",
                              msg.type === "sent"
                                ? "justify-end"
                                : "justify-start"
                            )}
                          >
                            <span>{msg.time}</span>
                            {msg.type === "sent" && getStatusIcon(msg.status)}
                            {msg.type === "sent" && (
                              <span className="ml-1">Sent</span>
                            )}
                          </div>
                        </div>

                        {msg.type === "sent" && (
                          <Avatar className="h-8 w-8 flex-shrink-0">
                            <AvatarFallback
                              style={{ backgroundColor: WHATSAPP_GREEN }}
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
                      <div className="bg-[#25D366] text-white rounded-2xl rounded-br-md px-4 py-3">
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
              </div>

              {/* Input Area - Fixed at bottom */}
              <div className="bg-card border-t border-border p-4 flex-shrink-0">
                {/* Media Preview */}
                {selectedFile && mediaPreview && (
                  <div className="mb-3 max-w-3xl mx-auto relative">
                    <div className="relative inline-block">
                      <img
                        src={mediaPreview}
                        alt="Preview"
                        className="max-w-xs max-h-48 rounded-lg object-cover"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveMedia}
                        className="absolute top-2 right-2 p-1 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
                      >
                        <Icon
                          icon="mage:close"
                          className="h-4 w-4 text-white"
                        />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {selectedFile.name} (
                      {(selectedFile.size / 1024).toFixed(1)} KB)
                    </p>
                  </div>
                )}
                {selectedFile && !mediaPreview && (
                  <div className="mb-3 max-w-3xl mx-auto flex items-center gap-2 p-2 bg-muted rounded-lg">
                    <Icon
                      icon="mage:file"
                      className="h-5 w-5 text-muted-foreground"
                    />
                    <span className="text-sm text-foreground flex-1">
                      {selectedFile.name} (
                      {(selectedFile.size / 1024).toFixed(1)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveMedia}
                      className="p-1 rounded-full hover:bg-muted-foreground/20 transition-colors"
                    >
                      <Icon
                        icon="mage:close"
                        className="h-4 w-4 text-muted-foreground"
                      />
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-3 max-w-3xl mx-auto">
                  <div className="flex-1 relative">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-muted transition-colors"
                    >
                      <Icon
                        icon="clarity:paperclip-line"
                        className="h-5 w-5"
                        style={{ color: WHATSAPP_GREEN }}
                      />
                    </button>
                    <textarea
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Send a message..."
                      rows={1}
                      className={cn(
                        "w-full min-h-[52px] max-h-32 py-3.5 pl-12 pr-4 rounded-2xl resize-none",
                        "bg-muted/50 border border-border",
                        "text-foreground placeholder:text-muted-foreground",
                        "focus:outline-none focus:ring-2 focus:ring-green-500/40 focus:border-transparent"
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
                        icon="mage:microphone"
                        className="h-5 w-5"
                        style={{ color: WHATSAPP_GREEN }}
                      />
                    </button>
                    <Button
                      size="sm"
                      onClick={handleSendMessage}
                      disabled={
                        isSending ||
                        isSendingMedia ||
                        isUploadingMedia ||
                        (!messageInput.trim() && !selectedFile)
                      }
                      className="rounded-full px-4 gap-1.5 text-white"
                      style={{ backgroundColor: WHATSAPP_GREEN }}
                    >
                      {isSendingMedia || isUploadingMedia ? (
                        <>
                          <Icon
                            icon="mage:loader"
                            className="h-4 w-4 animate-spin"
                          />
                          Sending...
                        </>
                      ) : (
                        <>
                          Send
                          <Icon icon="mage:send" className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* ==================== New Chat Dialog ==================== */}
      <Dialog open={showNewChatDialog} onOpenChange={setShowNewChatDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Icon icon="logos:whatsapp-icon" className="h-6 w-6" />
              Start New WhatsApp Chat
            </DialogTitle>
            <DialogDescription>
              Enter the recipient&apos;s phone number with country code and your
              message.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Requirements Info */}
            <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-3">
              <h4 className="text-sm font-medium text-green-800 dark:text-green-300 mb-2">
                WhatsApp Requirements:
              </h4>
              <ul className="text-xs text-green-700 dark:text-green-400 space-y-1">
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  <span>
                    <code className="bg-green-100 dark:bg-green-900 px-1 rounded">
                      from
                    </code>
                    : Your WhatsApp Business phone number
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-500">•</span>
                  <span>
                    <code className="bg-green-100 dark:bg-green-900 px-1 rounded">
                      to
                    </code>
                    : Recipient&apos;s phone number with country code
                  </span>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="+2348098765432"
                value={newChatPhone}
                onChange={(e) => setNewChatPhone(e.target.value)}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Include country code (e.g., +234 for Nigeria)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder="Type your message..."
                value={newChatMessage}
                onChange={(e) => setNewChatMessage(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowNewChatDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendNewChat}
              disabled={
                isSending || !newChatPhone.trim() || !newChatMessage.trim()
              }
              style={{ backgroundColor: WHATSAPP_GREEN }}
              className="text-white"
            >
              {isSending ? (
                <>
                  <Icon
                    icon="mage:loader"
                    className="h-4 w-4 mr-2 animate-spin"
                  />
                  Sending...
                </>
              ) : (
                <>
                  <Icon icon="mage:send" className="h-4 w-4 mr-2" />
                  Send Message
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
