"use client";

import { formatDistanceToNow } from "date-fns";
import { type ChatResponse } from "@/api/messagingApi";

export type ChatData = ChatResponse["data"];

export const formatChatTime = (dateString?: string) => {
  if (!dateString) return "";
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch {
    return "";
  }
};

export const getChatDisplayName = (chat?: ChatData) => {
  if (!chat) return "Untitled Chat";
  if (chat.participants && chat.participants.length > 1) {
    const otherParticipant = chat.participants[1];
    if (otherParticipant?.user?.name) {
      return otherParticipant.user.name;
    }
  }
  return chat.description || "Untitled Chat";
};

export const getChatInitials = (chat?: ChatData) => {
  const name = getChatDisplayName(chat);
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

export const getChatAvatar = () => null;


