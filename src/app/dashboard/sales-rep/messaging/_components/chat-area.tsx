"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import {
  type ChatResponse,
  type MessageResponse,
  useChatMessagesQuery,
  useSendMessageMutation,
  useEditMessageMutation,
  useDeleteMessageMutation,
  useUpdateChatMutation,
  useDeleteChatMutation,
  useCreateDirectChatMutation,
} from "@/api/messagingApi";
import { useMessagingStore } from "@/stores/messaging-store";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  getChatAvatar,
  getChatDisplayName,
  getChatInitials,
  formatChatTime,
} from "./chat-helpers";
import { useEmployees } from "@/app/dashboard/super-admin/hooks/useEmployees";
import socketService from "@/services/socket.service";
import { EmojiPickerComponent } from "@/components/ui/emoji-picker";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import { uploadFile, uploadFiles, type UploadedFile } from "@/utils/uploadFile";

interface TypingUser {
  chatId: string;
  user: {
    _id: string;
    email: string;
    name?: string;
  };
}

interface ChatAreaProps {
  selectedChat?: ChatResponse["data"];
  typingUsers?: TypingUser[];
  isUserOnline?: (userId: string) => boolean;
}

// Helper to determine if file is an image
const isImageFile = (fileType: string) =>
  fileType.startsWith("image/") ||
  ["jpg", "jpeg", "png", "gif", "webp"].includes(fileType.toLowerCase());

// Helper to determine if file is a video
const isVideoFile = (fileType: string) =>
  fileType.startsWith("video/") ||
  ["mp4", "webm", "ogg", "mov"].includes(fileType.toLowerCase());

// Helper to determine if file is audio
const isAudioFile = (fileType: string) =>
  fileType.startsWith("audio/") ||
  ["mp3", "wav", "ogg", "m4a"].includes(fileType.toLowerCase());

