import { io, Socket } from 'socket.io-client';
import { authService } from '@/api/apiService';

// Socket event types
export interface NewMessageData {
  message: {
    _id: string;
    chatId: string;
    senderId: string;
    sender?: {
      _id: string;
      name?: string;
      email?: string;
    };
    content: string;
    messageType: string;
    attachments?: Array<{
      fileId: string;
      url: string;
      fileType: string;
      fileName: string;
    }>;
    replyTo?: string;
    createdAt: string;
    updatedAt: string;
  };
  chatId: string;
  chatName?: string;
}

export interface UserTypingData {
  chatId: string;
  user: {
    _id: string;
    email: string;
    name?: string;
  };
  isTyping: boolean;
}

export interface UserOnlineData {
  userId: string;
  user: {
    _id: string;
    email: string;
    name?: string;
  };
}

export interface MessageReadReceiptData {
  messageId: string;
  chatId: string;
  userId: string;
  readAt: string;
}

export interface ChatInfoUpdatedData {
  chatId: string;
  name?: string;
  description?: string;
  avatar?: string;
}

export interface NewChatData {
  chat: {
    _id: string;
    name: string;
    chatType: 'group' | 'direct';
    participants: Array<{
      user: string;
      role: 'admin' | 'member';
    }>;
  };
}

// ==================== CROSS-PLATFORM MESSAGING TYPES ====================

export interface CrossPlatformMessageData {
  channel: 'whatsapp' | 'instagram';
  from: string;
  content: string;
  message: {
    _id: string;
    timestamp: string;
    status?: string;
  };
}

export interface MessageStatusUpdateData {
  messageId: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  channel: 'whatsapp' | 'instagram';
}

export interface InstagramReactionData {
  messageId: string;
  emoji: string;
  action: 'react' | 'unreact';
}

