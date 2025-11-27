"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import socketService, {
  CrossPlatformMessageData,
  MessageStatusUpdateData,
  InstagramReactionData,
} from "@/services/socket.service";
import { useAuth } from "./useAuth";

interface UseCrossMessagingSocketOptions {
  channel: "whatsapp" | "instagram";
  autoConnect?: boolean;
  enableNotifications?: boolean;
}

interface MessageReaction {
  messageId: string;
  emoji: string;
}

export const useCrossMessagingSocket = (
  options: UseCrossMessagingSocketOptions
) => {
  const { channel, autoConnect = true, enableNotifications = true } = options;
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [isConnected, setIsConnected] = useState(false);
  const [reactions, setReactions] = useState<Map<string, MessageReaction[]>>(
    new Map()
  );

  const cleanupFunctionsRef = useRef<Array<() => void>>([]);
  const isInitializedRef = useRef(false);

  // Query key based on channel
  const queryKey =
    channel === "whatsapp" ? "whatsapp-messages" : "instagram-messages";

  // Request notification permission
  const requestNotificationPermission = useCallback(async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        await Notification.requestPermission();
      }
    }
  }, []);

  // Show browser notification
  const showNotification = useCallback(
    (title: string, body: string, icon?: string) => {
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted" &&
        enableNotifications
      ) {
        // Play notification sound
        try {
          const audio = new Audio("/notification.mp3");
          audio.volume = 0.5;
          audio.play().catch(() => {
            // Ignore audio play errors (e.g., user hasn't interacted with page)
          });
        } catch {
          // Ignore audio errors
        }

        new Notification(title, {
          body,
          icon: icon || "/logo.png",
        });
      }
    },
    [enableNotifications]
  );

  // Handle cross-platform message
  const handleCrossPlatformMessage = useCallback(
    (data: CrossPlatformMessageData) => {
      // Only process messages for our channel
      if (data.channel !== channel) return;

      console.log(`📬 New ${channel} message received:`, data);

      // Invalidate messages query to refresh the list
      queryClient.invalidateQueries({ queryKey: [queryKey] });

      // Show notification
      showNotification(
        `New ${channel === "whatsapp" ? "WhatsApp" : "Instagram"} message`,
        data.content
      );
    },
    [channel, queryClient, queryKey, showNotification]
  );

  // Handle message status update
  const handleMessageStatusUpdate = useCallback(
    (data: MessageStatusUpdateData) => {
      // Only process status updates for our channel
      if (data.channel !== channel) return;

      console.log(`📊 Message status update (${channel}):`, data);

      // Invalidate messages query to refresh status icons
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
    [channel, queryClient, queryKey]
  );

  // Handle Instagram reaction
  const handleInstagramReaction = useCallback(
    (data: InstagramReactionData) => {
      // Only process for Instagram channel
      if (channel !== "instagram") return;

      console.log(`😊 Instagram reaction:`, data);

      setReactions((prev) => {
        const newMap = new Map(prev);
        const messageReactions = newMap.get(data.messageId) || [];

        if (data.action === "react") {
          // Add reaction if not already present
          if (!messageReactions.find((r) => r.emoji === data.emoji)) {
            newMap.set(data.messageId, [
              ...messageReactions,
              { messageId: data.messageId, emoji: data.emoji },
            ]);
          }
        } else {
          // Remove reaction
          newMap.set(
            data.messageId,
            messageReactions.filter((r) => r.emoji !== data.emoji)
          );
        }

        return newMap;
      });

      // Also invalidate query to ensure UI is in sync
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
    [channel, queryClient, queryKey]
  );

  // Connect to socket
  const connect = useCallback(() => {
    if (!isAuthenticated) {
      console.log("⚠️ Cannot connect - not authenticated");
      return;
    }

    const socket = socketService.connect();

    if (socket) {
      // Track connection status
      const handleConnect = () => setIsConnected(true);
      const handleDisconnect = () => setIsConnected(false);

      socket.on("connect", handleConnect);
      socket.on("disconnect", handleDisconnect);

      // Set initial connected state
      setIsConnected(socket.connected);

      // Set up event listeners
      cleanupFunctionsRef.current.push(
        socketService.onCrossPlatformMessage(handleCrossPlatformMessage),
        socketService.onMessageStatusUpdate(handleMessageStatusUpdate),
        socketService.onInstagramReaction(handleInstagramReaction),
        () => {
          socket.off("connect", handleConnect);
          socket.off("disconnect", handleDisconnect);
        }
      );
    }
  }, [
    isAuthenticated,
    handleCrossPlatformMessage,
    handleMessageStatusUpdate,
    handleInstagramReaction,
  ]);

  // Disconnect from socket
  const disconnect = useCallback(() => {
    // Run all cleanup functions
    cleanupFunctionsRef.current.forEach((cleanup) => cleanup());
    cleanupFunctionsRef.current = [];

    // Don't disconnect the socket itself as it may be used by other components
    setIsConnected(false);
    setReactions(new Map());
    isInitializedRef.current = false;
  }, []);

  // Get reactions for a specific message
  const getMessageReactions = useCallback(
    (messageId: string): MessageReaction[] => {
      return reactions.get(messageId) || [];
    },
    [reactions]
  );

  // Auto-connect on mount if authenticated
  useEffect(() => {
    if (autoConnect && isAuthenticated && !isInitializedRef.current) {
      isInitializedRef.current = true;

      // Request notification permission
      if (enableNotifications) {
        requestNotificationPermission();
      }

      // Connect to socket
      connect();
    }

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [
    autoConnect,
    isAuthenticated,
    enableNotifications,
    connect,
    disconnect,
    requestNotificationPermission,
  ]);

  return {
    isConnected,
    connect,
    disconnect,
    reactions,
    getMessageReactions,
  };
};

