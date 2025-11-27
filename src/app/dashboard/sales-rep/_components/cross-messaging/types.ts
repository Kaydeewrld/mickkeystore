import { MessageChannel, MessageLabel, CrossMessage } from "@/api/crossMessagingApi";

export interface CrossConversation {
  id: string;
  name: string;
  username?: string;
  lastMessage: string;
  time: string;
  avatar?: string;
  isVerified?: boolean;
  unreadCount: number;
  channel: MessageChannel;
  phoneNumber?: string; // For WhatsApp
}

export interface CrossChatMessage {
  id: string;
  type: "sent" | "received";
  content: string;
  time: string;
  status?: MessageLabel;
  avatar?: string;
  attachments?: {
    type: "image" | "video" | "audio" | "file";
    url: string;
    fileName?: string;
    duration?: string; // For audio/video
  }[];
  reactions?: string[]; // Emoji reactions (Instagram)
}

export interface CrossMessagingConfig {
  channel: MessageChannel;
  primaryColor: string;
  secondaryColor: string;
  platformName: string;
  platformIcon: string;
  showCallButton?: boolean;
  showProfileButton?: boolean;
}

// Transform API CrossMessage to CrossChatMessage
export const transformCrossMessage = (
  msg: CrossMessage,
  currentUserPhone: string
): CrossChatMessage => ({
  id: msg._id,
  type: msg.from === currentUserPhone ? "sent" : "received",
  content: msg.content,
  time: msg.timestamp || new Date().toLocaleTimeString(),
  status: msg.labels?.[0],
});

// Group messages by conversation (by phone number for WhatsApp, by username for Instagram)
export const groupMessagesByConversation = (
  messages: CrossMessage[],
  channel: MessageChannel
): Map<string, CrossMessage[]> => {
  const grouped = new Map<string, CrossMessage[]>();

  messages.forEach((msg) => {
    const key = channel === "whatsapp" ? msg.to : msg.to;
    const existing = grouped.get(key) || [];
    grouped.set(key, [...existing, msg]);
  });

  return grouped;
};