export default function ChatArea({
  selectedChat,
  typingUsers = [],
  isUserOnline,
}: ChatAreaProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { setShowSidebar, setShowRightPanel, setSelectedChatId } =
    useMessagingStore();

  const [messageInput, setMessageInput] = useState("");
  const [isEditChatOpen, setIsEditChatOpen] = useState(false);
  const [chatName, setChatName] = useState(selectedChat?.name || "");
  const [chatDescription, setChatDescription] = useState(
    selectedChat?.description || ""
  );
  const [editingMessage, setEditingMessage] = useState<MessageResponse | null>(
    null
  );
  const [editingContent, setEditingContent] = useState("");
  const [messageToDelete, setMessageToDelete] =
    useState<MessageResponse | null>(null);
  const [confirmDeleteChat, setConfirmDeleteChat] = useState(false);

  // Reply state
  const [replyingTo, setReplyingTo] = useState<MessageResponse | null>(null);

  // Forward dialog state
  const [forwardMessage, setForwardMessage] = useState<MessageResponse | null>(
    null
  );
  const [forwardSearch, setForwardSearch] = useState("");
  const [selectedForwardUsers, setSelectedForwardUsers] = useState<string[]>(
    []
  );

  // Mention picker state
  const [mentionPickerOpen, setMentionPickerOpen] = useState(false);
  const [mentionSearch, setMentionSearch] = useState("");

  // Attachment state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadedAttachments, setUploadedAttachments] = useState<
    UploadedFile[]
  >([]);
  const [isUploading, setIsUploading] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{
    url: string;
    type: "image" | "video";
    fileName: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Voice recording - get from Zustand store
  const {
    audioBlob: storeAudioBlob,
    audioUrl: storeAudioUrl,
    setAudioBlob: setStoreAudioBlob,
    setAudioUrl: setStoreAudioUrl,
    clearAudioRecording,
  } = useMessagingStore();

  // Voice recording hook (for recording state and controls)
  const {
    isRecording,
    audioBlob: hookAudioBlob,
    audioUrl: hookAudioUrl,
    startRecording,
    stopRecording,
    cancelRecording,
    discardRecording,
    duration,
  } = useVoiceRecording();

  // Sync hook state to Zustand store
  useEffect(() => {
    if (hookAudioBlob !== storeAudioBlob) {
      setStoreAudioBlob(hookAudioBlob);
    }
  }, [hookAudioBlob, storeAudioBlob, setStoreAudioBlob]);

  useEffect(() => {
    if (hookAudioUrl !== storeAudioUrl) {
      setStoreAudioUrl(hookAudioUrl);
    }
  }, [hookAudioUrl, storeAudioUrl, setStoreAudioUrl]);

  // Use store values for UI
  const audioBlob = storeAudioBlob;
  const audioUrl = storeAudioUrl;

  // Voice recording state
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const prevChatIdRef = useRef<string | undefined>(selectedChat?._id);

  // Long press state for mobile
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [contextMenuMessage, setContextMenuMessage] =
    useState<MessageResponse | null>(null);
  const [showMobileContextMenu, setShowMobileContextMenu] = useState(false);

  const { employees, loading: employeesLoading } = useEmployees({ limit: 100 });

  // Typing indicator state and debounce
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    setMessageInput("");
    setChatName(selectedChat?.name || "");
    setChatDescription(selectedChat?.description || "");
    setReplyingTo(null);

    // Clean up voice recording when switching chats
    // Only clear if we're actually switching to a different chat
    const currentChatId = selectedChat?._id;
    if (prevChatIdRef.current && prevChatIdRef.current !== currentChatId) {
      clearAudioRecording();
      cancelRecording();
    }
    prevChatIdRef.current = currentChatId;

    // Clean up typing when switching chats
    if (isTypingRef.current && selectedChat?._id) {
      socketService.stopTyping(selectedChat._id);
      isTypingRef.current = false;
    }
  }, [selectedChat, clearAudioRecording, cancelRecording]);

  // Cleanup typing indicator on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (selectedChat?._id && isTypingRef.current) {
        socketService.stopTyping(selectedChat._id);
      }
    };
  }, [selectedChat?._id]);

  // Handle typing indicator
  const handleTypingChange = useCallback(
    (value: string) => {
      setMessageInput(value);

      if (!selectedChat?._id) return;

      // Start typing if not already
      if (!isTypingRef.current && value.trim()) {
        socketService.startTyping(selectedChat._id);
        isTypingRef.current = true;
      }

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Set timeout to stop typing after 2 seconds of no input
      typingTimeoutRef.current = setTimeout(() => {
        if (selectedChat?._id && isTypingRef.current) {
          socketService.stopTyping(selectedChat._id);
          isTypingRef.current = false;
        }
      }, 2000);
    },
    [selectedChat?._id]
  );

  const messageQueryParams = useMemo(() => ({ page: 1, limit: 100 }), []);
  const chatId = selectedChat?._id ?? "";

  const { data: messagesData, isLoading: messagesLoading } =
    useChatMessagesQuery(chatId, messageQueryParams, {
      enabled: Boolean(selectedChat),
    });

  const messages = useMemo(
    () => messagesData?.data?.messages ?? [],
    [messagesData?.data?.messages]
  );

  // Calculate unread count for current user
  const currentUserUnreadCount = useMemo(() => {
    if (!selectedChat || !user?._id) return 0;
    const participant = selectedChat.participants?.find(
      (p) => p?.user?._id === user?._id
    );
    return participant?.unreadCount || 0;
  }, [selectedChat, user?._id]);

  const getInitials = (value?: string) =>
    value
      ? value
          .split(" ")
          .map((part) => part[0])
          .join("")
          .toUpperCase()
          .slice(0, 2)
      : "MS";

  const getSenderDetails = (message: MessageResponse) => {
    if (message.sender && typeof message.sender === "object") {
      return {
        id: message.sender?._id,
        name: message.sender?.name || message.sender?.email || "Member",
      };
    }

    if (typeof message.sender === "string") {
      return { id: message.sender, name: message.sender };
    }

    if (message.senderId) {
      return { id: message.senderId, name: message.senderId };
    }

    return { id: undefined, name: "Member" };
  };

  const getMessageText = (message: MessageResponse) => {
    if (typeof message.content === "string") return message.content;
    if (message.content && typeof message.content === "object") {
      if (
        "text" in message.content &&
        typeof message.content.text === "string"
      ) {
        return message.content.text;
      }
      try {
        return JSON.stringify(message.content);
      } catch {
        return "Unsupported message type";
      }
    }
    return "";
  };

  const { mutateAsync: sendMessage, isPending: sendingMessage } =
    useSendMessageMutation();
  const { mutateAsync: editMessage, isPending: editingMessagePending } =
    useEditMessageMutation();
  const { mutateAsync: deleteMessage, isPending: deletingMessage } =
    useDeleteMessageMutation();
  const { mutateAsync: updateChat, isPending: updatingChat } =
    useUpdateChatMutation();
  const { mutateAsync: deleteChat, isPending: deletingChat } =
    useDeleteChatMutation();
  const { mutateAsync: createDirectChat, isPending: creatingForwardChat } =
    useCreateDirectChatMutation();

  const invalidateChatQueries = () => {
    if (selectedChat?._id) {
      queryClient.invalidateQueries({
        queryKey: ["chat-messages", selectedChat._id, messageQueryParams],
      });
    }
    queryClient.invalidateQueries({ queryKey: ["chats"] });
  };

  const handleSendMessage = async () => {
    if (
      !selectedChat ||
      (!messageInput.trim() &&
        selectedFiles.length === 0 &&
        uploadedAttachments.length === 0 &&
        !audioBlob)
    )
      return;

    try {
      setIsUploading(true);
      let attachments: UploadedFile[] = [...uploadedAttachments];

      // Upload files via UploadThing if there are selected files
      if (selectedFiles.length > 0) {
        try {
          const uploaded = await uploadFiles(selectedFiles);
          attachments = [...attachments, ...uploaded];
        } catch (uploadError) {
          console.error("Error uploading files:", uploadError);
          toast.error(
            uploadError instanceof Error
              ? uploadError.message
              : "Failed to upload files. Please try again."
          );
          setIsUploading(false);
          return;
        }
      }

      // Upload voice recording if present
      if (audioBlob) {
        try {
          // Ensure blob is valid
          if (audioBlob.size === 0) {
            throw new Error("Audio recording is empty");
          }

          // Read blob as arrayBuffer to ensure data is fully loaded
          const arrayBuffer = await audioBlob.arrayBuffer();

          if (arrayBuffer.byteLength === 0) {
            throw new Error("Audio recording data is empty");
          }

          // Convert blob to File with proper extension
          const extension = audioBlob.type.includes("webm")
            ? "webm"
            : audioBlob.type.includes("mp4") || audioBlob.type.includes("m4a")
            ? "m4a"
            : "ogg";

          const audioFile = new File(
            [arrayBuffer],
            `voice-message-${Date.now()}.${extension}`,
            {
              type: audioBlob.type || "audio/webm",
              lastModified: Date.now(),
            }
          );

          // Verify the file was created correctly
          if (audioFile.size === 0) {
            throw new Error("Failed to create audio file - file size is 0");
          }

          const uploadedAudio = await uploadFile(audioFile);
          attachments.push(uploadedAudio);
        } catch (uploadError) {
          console.error("Error uploading voice message:", uploadError);
          toast.error("Failed to upload voice message. Please try again.");
          setIsUploading(false);
          return;
        }
      }

      // Determine message type based on attachments
      let messageType: "text" | "image" | "file" | "video" | "audio" = "text";
      if (attachments.length > 0) {
        const firstAttachment = attachments[0];
        if (isImageFile(firstAttachment.fileType)) {
          messageType = "image";
        } else if (isVideoFile(firstAttachment.fileType)) {
          messageType = "video";
        } else if (isAudioFile(firstAttachment.fileType) || audioBlob) {
          messageType = "audio";
        } else {
          messageType = "file";
        }
      }

      await sendMessage({
        chatId: selectedChat._id,
        content:
          messageInput.trim() || (attachments.length > 0 ? "Attachment" : ""),
        messageType,
        replyTo: replyingTo?._id,
        attachments: attachments.length > 0 ? attachments : undefined,
      });

      // Clean up
      setMessageInput("");
      setSelectedFiles([]);
      setUploadedAttachments([]);
      setReplyingTo(null);
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      if (audioBlob) {
        cancelRecording();
      }
      invalidateChatQueries();

      // Stop typing indicator after sending
      socketService.stopTyping(selectedChat._id);
    } catch (error) {
      if (error instanceof AxiosError) {
        const errorMessage =
          error.response?.data?.error ||
          error.response?.data?.message ||
          "Unable to send message. Please try again.";
        toast.error(errorMessage);
      } else {
        toast.error("Unable to send message. Please try again.");
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newFiles = Array.from(files);
    setSelectedFiles((prev) => [...prev, ...newFiles]);

    // Reset input
    e.target.value = "";
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMediaClick = (
    url: string,
    fileType: string,
    fileName: string
  ) => {
    if (isImageFile(fileType)) {
      setPreviewMedia({ url, type: "image", fileName });
    }
  };

  // Handle emoji selection
  const handleEmojiSelect = (emoji: string) => {
    setMessageInput((prev) => prev + emoji);
  };

  // Get participants for mention (exclude current user, only for group chats)
  const mentionableParticipants = useMemo(() => {
    if (!selectedChat || selectedChat.chatType !== "group" || !user?._id) {
      return [];
    }
    return selectedChat.participants.filter(
      (p) => p?.user?._id && p?.user?._id !== user?._id && p.isActive
    );
  }, [selectedChat, user?._id]);

  // Filter participants by search query
  const filteredMentionableParticipants = useMemo(() => {
    if (!mentionSearch.trim()) return mentionableParticipants;
    const query = mentionSearch.toLowerCase();
    return mentionableParticipants.filter(
      (p) =>
        p?.user?.name?.toLowerCase().includes(query) ||
        p?.user?.firstName?.toLowerCase().includes(query) ||
        p?.user?.lastName?.toLowerCase().includes(query)
    );
  }, [mentionableParticipants, mentionSearch]);

  // Handle mention selection
  const handleMentionSelect = (
    participant: (typeof mentionableParticipants)[0]
  ) => {
    const userName =
      participant?.user?.name ||
      `${participant?.user?.firstName || ""} ${
        participant?.user?.lastName || ""
      }`.trim() ||
      "User";
    const mentionText = `@${userName} `;
    setMessageInput((prev) => prev + mentionText);
    setMentionPickerOpen(false);
    setMentionSearch("");
    // Focus back on textarea
    setTimeout(() => {
      textareaRef.current?.focus();
    }, 0);
  };

  // Handle voice recording
  const handleStartRecording = async () => {
    try {
      await startRecording();
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Failed to start recording. Please try again.");
      }
    }
  };

  const handleStopRecording = () => {
    stopRecording();
  };

  const handleCancelRecording = () => {
    cancelRecording();
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
  };

  const handleSendVoiceMessage = async () => {
    if (!audioBlob || !selectedChat) {
      return;
    }

    try {
      setIsProcessingVoice(true);

      // Ensure blob is valid
      if (audioBlob.size === 0) {
        throw new Error("Audio recording is empty");
      }

      // Read blob as arrayBuffer to ensure data is fully loaded
      const arrayBuffer = await audioBlob.arrayBuffer();

      if (arrayBuffer.byteLength === 0) {
        throw new Error("Audio recording data is empty");
      }

      // Convert blob to File with proper extension
      const extension = audioBlob.type.includes("webm")
        ? "webm"
        : audioBlob.type.includes("mp4") || audioBlob.type.includes("m4a")
        ? "m4a"
        : "ogg";

      const audioFile = new File(
        [arrayBuffer],
        `voice-message-${Date.now()}.${extension}`,
        {
          type: audioBlob.type || "audio/webm",
          lastModified: Date.now(),
        }
      );

      // Verify the file was created correctly
      if (audioFile.size === 0) {
        throw new Error("Failed to create audio file - file size is 0");
      }

      const uploadedAudio = await uploadFile(audioFile);

      await sendMessage({
        chatId: selectedChat._id,
        content: "Voice message",
        messageType: "audio",
        replyTo: replyingTo?._id,
        attachments: [uploadedAudio],
      });

      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      cancelRecording();
      setReplyingTo(null);
      invalidateChatQueries();
      setIsProcessingVoice(false);

      toast.success("Voice message sent");
    } catch (error) {
      setIsProcessingVoice(false);
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Failed to send voice message. Please try again.");
      }
    }
  };

  const handleEditMessage = async () => {
    if (!editingMessage || !editingContent.trim()) return;
    try {
      await editMessage({
        messageId: editingMessage._id,
        payload: { content: editingContent.trim() },
      });
      setEditingMessage(null);
      setEditingContent("");
      invalidateChatQueries();
      toast.success("Message updated");
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Unable to update message. Please try again.");
      }
    }
  };

  const handleDeleteMessage = async () => {
    if (!messageToDelete) return;
    try {
      await deleteMessage(messageToDelete._id);
      setMessageToDelete(null);
      invalidateChatQueries();
      toast.success("Message deleted");
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Unable to delete message. Please try again.");
      }
    }
  };

  const handleUpdateChat = async () => {
    if (!selectedChat) return;
    try {
      await updateChat({
        chatId: selectedChat._id,
        payload: {
          name: chatName,
          description: chatDescription,
        },
      });
      setIsEditChatOpen(false);
      invalidateChatQueries();
      toast.success("Chat updated");
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Unable to update chat. Please try again.");
      }
    }
  };

  const handleDeleteChat = async () => {
    if (!selectedChat) return;
    try {
      await deleteChat(selectedChat._id);
      setSelectedChatId(null);
      setShowRightPanel(false);
      toast.success("Chat deleted");
      invalidateChatQueries();
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Unable to delete chat. Please try again.");
      }
    } finally {
      setConfirmDeleteChat(false);
    }
  };

  // Copy message to clipboard
  const handleCopyMessage = useCallback((message: MessageResponse) => {
    const text = getMessageText(message);
    navigator.clipboard.writeText(text).then(() => {
      toast.success("Message copied to clipboard");
    });
    setShowMobileContextMenu(false);
  }, []);

  // Reply to message
  const handleReplyMessage = useCallback((message: MessageResponse) => {
    setReplyingTo(message);
    setShowMobileContextMenu(false);
  }, []);

  // Forward message
  const handleForwardMessage = useCallback((message: MessageResponse) => {
    setForwardMessage(message);
    setSelectedForwardUsers([]);
    setForwardSearch("");
    setShowMobileContextMenu(false);
  }, []);

  // Execute forward
  const handleExecuteForward = async () => {
    if (!forwardMessage || selectedForwardUsers.length === 0) return;

    try {
      for (const userId of selectedForwardUsers) {
        // Create or get direct chat with user
        const chatResponse = await createDirectChat({ participantId: userId });
        const targetChatId = chatResponse.data._id;

        // Send the forwarded message
        await sendMessage({
          chatId: targetChatId,
          content: getMessageText(forwardMessage),
          messageType: "text",
        });
      }

      toast.success(
        `Message forwarded to ${selectedForwardUsers.length} user(s)`
      );
      setForwardMessage(null);
      setSelectedForwardUsers([]);
      invalidateChatQueries();
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Unable to forward message. Please try again.");
      }
    }
  };

  // Long press handlers for mobile
  const handleTouchStart = useCallback(
    (e: React.TouchEvent, message: MessageResponse) => {
      longPressTimerRef.current = setTimeout(() => {
        setContextMenuMessage(message);
        setShowMobileContextMenu(true);
      }, 500);
    },
    []
  );

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handleTouchMove = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  // Filter employees for forward dialog
  const filteredEmployees = useMemo(() => {
    if (!forwardSearch.trim()) return employees;
    const query = forwardSearch.toLowerCase();
    return employees.filter(
      (employee) =>
        employee.name.toLowerCase().includes(query) ||
        employee.email.toLowerCase().includes(query)
    );
  }, [employees, forwardSearch]);

  // Find the replied message
  const getReplyMessage = useCallback(
    (replyToId?: string) => {
      if (!replyToId) return null;
      return messages.find((m) => m._id === replyToId);
    },
    [messages]
  );

  if (!selectedChat) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Icon
            icon="mage:message"
            className="h-16 w-16 mx-auto text-muted-foreground opacity-50"
          />
          <h3 className="text-lg font-medium text-foreground">
            Select a chat to start messaging
          </h3>
          <p className="text-sm text-muted-foreground">
            Choose a conversation from the sidebar
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex-1 flex flex-col min-w-0 bg-background overflow-hidden">
        <header className="bg-card border-b border-border p-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setShowSidebar(true)}
            >
              <Icon icon="mage:menu" className="h-5 w-5" />
            </Button>
            <div className="relative cursor-pointer">
              <Avatar
                onClick={() => {
                  setShowSidebar(false);
                  setShowRightPanel(true);
                }}
                className="h-10 w-10 flex-shrink-0"
              >
                <AvatarImage src={getChatAvatar() || ""} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {selectedChat.chatType === "group"
                    ? selectedChat.name.slice(0, 2)
                    : getChatInitials(selectedChat)}
                </AvatarFallback>
              </Avatar>
              {currentUserUnreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-[10px] flex items-center justify-center"
                >
                  {currentUserUnreadCount > 99 ? "99+" : currentUserUnreadCount}
                </Badge>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-foreground truncate">
                  {selectedChat.chatType === "group"
                    ? selectedChat.name
                    : getChatDisplayName(selectedChat)}
                </h3>
                {currentUserUnreadCount > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {currentUserUnreadCount} new
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedChat.chatType === "group"
                  ? `${selectedChat.participants.length} members`
                  : "Online"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setShowRightPanel(true)}
            >
              <Icon icon="solar:users-group-rounded-bold" className="h-5 w-5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Icon
                    icon="fluent:more-vertical-20-regular"
                    className="h-5 w-5"
                  />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {selectedChat.chatType === "group" && (
                  <DropdownMenuItem onClick={() => setIsEditChatOpen(true)}>
                    <Icon icon="mage:edit" className="h-4 w-4 mr-2" />
                    Edit chat info
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => setConfirmDeleteChat(true)}
                >
                  <Icon icon="mage:trash" className="h-4 w-4 mr-2" />
                  Delete chat
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <ScrollArea className="flex-1 p-4 h-[calc(100vh-270px)] min-w-0">
          <div className="space-y-4 min-w-0">
            <div className="text-center text-xs text-muted-foreground py-4">
              {selectedChat.lastMessageAt
                ? `Last message ${formatChatTime(selectedChat.lastMessageAt)}`
                : "No messages yet"}
            </div>
            {messagesLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "flex items-start gap-3",
                      i % 2 === 0 ? "justify-start" : "justify-end"
                    )}
                  >
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-16 w-48 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center text-sm text-muted-foreground py-8">
                No messages yet
              </div>
            ) : (
              messages.map((message) => {
                const { id: derivedSenderId, name: senderName } =
                  getSenderDetails(message);
                const currentUserId = user?._id;
                const isOwnMessage =
                  Boolean(currentUserId) &&
                  Boolean(derivedSenderId) &&
                  currentUserId === derivedSenderId;
                const replyMessage = getReplyMessage(message.replyTo);

                return (
                  <ContextMenu key={message._id}>
                    <ContextMenuTrigger asChild>
                      <aside
                        className={cn(
                          "flex w-full select-none min-w-0",
                          isOwnMessage
                            ? "!justify-end ml-auto"
                            : "justify-start"
                        )}
                        onTouchStart={(e) => handleTouchStart(e, message)}
                        onTouchEnd={handleTouchEnd}
                        onTouchMove={handleTouchMove}
                      >
                        <div
                          className={cn(
                            "flex items-start gap-3 max-w-[70%] min-w-0"
                          )}
                        >
                          {!isOwnMessage && (
                            <Avatar className="h-8 w-8 flex-shrink-0">
                              <AvatarImage src="" alt={senderName} />
                              <AvatarFallback className="bg-muted text-foreground text-xs">
                                {getInitials(senderName)}
                              </AvatarFallback>
                            </Avatar>
                          )}
                          <div className="flex-1 min-w-0">
                            <div
                              className={cn(
                                "flex items-center gap-2 mb-1",
                                isOwnMessage && "justify-end"
                              )}
                            >
                              <span className="font-medium text-sm text-foreground truncate">
                                {isOwnMessage ? "You" : senderName}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {formatChatTime(message.createdAt)}
                              </span>
                            </div>

                            {/* Reply preview */}
                            {replyMessage && (
                              <div
                                className={cn(
                                  "mb-1 px-2 py-1 rounded border-l-2 border-primary/50 bg-muted/30 text-xs text-muted-foreground",
                                  isOwnMessage && "ml-auto"
                                )}
                              >
                                <span className="font-medium">
                                  {getSenderDetails(replyMessage).name}:
                                </span>{" "}
                                <span className="line-clamp-1">
                                  {getMessageText(replyMessage)}
                                </span>
                              </div>
                            )}

                            <div
                              className={cn(
                                "rounded-lg p-3 max-w-full sm:max-w-md min-w-0 break-words",
                                isOwnMessage
                                  ? "bg-primary/90 text-primary-foreground ml-auto"
                                  : "bg-muted/70 text-foreground"
                              )}
                              style={{
                                overflowWrap: "anywhere",
                                wordBreak: "break-word",
                              }}
                            >
                              {/* Attachments */}
                              {message.attachments &&
                                message.attachments.length > 0 && (
                                  <div className="mb-2 space-y-2">
                                    {message.attachments.map(
                                      (attachment, idx) => {
                                        if (isImageFile(attachment.fileType)) {
                                          return (
                                            <button
                                              key={idx}
                                              type="button"
                                              onClick={() =>
                                                handleMediaClick(
                                                  attachment.fileUrl,
                                                  attachment.fileType,
                                                  attachment.fileName
                                                )
                                              }
                                              className="block w-full max-w-full rounded-md overflow-hidden hover:opacity-90 transition-opacity"
                                            >
                                              <img
                                                src={attachment.fileUrl}
                                                alt={attachment.fileName}
                                                className="w-full max-w-full max-h-64 object-cover rounded-md"
                                              />
                                            </button>
                                          );
                                        }
                                        if (isVideoFile(attachment.fileType)) {
                                          return (
                                            <button
                                              key={idx}
                                              type="button"
                                              onClick={() =>
                                                handleMediaClick(
                                                  attachment.fileUrl,
                                                  attachment.fileType,
                                                  attachment.fileName
                                                )
                                              }
                                              className="relative block w-full max-w-full rounded-md overflow-hidden hover:opacity-90 transition-opacity"
                                            >
                                              <video
                                                src={attachment.fileUrl}
                                                className="w-full max-w-full max-h-64 object-cover rounded-md"
                                              />
                                              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                                <Icon
                                                  icon="mage:play-fill"
                                                  className="h-12 w-12 text-white"
                                                />
                                              </div>
                                            </button>
                                          );
                                        }
                                        if (isAudioFile(attachment.fileType)) {
                                          return (
                                            <audio
                                              key={idx}
                                              src={attachment.fileUrl}
                                              controls
                                              className="w-full max-w-xs"
                                            />
                                          );
                                        }
                                        // Generic file
                                        return (
                                          <a
                                            key={idx}
                                            href={attachment.fileUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={cn(
                                              "flex items-center gap-2 p-2 rounded-md transition-colors",
                                              isOwnMessage
                                                ? "bg-white/10 hover:bg-white/20"
                                                : "bg-muted hover:bg-muted/80"
                                            )}
                                          >
                                            <Icon
                                              icon="mage:file"
                                              className="h-8 w-8 flex-shrink-0"
                                            />
                                            <div className="min-w-0 flex-1">
                                              <p className="text-sm font-medium truncate">
                                                {attachment.fileName}
                                              </p>
                                              <p className="text-xs opacity-70">
                                                {attachment.fileType}
                                              </p>
                                            </div>
                                            <Icon
                                              icon="mage:download"
                                              className="h-4 w-4 flex-shrink-0"
                                            />
                                          </a>
                                        );
                                      }
                                    )}
                                  </div>
                                )}
                              {/* Text content */}
                              {getMessageText(message) &&
                                getMessageText(message) !== "Attachment" && (
                                  <p
                                    className="text-sm break-words whitespace-pre-wrap"
                                    style={{
                                      overflowWrap: "anywhere",
                                      wordBreak: "break-word",
                                    }}
                                  >
                                    {getMessageText(message)}
                                  </p>
                                )}
                            </div>
                          </div>
                          {isOwnMessage && (
                            <Avatar className="h-8 w-8 flex-shrink-0">
                              <AvatarImage src="" alt={senderName} />
                              <AvatarFallback className="bg-primary/20 text-primary text-xs">
                                {getInitials(senderName)}
                              </AvatarFallback>
                            </Avatar>
                          )}
                        </div>
                      </aside>
                    </ContextMenuTrigger>
                    <ContextMenuContent className="w-48">
                      <ContextMenuItem
                        onClick={() => handleCopyMessage(message)}
                      >
                        <Icon icon="mage:copy" className="h-4 w-4 mr-2" />
                        Copy
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => handleReplyMessage(message)}
                      >
                        <Icon
                          icon="tabler:arrow-back-up"
                          className="h-4 w-4 mr-2"
                        />
                        Reply
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => handleForwardMessage(message)}
                      >
                        <Icon icon="mage:share" className="h-4 w-4 mr-2" />
                        Forward
                      </ContextMenuItem>
                      {isOwnMessage && (
                        <>
                          <ContextMenuSeparator />
                          <ContextMenuItem
                            onClick={() => {
                              setEditingMessage(message);
                              setEditingContent(getMessageText(message));
                            }}
                          >
                            <Icon icon="mage:edit" className="h-4 w-4 mr-2" />
                            Edit
                          </ContextMenuItem>
                          <ContextMenuItem
                            variant="destructive"
                            onClick={() => setMessageToDelete(message)}
                          >
                            <Icon icon="mage:trash" className="h-4 w-4 mr-2" />
                            Delete
                          </ContextMenuItem>
                        </>
                      )}
                    </ContextMenuContent>
                  </ContextMenu>
                );
              })
            )}
          </div>
        </ScrollArea>

        {/* Reply preview bar */}
        {replyingTo && (
          <div className="bg-muted/50 border-t border-border px-4 py-2 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground">
                Replying to{" "}
                <span className="font-medium">
                  {getSenderDetails(replyingTo).name}
                </span>
              </p>
              <p className="text-sm text-foreground truncate">
                {getMessageText(replyingTo)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setReplyingTo(null)}
            >
              <Icon icon="mage:close" className="h-4 w-4" />
            </Button>
          </div>
        )}

        <div className="relative">
          {/* Selected files preview - absolutely positioned above input, doesn't push content */}
          {selectedFiles.length > 0 && (
            <div className="absolute bottom-full left-0 right-0 bg-muted/50 border-t border-border px-4 py-2 z-20 shadow-lg">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="relative flex-shrink-0 group">
                    {isImageFile(file.type) ? (
                      <div className="relative w-16 h-16 rounded-md overflow-hidden border border-border">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : isVideoFile(file.type) ? (
                      <div className="relative w-16 h-16 rounded-md overflow-hidden border border-border bg-muted flex items-center justify-center">
                        <Icon
                          icon="mage:video"
                          className="h-6 w-6 text-muted-foreground"
                        />
                      </div>
                    ) : (
                      <div className="relative w-16 h-16 rounded-md overflow-hidden border border-border bg-muted flex flex-col items-center justify-center p-1">
                        <Icon
                          icon="mage:file"
                          className="h-5 w-5 text-muted-foreground"
                        />
                        <span className="text-[8px] text-muted-foreground truncate w-full text-center mt-0.5">
                          {file.name.split(".").pop()?.toUpperCase()}
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeSelectedFile(index)}
                      className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Icon icon="jam:close" className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="bg-card border-t border-border p-4 min-w-0 overflow-hidden">
            {/* Typing indicator */}
            {typingUsers.length > 0 && (
              <div className="flex items-center gap-2 mb-2 text-sm text-muted-foreground animate-pulse">
                <div className="flex gap-1">
                  <span
                    className="w-2 h-2 bg-primary rounded-full animate-bounce"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="w-2 h-2 bg-primary rounded-full animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  />
                  <span
                    className="w-2 h-2 bg-primary rounded-full animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
                <span>
                  {typingUsers.length === 1
                    ? `${
                        typingUsers[0].user.name || typingUsers[0].user.email
                      } is typing...`
                    : typingUsers.length === 2
                    ? `${
                        typingUsers[0].user.name || typingUsers[0].user.email
                      } and ${
                        typingUsers[1].user.name || typingUsers[1].user.email
                      } are typing...`
                    : `${typingUsers.length} people are typing...`}
                </span>
              </div>
            )}

            {/* Hidden file inputs */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              className="hidden"
              onChange={handleFileSelect}
            />

            <div className="flex items-center gap-3 relative min-w-0">
              {/* Audio preview - absolutely positioned above input */}
              {audioBlob && !isRecording && (
                <div className="absolute bottom-full left-0 right-0 bg-background border-2 border-primary/20 px-4 py-3 z-50 flex items-center gap-3 justify-center mb-2 rounded-lg shadow-xl">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
                    <Icon
                      icon="mage:microphone"
                      className="h-4 w-4 text-primary"
                    />
                    <span>
                      Voice Message (
                      {Math.round((audioBlob.size / 1024) * 100) / 100} KB)
                    </span>
                  </div>
                  <audio
                    key={audioUrl || "audio-preview"}
                    src={audioUrl || undefined}
                    controls
                    className="h-8 max-w-[250px]"
                    preload="metadata"
                    onError={(e) => {
                      // Silently handle blob URL errors - they don't affect upload
                    }}
                    onLoadedMetadata={(e) => {
                      // Audio metadata loaded
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      discardRecording();
                      if (audioUrl) {
                        URL.revokeObjectURL(audioUrl);
                      }
                    }}
                    className="p-1 rounded-full hover:bg-destructive/20 transition-colors"
                    title="Discard recording"
                  >
                    <Icon
                      icon="mage:trash"
                      className="h-4 w-4 text-destructive"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSendVoiceMessage();
                    }}
                    disabled={isProcessingVoice}
                    className="p-1 rounded-full hover:bg-primary/20 transition-colors disabled:opacity-50"
                    title="Send voice message"
                  >
                    <Icon icon="mage:send" className="h-4 w-4 text-primary" />
                  </button>
                </div>
              )}

              {/* Text input area */}
              <div className="flex-1 w-full min-w-0 relative flex-shrink-0 py-2">
                <div className="flex items-center gap-1 absolute left-3 top-1/2 -translate-y-1/2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 rounded-full hover:bg-muted transition-colors"
                    title="Attach file"
                  >
                    <Icon
                      icon="clarity:paperclip-line"
                      className="h-5 w-5 text-amber-500"
                    />
                  </button>
                </div>
                <Textarea
                  ref={textareaRef}
                  placeholder="Send a message..."
                  value={messageInput}
                  onChange={(e) => handleTypingChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  disabled={sendingMessage}
                  rows={1}
                  className={cn(
                    "w-full min-w-0 max-w-full min-h-[52px] max-h-16 py-3.5 pl-12 pr-4 rounded-2xl resize-none ",
                    "bg-muted/50 border border-border",
                    "text-foreground placeholder:text-muted-foreground",
                    "focus:outline-none focus:ring-0 focus:border-none",
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                    "break-words overflow-x-hidden overflow-y-auto"
                  )}
                />
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1 pb-1 !flex-shrink-0">
                {selectedChat?.chatType === "group" &&
                mentionableParticipants.length > 0 ? (
                  <Popover
                    open={mentionPickerOpen}
                    onOpenChange={setMentionPickerOpen}
                  >
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className="p-2 rounded-full hover:bg-muted transition-colors"
                        title="Mention"
                      >
                        <Icon
                          icon="mdi:at"
                          className="h-5 w-5 text-amber-500"
                        />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-80 p-0"
                      align="start"
                      side="top"
                    >
                      <Command>
                        <CommandInput
                          placeholder="Search participants..."
                          value={mentionSearch}
                          onValueChange={setMentionSearch}
                        />
                        <CommandList>
                          <CommandEmpty>No participants found.</CommandEmpty>
                          <CommandGroup heading="Mention someone">
                            {filteredMentionableParticipants.map(
                              (participant, idx) => {
                                const userName =
                                  participant?.user?.name ||
                                  `${participant?.user?.firstName || ""} ${
                                    participant?.user?.lastName || ""
                                  }`.trim() ||
                                  "User";
                                const userInitials =
                                  participant?.user?.firstName?.[0] ||
                                  participant?.user?.name?.[0] ||
                                  "U";
                                return (
                                  <CommandItem
                                    key={participant?.user?._id || `mention-${idx}`}
                                    onSelect={() =>
                                      handleMentionSelect(participant)
                                    }
                                    className="flex items-center gap-2 cursor-pointer"
                                  >
                                    <Avatar className="h-8 w-8">
                                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                        {userInitials.toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-foreground truncate">
                                        {userName}
                                      </p>
                                      {participant.role && (
                                        <p className="text-xs text-muted-foreground truncate">
                                          {participant.role}
                                        </p>
                                      )}
                                    </div>
                                    {participant.role === "admin" && (
                                      <Badge
                                        variant="secondary"
                                        className="text-xs"
                                      >
                                        Admin
                                      </Badge>
                                    )}
                                  </CommandItem>
                                );
                              }
                            )}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                ) : null}
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="p-2 rounded-full hover:bg-muted transition-colors"
                  title="Add image"
                >
                  <Icon icon="mage:image" className="h-5 w-5 text-amber-500" />
                </button>
                <EmojiPickerComponent onEmojiSelect={handleEmojiSelect}>
                  <button
                    type="button"
                    className="p-2 rounded-full hover:bg-muted transition-colors"
                    title="Emoji"
                  >
                    <Icon icon="ph:smiley" className="h-5 w-5 text-amber-500" />
                  </button>
                </EmojiPickerComponent>
                {!isRecording && !audioBlob && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleStartRecording();
                    }}
                    className="p-2 rounded-full hover:bg-muted transition-colors"
                    title="Voice message"
                  >
                    <Icon
                      icon="mage:microphone"
                      className="h-5 w-5 text-amber-500"
                    />
                  </button>
                )}
                {isRecording && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/10">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                      <span className="text-xs text-destructive font-medium">
                        {Math.floor(duration / 60)}:
                        {String(duration % 60).padStart(2, "0")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleStopRecording();
                      }}
                      className="p-1 rounded-full hover:bg-destructive/20 transition-colors"
                      title="Stop recording"
                    >
                      <Icon
                        icon="mage:stop"
                        className="h-4 w-4 text-destructive"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleCancelRecording();
                      }}
                      className="p-1 rounded-full hover:bg-destructive/20 transition-colors"
                      title="Cancel"
                    >
                      <Icon
                        icon="mage:close"
                        className="h-4 w-4 text-destructive"
                      />
                    </button>
                  </div>
                )}
                <Button
                  size="sm"
                  onClick={handleSendMessage}
                  disabled={
                    sendingMessage ||
                    isUploading ||
                    (!messageInput.trim() &&
                      selectedFiles.length === 0 &&
                      !audioBlob)
                  }
                  className="rounded-full px-4 gap-1.5 bg-pink-500 hover:bg-pink-600 text-white"
                >
                  {isUploading ? (
                    <>
                      <Icon
                        icon="mage:loader"
                        className="h-4 w-4 animate-spin"
                      />
                      Uploading...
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
        </div>
      </div>

      {/* Mobile context menu dialog */}
      <Dialog
        open={showMobileContextMenu}
        onOpenChange={setShowMobileContextMenu}
      >
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Message options</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() =>
                contextMenuMessage && handleCopyMessage(contextMenuMessage)
              }
            >
              <Icon icon="mage:copy" className="h-4 w-4 mr-2" />
              Copy
            </Button>
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() =>
                contextMenuMessage && handleReplyMessage(contextMenuMessage)
              }
            >
              <Icon icon="mage:reply" className="h-4 w-4 mr-2" />
              Reply
            </Button>
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() =>
                contextMenuMessage && handleForwardMessage(contextMenuMessage)
              }
            >
              <Icon icon="mage:share" className="h-4 w-4 mr-2" />
              Forward
            </Button>
            {contextMenuMessage &&
              user?._id === getSenderDetails(contextMenuMessage)?.id && (
                <>
                  <Button
                    variant="ghost"
                    className="justify-start"
                    onClick={() => {
                      if (contextMenuMessage) {
                        setEditingMessage(contextMenuMessage);
                        setEditingContent(getMessageText(contextMenuMessage));
                        setShowMobileContextMenu(false);
                      }
                    }}
                  >
                    <Icon icon="mage:edit" className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    className="justify-start text-destructive hover:text-destructive"
                    onClick={() => {
                      if (contextMenuMessage) {
                        setMessageToDelete(contextMenuMessage);
                        setShowMobileContextMenu(false);
                      }
                    }}
                  >
                    <Icon icon="mage:trash" className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </>
              )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Forward message dialog */}
      <Dialog
        open={Boolean(forwardMessage)}
        onOpenChange={() => setForwardMessage(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Forward message</DialogTitle>
            <DialogDescription>
              Select users to forward this message to.
            </DialogDescription>
          </DialogHeader>

          {forwardMessage && (
            <div className="p-3 bg-muted/50 rounded-lg text-sm mb-4">
              <p className="line-clamp-3">{getMessageText(forwardMessage)}</p>
            </div>
          )}

          <Input
            placeholder="Search users..."
            value={forwardSearch}
            onChange={(e) => setForwardSearch(e.target.value)}
            className="mb-4"
          />

          <ScrollArea className="h-64">
            {employeesLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="text-center text-sm text-muted-foreground py-8">
                No users found
              </div>
            ) : (
              <div className="space-y-1">
                {filteredEmployees
                  .filter((emp) => emp._id !== user?._id)
                  .map((employee) => {
                    const isSelected = selectedForwardUsers.includes(
                      employee._id
                    );
                    return (
                      <button
                        key={employee._id}
                        type="button"
                        onClick={() => {
                          setSelectedForwardUsers((prev) =>
                            isSelected
                              ? prev.filter((id) => id !== employee._id)
                              : [...prev, employee._id]
                          );
                        }}
                        className={cn(
                          "w-full flex items-center gap-3 rounded-lg border p-2 text-left transition-colors",
                          isSelected
                            ? "border-primary bg-primary/5"
                            : "border-transparent hover:border-border"
                        )}
                      >
                        <Checkbox
                          checked={isSelected}
                          className="pointer-events-none"
                        />
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {getInitials(employee.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">
                            {employee.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {employee.email}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>
            )}
          </ScrollArea>

          <DialogFooter>
            <Button variant="outline" onClick={() => setForwardMessage(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleExecuteForward}
              disabled={
                selectedForwardUsers.length === 0 || creatingForwardChat
              }
            >
              {creatingForwardChat ? (
                <>
                  <Icon
                    icon="mage:loader"
                    className="h-4 w-4 mr-2 animate-spin"
                  />
                  Forwarding...
                </>
              ) : (
                <>
                  <Icon icon="mage:share" className="h-4 w-4 mr-2" />
                  Forward ({selectedForwardUsers.length})
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit chat dialog */}
      <Dialog open={isEditChatOpen} onOpenChange={setIsEditChatOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit chat</DialogTitle>
            <DialogDescription>
              Update chat name and description.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="chat-name">Chat name</Label>
              <Input
                id="chat-name"
                placeholder="Chat name"
                value={chatName}
                onChange={(e) => setChatName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="chat-description">Description</Label>
              <Textarea
                id="chat-description"
                placeholder="Description"
                value={chatDescription}
                onChange={(e) => setChatDescription(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditChatOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateChat} disabled={updatingChat}>
              {updatingChat ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit message dialog */}
      <Dialog
        open={Boolean(editingMessage)}
        onOpenChange={() => setEditingMessage(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit message</DialogTitle>
          </DialogHeader>
          <Textarea
            value={editingContent}
            onChange={(e) => setEditingContent(e.target.value)}
            placeholder="Update your message"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingMessage(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleEditMessage}
              disabled={editingMessagePending}
            >
              {editingMessagePending ? "Updating..." : "Update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete message confirmation */}
      <AlertDialog
        open={Boolean(messageToDelete)}
        onOpenChange={() => setMessageToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete message?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setMessageToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDeleteMessage}
              disabled={deletingMessage}
            >
              {deletingMessage ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete chat confirmation */}
      <AlertDialog open={confirmDeleteChat} onOpenChange={setConfirmDeleteChat}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete chat?</AlertDialogTitle>
            <AlertDialogDescription>
              This conversation will be permanently removed for everyone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmDeleteChat(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDeleteChat}
              disabled={deletingChat}
            >
              {deletingChat ? "Deleting..." : "Delete chat"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Media preview dialog */}
      <Dialog
        open={Boolean(previewMedia)}
        onOpenChange={() => setPreviewMedia(null)}
      >
        <DialogContent className="sm:max-w-4xl p-0 bg-black/95 border-none">
          <div className="relative w-full h-full min-h-[50vh] flex items-center justify-center">
            {/* Close button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
              onClick={() => setPreviewMedia(null)}
            >
              <Icon icon="jam:close" className="h-6 w-6" />
            </Button>

            {/* Download button */}
            {previewMedia && (
              <a
                href={previewMedia.url}
                download={previewMedia.fileName}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute top-4 right-16 z-10"
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/20"
                >
                  <Icon icon="mage:download" className="h-5 w-5" />
                </Button>
              </a>
            )}

            {/* Media content */}
            {previewMedia?.type === "image" && (
              <img
                src={previewMedia.url}
                alt={previewMedia.fileName}
                className="max-w-full max-h-[80vh] object-contain"
              />
            )}
            {previewMedia?.type === "video" && (
              <video
                src={previewMedia.url}
                controls
                autoPlay
                className="max-w-full max-h-[80vh]"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
