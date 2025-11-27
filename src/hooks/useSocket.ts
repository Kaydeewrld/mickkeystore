"use client";

import { useEffect, useRef, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import socketService, {
  NewMessageData,
  UserTypingData,
  UserOnlineData,
  ChatInfoUpdatedData,
  NewChatData,
} from '@/services/socket.service';
import { useAuth } from './useAuth';

// Query keys for cache invalidation
const chatQueryKeys = {
  all: ['chats'] as const,
  lists: () => [...chatQueryKeys.all] as const,
  detail: (chatId: string) => ['chat', chatId] as const,
};

const messageQueryKeys = {
  all: ['chat-messages'] as const,
  list: (chatId: string) => ['chat-messages', chatId] as const,
};

interface UseSocketOptions {
  autoConnect?: boolean;
  enableNotifications?: boolean;
}

interface TypingUser {
  chatId: string;
  user: {
    _id: string;
    email: string;
    name?: string;
  };
}

export const useSocket = (options: UseSocketOptions = {}) => {
  const { autoConnect = true, enableNotifications = true } = options;
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  
  const [isConnected, setIsConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Map<string, TypingUser[]>>(new Map());
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  
  // Use refs to track cleanup
  const cleanupFunctionsRef = useRef<Array<() => void>>([]);
  const isInitializedRef = useRef(false);
  const currentChatRef = useRef<string | null>(null);

  // Request notification permission
  const requestNotificationPermission = useCallback(async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    }
  }, []);

  // Show browser notification
  const showNotification = useCallback((title: string, body: string, icon?: string) => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      enableNotifications
    ) {
      new Notification(title, {
        body,
        icon: icon || '/logo.png',
      });
    }
  }, [enableNotifications]);

  // Handle new message
  const handleNewMessage = useCallback((data: NewMessageData) => {
    console.log('📬 New message received:', data);
    
    // Invalidate messages query for the specific chat
    queryClient.invalidateQueries({ 
      queryKey: messageQueryKeys.list(data.chatId) 
    });
    
    // Invalidate chats list to update last message
    queryClient.invalidateQueries({ 
      queryKey: chatQueryKeys.lists() 
    });

    // Show notification if not in the current chat
    if (currentChatRef.current !== data.chatId) {
      const senderName = data.message.sender 
        ? (typeof data.message.sender === 'object' ? data.message.sender.name || data.message.sender.email : 'Someone')
        : 'Someone';
      
      showNotification(
        `New message from ${senderName}`,
        typeof data.message.content === 'string' 
          ? data.message.content 
          : 'New message'
      );
    }
  }, [queryClient, showNotification]);

  // Handle typing indicator
  const handleUserTyping = useCallback((data: UserTypingData) => {
    setTypingUsers(prev => {
      const newMap = new Map(prev);
      const chatTypingUsers = newMap.get(data.chatId) || [];
      
      if (data.isTyping) {
        // Add user to typing list if not already there
        if (!chatTypingUsers.find(u => u.user._id === data.user._id)) {
          newMap.set(data.chatId, [...chatTypingUsers, { chatId: data.chatId, user: data.user }]);
        }
      } else {
        // Remove user from typing list
        newMap.set(
          data.chatId, 
          chatTypingUsers.filter(u => u.user._id !== data.user._id)
        );
      }
      
      return newMap;
    });
  }, []);

  // Handle user online
  const handleUserOnline = useCallback((data: UserOnlineData) => {
    setOnlineUsers(prev => {
      const newSet = new Set(prev);
      newSet.add(data.userId);
      return newSet;
    });
  }, []);

  // Handle user offline
  const handleUserOffline = useCallback((data: UserOnlineData) => {
    setOnlineUsers(prev => {
      const newSet = new Set(prev);
      newSet.delete(data.userId);
      return newSet;
    });
  }, []);

  // Handle chat info updated
  const handleChatInfoUpdated = useCallback((data: ChatInfoUpdatedData) => {
    console.log('📝 Chat info updated:', data);
    queryClient.invalidateQueries({ 
      queryKey: chatQueryKeys.detail(data.chatId) 
    });
    queryClient.invalidateQueries({ 
      queryKey: chatQueryKeys.lists() 
    });
  }, [queryClient]);

  // Handle new chat (added to group)
  const handleNewChat = useCallback((data: NewChatData) => {
    console.log('🆕 Added to new chat:', data);
    queryClient.invalidateQueries({ 
      queryKey: chatQueryKeys.lists() 
    });
  }, [queryClient]);

  // Connect to socket
  const connect = useCallback(() => {
    if (!isAuthenticated) {
      console.log('⚠️ Cannot connect - not authenticated');
      return;
    }

    const socket = socketService.connect();
    
    if (socket) {
      // Track connection status
      const handleConnect = () => setIsConnected(true);
      const handleDisconnect = () => setIsConnected(false);
      
      socket.on('connect', handleConnect);
      socket.on('disconnect', handleDisconnect);
      
      // Set initial connected state
      setIsConnected(socket.connected);

      // Set up event listeners and track cleanup functions
      cleanupFunctionsRef.current.push(
        socketService.onNewMessage(handleNewMessage),
        socketService.onUserTyping(handleUserTyping),
        socketService.onUserOnline(handleUserOnline),
        socketService.onUserOffline(handleUserOffline),
        socketService.onChatInfoUpdated(handleChatInfoUpdated),
        socketService.onNewChat(handleNewChat),
        () => {
          socket.off('connect', handleConnect);
          socket.off('disconnect', handleDisconnect);
        }
      );
    }
  }, [
    isAuthenticated, 
    handleNewMessage, 
    handleUserTyping, 
    handleUserOnline, 
    handleUserOffline, 
    handleChatInfoUpdated, 
    handleNewChat
  ]);

  // Disconnect from socket
  const disconnect = useCallback(() => {
    // Run all cleanup functions
    cleanupFunctionsRef.current.forEach(cleanup => cleanup());
    cleanupFunctionsRef.current = [];
    
    // Disconnect the socket
    socketService.disconnect();
    setIsConnected(false);
    setTypingUsers(new Map());
    setOnlineUsers(new Set());
    isInitializedRef.current = false;
  }, []);

  // Join a chat room
  const joinChat = useCallback((chatId: string) => {
    currentChatRef.current = chatId;
    socketService.joinChat(chatId);
  }, []);

  // Leave a chat room
  const leaveChat = useCallback((chatId: string) => {
    if (currentChatRef.current === chatId) {
      currentChatRef.current = null;
    }
    socketService.leaveChat(chatId);
  }, []);

  // Start typing
  const startTyping = useCallback((chatId: string) => {
    socketService.startTyping(chatId);
  }, []);

  // Stop typing
  const stopTyping = useCallback((chatId: string) => {
    socketService.stopTyping(chatId);
  }, []);

  // Mark message as read
  const markMessageRead = useCallback((messageId: string, chatId: string) => {
    socketService.markMessageRead(messageId, chatId);
  }, []);

  // Get typing users for a specific chat
  const getTypingUsersForChat = useCallback((chatId: string): TypingUser[] => {
    return typingUsers.get(chatId) || [];
  }, [typingUsers]);

  // Check if a user is online
  const isUserOnline = useCallback((userId: string): boolean => {
    return onlineUsers.has(userId);
  }, [onlineUsers]);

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
  }, [autoConnect, isAuthenticated, enableNotifications, connect, disconnect, requestNotificationPermission]);

  return {
    isConnected,
    connect,
    disconnect,
    joinChat,
    leaveChat,
    startTyping,
    stopTyping,
    markMessageRead,
    typingUsers,
    onlineUsers,
    getTypingUsersForChat,
    isUserOnline,
  };
};

// Hook for a specific chat - handles joining/leaving automatically
export const useChatSocket = (chatId: string | null | undefined) => {
  const socket = useSocket();
  const previousChatIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Leave previous chat if different
    if (previousChatIdRef.current && previousChatIdRef.current !== chatId) {
      socket.leaveChat(previousChatIdRef.current);
    }

    // Join new chat
    if (chatId && socket.isConnected) {
      socket.joinChat(chatId);
      previousChatIdRef.current = chatId;
    }

    // Cleanup on unmount
    return () => {
      if (chatId) {
        socket.leaveChat(chatId);
      }
    };
  }, [chatId, socket.isConnected, socket]);

  // Get typing users for this specific chat
  const typingUsers = chatId ? socket.getTypingUsersForChat(chatId) : [];

  return {
    ...socket,
    typingUsers,
  };
};

