"use client";

import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import {
  useWhatsAppMessagesQuery,
  useSendWhatsAppMessageMutation,
  CrossMessage,
} from "@/api/crossMessagingApi";
import {
  ConversationList,
  ChatArea,
  CrossConversation,
  CrossChatMessage,
  CrossMessagingConfig,
} from "../_components/cross-messaging";
import { useAuth } from "@/hooks/useAuth";

// WhatsApp configuration
const whatsappConfig: CrossMessagingConfig = {
  channel: "whatsapp",
  primaryColor: "#25D366",
  secondaryColor: "#128C7E",
  platformName: "WhatsApp",
  platformIcon: "logos:whatsapp-icon",
  showCallButton: true,
  showProfileButton: true,
};

export default function WhatsAppPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [showChat, setShowChat] = useState(false);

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

  // Get current user's identifier (using email as fallback since phone may not be in User type)
  const currentUserPhone = user?.email || user?._id || "";

  // Transform messages into conversations
  const conversations = useMemo<CrossConversation[]>(() => {
    if (!messagesData?.messages) return [];

    // Group messages by contact (the other party in the conversation)
    const conversationMap = new Map<
      string,
      { messages: CrossMessage[]; lastMessage: CrossMessage }
    >();

    messagesData.messages.forEach((msg) => {
      // Determine the other party's phone number
      const otherParty = msg.from === currentUserPhone ? msg.to : msg.from;

      const existing = conversationMap.get(otherParty);
      if (existing) {
        existing.messages.push(msg);
        // Update last message if this one is newer
        if (
          new Date(msg.timestamp || 0) >
          new Date(existing.lastMessage.timestamp || 0)
        ) {
          existing.lastMessage = msg;
        }
      } else {
        conversationMap.set(otherParty, {
          messages: [msg],
          lastMessage: msg,
        });
      }
    });

    // Convert to CrossConversation array
    return Array.from(conversationMap.entries()).map(
      ([phoneNumber, { messages, lastMessage }]) => {
        const unreadCount = messages.filter(
          (m) => m.from !== currentUserPhone && m.labels?.includes("pending")
        ).length;

        return {
          id: phoneNumber,
          name: phoneNumber, // You could enhance this with a contact lookup
          phoneNumber,
          lastMessage: lastMessage.content,
          time: lastMessage.timestamp
            ? new Date(lastMessage.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          unreadCount,
          channel: "whatsapp" as const,
        };
      }
    );
  }, [messagesData?.messages, currentUserPhone]);

  // Get selected conversation
  const selectedConversation = conversations.find(
    (c) => c.id === selectedConversationId
  );

  // Get messages for selected conversation
  const chatMessages = useMemo<CrossChatMessage[]>(() => {
    if (!messagesData?.messages || !selectedConversationId) return [];

    return messagesData.messages
      .filter(
        (msg) =>
          msg.from === selectedConversationId ||
          msg.to === selectedConversationId
      )
      .map((msg) => ({
        id: msg._id,
        type:
          msg.from === currentUserPhone
            ? ("sent" as const)
            : ("received" as const),
        content: msg.content,
        time: msg.timestamp
          ? new Date(msg.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "",
        status: msg.labels?.[0],
      }))
      .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  }, [messagesData?.messages, selectedConversationId, currentUserPhone]);

  const handleSelectConversation = (conversation: CrossConversation) => {
    setSelectedConversationId(conversation.id);
    setShowChat(true);
  };

  const handleSendMessage = async (content: string) => {
    if (!selectedConversation?.phoneNumber || !currentUserPhone) {
      toast.error("Unable to send message. Missing phone number.");
      return;
    }

    try {
      await sendMessage({
        from: currentUserPhone,
        to: selectedConversation.phoneNumber,
        content,
        labels: ["pending"],
      });
      toast.success("Message sent!");
    } catch {
      // Error handled by mutation
    }
  };

  const handleBack = () => {
    setShowChat(false);
  };

  const handleNewChat = () => {
    // You could implement a dialog to start a new conversation
    toast.info("New chat feature coming soon!");
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-background overflow-hidden">
      {/* Conversations List - Hidden on mobile when chat is open */}
      <div
        className={`${
          showChat ? "hidden" : "flex"
        } lg:flex w-full lg:w-80 flex-shrink-0`}
      >
        <ConversationList
          conversations={conversations}
          selectedConversationId={selectedConversationId}
          onSelectConversation={handleSelectConversation}
          isLoading={messagesLoading}
          config={whatsappConfig}
          onNewChat={handleNewChat}
        />
      </div>

      {/* Chat Area - Hidden on mobile when conversation list is shown */}
      <div className={`${showChat ? "flex" : "hidden"} lg:flex flex-1 min-w-0`}>
        <ChatArea
          conversation={selectedConversation || null}
          messages={chatMessages}
          isLoading={messagesLoading}
          isSending={isSending}
          config={whatsappConfig}
          onSendMessage={handleSendMessage}
          onBack={handleBack}
          showMobileBack={true}
          onCall={() => toast.info("Call feature coming soon!")}
          onViewProfile={() => toast.info("View profile feature coming soon!")}
        />
      </div>
    </div>
  );
}