// Socket service class
class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private isConnecting = false;

  // Get the socket URL from environment or use default
  private getSocketUrl(): string {
    // Remove /api suffix for socket connection
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://mickkystore.onrender.com/api';
    return baseUrl.replace('/api', '');
  }

  // Connect to the socket server
  connect(token?: string): Socket | null {
    // Prevent multiple connection attempts
    if (this.isConnecting) {
      console.log('🔌 Socket connection already in progress...');
      return this.socket;
    }

    // If already connected, return existing socket
    if (this.socket?.connected) {
      console.log('🔌 Socket already connected');
      return this.socket;
    }

    // Get token from parameter or auth service
    const authToken = token || authService.getToken();
    
    if (!authToken) {
      console.warn('⚠️ No auth token available for socket connection');
      return null;
    }

    this.isConnecting = true;

    try {
      const socketUrl = this.getSocketUrl();
      console.log('🔌 Connecting to socket server:', socketUrl);

      this.socket = io(socketUrl, {
        auth: { token: authToken },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 20000,
      });

      // Connection event handlers
      this.socket.on('connect', () => {
        console.log('✅ Socket connected successfully');
        this.reconnectAttempts = 0;
        this.isConnecting = false;
      });

      this.socket.on('disconnect', (reason) => {
        console.log('❌ Socket disconnected:', reason);
        this.isConnecting = false;
        
        if (reason === 'io server disconnect') {
          // Server initiated disconnect, try to reconnect
          this.socket?.connect();
        }
      });

      this.socket.on('connect_error', (error) => {
        console.error('🔴 Socket connection error:', error.message);
        this.isConnecting = false;
        this.reconnectAttempts++;
        
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.error('🔴 Max reconnection attempts reached');
        }
      });

      this.socket.on('reconnect', (attemptNumber) => {
        console.log('🔄 Socket reconnected after', attemptNumber, 'attempts');
      });

      this.socket.on('reconnect_error', (error) => {
        console.error('🔴 Socket reconnection error:', error);
      });

      this.socket.on('reconnect_failed', () => {
        console.error('🔴 Socket reconnection failed');
      });

      return this.socket;
    } catch (error) {
      console.error('🔴 Error creating socket connection:', error);
      this.isConnecting = false;
      return null;
    }
  }

  // Disconnect from the socket server
  disconnect(): void {
    if (this.socket) {
      console.log('🔌 Disconnecting socket...');
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      this.isConnecting = false;
    }
  }

  // Check if socket is connected
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  // Get the socket instance
  getSocket(): Socket | null {
    return this.socket;
  }

  // ==================== CHAT ROOM MANAGEMENT ====================

  // Join a specific chat room
  joinChat(chatId: string): void {
    if (this.socket?.connected) {
      console.log('📥 Joining chat:', chatId);
      this.socket.emit('join_chat', { chatId });
    } else {
      console.warn('⚠️ Cannot join chat - socket not connected');
    }
  }

  // Leave a specific chat room
  leaveChat(chatId: string): void {
    if (this.socket?.connected) {
      console.log('📤 Leaving chat:', chatId);
      this.socket.emit('leave_chat', { chatId });
    }
  }

  // ==================== TYPING INDICATORS ====================

  // Start typing indicator
  startTyping(chatId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('typing_start', { chatId });
    }
  }

  // Stop typing indicator
  stopTyping(chatId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('typing_stop', { chatId });
    }
  }

  // ==================== MESSAGE READ STATUS ====================

  // Mark a message as read
  markMessageRead(messageId: string, chatId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('message_read', { messageId, chatId });
    }
  }

  // ==================== PRESENCE ====================

  // Update user presence/status
  updatePresence(status: 'online' | 'away' | 'busy' | 'offline'): void {
    if (this.socket?.connected) {
      this.socket.emit('update_presence', { status });
    }
  }

  // ==================== EVENT LISTENERS ====================

  // Listen for new messages
  onNewMessage(callback: (data: NewMessageData) => void): () => void {
    if (this.socket) {
      this.socket.on('new_message', callback);
      return () => {
        this.socket?.off('new_message', callback);
      };
    }
    return () => {};
  }

  // Listen for typing indicators
  onUserTyping(callback: (data: UserTypingData) => void): () => void {
    if (this.socket) {
      this.socket.on('user_typing', callback);
      return () => {
        this.socket?.off('user_typing', callback);
      };
    }
    return () => {};
  }

  // Listen for user online status
  onUserOnline(callback: (data: UserOnlineData) => void): () => void {
    if (this.socket) {
      this.socket.on('user_online', callback);
      return () => {
        this.socket?.off('user_online', callback);
      };
    }
    return () => {};
  }

  // Listen for user offline status
  onUserOffline(callback: (data: UserOnlineData) => void): () => void {
    if (this.socket) {
      this.socket.on('user_offline', callback);
      return () => {
        this.socket?.off('user_offline', callback);
      };
    }
    return () => {};
  }

  // Listen for message read receipts
  onMessageReadReceipt(callback: (data: MessageReadReceiptData) => void): () => void {
    if (this.socket) {
      this.socket.on('message_read_receipt', callback);
      return () => {
        this.socket?.off('message_read_receipt', callback);
      };
    }
    return () => {};
  }

  // Listen for chat info updates
  onChatInfoUpdated(callback: (data: ChatInfoUpdatedData) => void): () => void {
    if (this.socket) {
      this.socket.on('chat_info_updated', callback);
      return () => {
        this.socket?.off('chat_info_updated', callback);
      };
    }
    return () => {};
  }

  // Listen for new chat (added to group)
  onNewChat(callback: (data: NewChatData) => void): () => void {
    if (this.socket) {
      this.socket.on('new_chat', callback);
      return () => {
        this.socket?.off('new_chat', callback);
      };
    }
    return () => {};
  }

  // ==================== CROSS-PLATFORM MESSAGING EVENTS ====================

  // Listen for cross-platform messages (WhatsApp/Instagram)
  onCrossPlatformMessage(callback: (data: CrossPlatformMessageData) => void): () => void {
    if (this.socket) {
      this.socket.on('cross_platform_message', callback);
      return () => {
        this.socket?.off('cross_platform_message', callback);
      };
    }
    return () => {};
  }

  // Listen for message status updates (sent, delivered, read, failed)
  onMessageStatusUpdate(callback: (data: MessageStatusUpdateData) => void): () => void {
    if (this.socket) {
      this.socket.on('message_status_update', callback);
      return () => {
        this.socket?.off('message_status_update', callback);
      };
    }
    return () => {};
  }

  // Listen for Instagram reactions
  onInstagramReaction(callback: (data: InstagramReactionData) => void): () => void {
    if (this.socket) {
      this.socket.on('instagram_reaction', callback);
      return () => {
        this.socket?.off('instagram_reaction', callback);
      };
    }
    return () => {};
  }

  // Generic event listener
  on<T>(event: string, callback: (data: T) => void): () => void {
    if (this.socket) {
      this.socket.on(event, callback);
      return () => {
        this.socket?.off(event, callback);
      };
    }
    return () => {};
  }

  // Generic event emitter
  emit<T>(event: string, data: T): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    }
  }
}

// Export a singleton instance
const socketService = new SocketService();
export default socketService;

