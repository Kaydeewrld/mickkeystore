import { UseMutationOptions, UseQueryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api } from './apiService';
import { createServerApiService } from './serverApiService';
import { Message } from './internalMessagingApi';

// ---------------------------------------------------------------------------
// 🔧 Shared typed models
// ---------------------------------------------------------------------------

export type ChatId = string;
export type MessageId = string;
export type UserId = string;

// ---------------------------------------------------------------------------
// 📡 Request payload placeholders (will refine per endpoint later)
// ---------------------------------------------------------------------------

export interface ChatParticipant {
  "user": {
    "_id": string,
    "firstName": string,
    "lastName": string,
    "name": string,
    "id": string
},
"role": string,
"joinedAt": string,
"isActive": boolean,
"unreadCount": number,
"_id": string

}

export interface ChatSettings {
  allowMembersToAddOthers: boolean;
  allowMembersToLeave: boolean;
  muteNotifications: boolean;
  onlyAdminsCanMessage: boolean;
}

export interface ChatResponse {
  success: boolean;
  message: string;
  data: {
    _id: ChatId;
    name: string;
    description?: string;
    chatType: 'group' | 'direct';
    participants: ChatParticipant[];
    admins: UserId[];
    createdBy: {
      "_id": string,
        "firstName": string,
        "lastName": string,
        "name": string
    };
    lastMessage?: Message;
    lastMessageAt?: string;
    totalMessages: number;
    settings: ChatSettings;
    isArchived: boolean;
    createdAt: string;
    updatedAt: string;
  };
}

export interface GetChatsQuery {
  chatType?: 'group' | 'direct';
  isArchived?: boolean;
  page?: number;
  limit?: number;
}

export interface PaginatedChatsResponse {
  success: boolean;
  data: {
    chats: ChatResponse['data'][];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface CreateGroupChatPayload {
  name: string;
  description?: string;
  participants: UserId[];
}

export interface CreateDirectChatPayload {
  participantId: UserId;
}

export interface AddParticipantsPayload {
  participants: UserId[];
}

export interface ChatParticipantsResponse {
  success: boolean;
  data: {
    participants: ChatParticipant[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface RemoveParticipantParams {
  chatId: ChatId;
  participantId: UserId;
}

export interface UpdateChatPayload {
  name?: string;
  description?: string;
  avatar?: string;
}

export interface MakeAdminPayload {
  participantId: UserId;
}

export interface RemoveAdminPayload {
  participantId: UserId;
}

export interface UpdateChatSettingsPayload {
  allowMembersToAddOthers?: boolean;
  allowMembersToLeave?: boolean;
  muteNotifications?: boolean;
  onlyAdminsCanMessage?: boolean;
}

export interface AttachmentPayload {
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
}

export interface SendMessagePayload {
  chatId: ChatId;
  content: string;
  messageType: 'text' | 'image' | 'file' | 'video' | 'audio';
  replyTo?: MessageId;
  files?: (File | Blob)[];
  attachments?: AttachmentPayload[];
}

export interface MarkReadPayload {
  messageIds: MessageId[];
  chatId?: ChatId;
}

export interface SendMessageResponse {
  success: boolean;
  message: string;
  data: MessageResponse;
}

export interface MessageResponse {
  _id: MessageId;
  chatId: ChatId;
  senderId?: UserId;
  sender?:
    | {
        _id: UserId;
        name?: string;
        email?: string;
      }
    | string;
  content: string | { text?: string } | null;
  messageType: string;
  attachments?: Array<{
    fileId: string;
    fileUrl: string;
    fileType: string;
    fileName: string;
  }>;
  replyTo?: MessageId;
  createdAt: string;
  updatedAt: string;
}

export interface GetChatMessagesQuery {
  page?: number;
  limit?: number;
  before?: MessageId;
  after?: MessageId;
}

export interface PaginatedMessagesResponse {
  success: boolean;
  data: {
    messages: MessageResponse[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface MessageSearchQuery {
  chatId: ChatId;
  query: string;
  messageType?: 'text' | 'file' | 'image' | 'document';
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

export interface AttachmentsQuery {
  chatId: ChatId;
  type?: 'file' | 'image' | 'document';
  page?: number;
  limit?: number;
}

export interface AttachmentsResponse {
  success: boolean;
  data: {
    attachments: Array<{
      fileId: string;
      fileType: string;
      fileName: string;
      uploadedAt: string;
    }>;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface UnreadCountResponse {
  success: boolean;
  data: {
    totalUnreadCount: number;
    chatUnreadCounts: Array<{
      chatId: ChatId;
      chatName: string;
      unreadCount: number;
    }>;
  };
}

export interface UpdateMessagePayload {
  content: string;
}

export interface MarkReadPayload {
  messageIds: MessageId[];
}

export interface MarkReadResponse extends SuccessResponse {
  data: {
    updatedCount: number;
  };
}

export interface SearchMessagesParams {
  chatId: ChatId;
  query: string;
  messageType?: 'text' | 'file' | 'image' | 'document';
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

export interface SearchMessagesResponse {
  success: boolean;
  data: MessageResponse[];
}

export interface GetAttachmentsParams {
  type?: 'file' | 'image' | 'document';
  page?: number;
  limit?: number;
}

export interface ChatAttachmentsResponse {
  success: boolean;
  data: {
    attachments: Array<{
      fileId: string;
      fileUrl: string;
      fileType: string;
      fileName: string;
      uploadedAt: string;
    }>;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface UnreadCountResponse {
  success: boolean;
  data: {
    totalUnreadCount: number;
    chatUnreadCounts: Array<{
      chatId: ChatId;
      chatName: string;
      unreadCount: number;
    }>;
  };
}

export interface SuccessResponse {
  success: boolean;
  message: string;
}

export interface AddParticipantsResponse extends SuccessResponse {
  data: {
    participants: ChatParticipant[];
  };
}

// ---------------------------------------------------------------------------
// 🧭 Client-side axios calls
// ---------------------------------------------------------------------------

const chatsBase = '/chats';
const messagingBase = '/messaging';

export const messagingApi = {
  // ---- Chats ----
  createGroupChat: (payload: CreateGroupChatPayload) =>
    api.post(`${chatsBase}/group`, payload).then((res) => res.data as ChatResponse),

  createDirectChat: (payload: CreateDirectChatPayload) =>
    api.post(`${chatsBase}/direct`, payload).then((res) => res.data as ChatResponse),

  getChats: (params?: GetChatsQuery) =>
    api.get(chatsBase, { params }).then((res) => res.data as PaginatedChatsResponse),

  addParticipants: (chatId: ChatId, payload: AddParticipantsPayload) =>
    api
      .post(`${chatsBase}/${chatId}/participants`, payload)
      .then((res) => res.data as AddParticipantsResponse),

  getParticipants: (chatId: ChatId, params?: { page?: number; limit?: number }) =>
    api
      .get(`${chatsBase}/${chatId}/participants`, { params })
      .then((res) => res.data as ChatParticipantsResponse),

  removeParticipant: ({ chatId, participantId }: RemoveParticipantParams) =>
    api
      .delete(`${chatsBase}/${chatId}/participants/${participantId}`)
      .then((res) => res.data as SuccessResponse),

  updateChat: (chatId: ChatId, payload: UpdateChatPayload) =>
    api.put(`${chatsBase}/${chatId}`, payload).then((res) => res.data as ChatResponse),

  deleteChat: (chatId: ChatId) =>
    api.delete(`${chatsBase}/${chatId}`).then((res) => res.data as SuccessResponse),

  makeAdmin: (chatId: ChatId, payload: MakeAdminPayload) =>
    api
      .post(`${chatsBase}/${chatId}/make-admin`, payload)
      .then((res) => res.data as SuccessResponse),

  leaveChat: (chatId: ChatId) =>
    api.post(`${chatsBase}/${chatId}/leave`).then((res) => res.data as SuccessResponse),

  updateLastSeen: (chatId: ChatId) =>
    api
      .post(`${chatsBase}/${chatId}/last-seen`)
      .then((res) => res.data as SuccessResponse),

  archiveChat: (chatId: ChatId, payload: { archive: boolean }) =>
    api
      .post(`${chatsBase}/${chatId}/archive`, payload)
      .then((res) => res.data as SuccessResponse),

  updateChatSettings: (chatId: ChatId, payload: UpdateChatSettingsPayload) =>
    api
      .put(`${chatsBase}/${chatId}/settings`, payload)
      .then((res) => res.data as SuccessResponse),

  removeAdmin: (chatId: ChatId, payload: RemoveAdminPayload) =>
    api
      .post(`${chatsBase}/${chatId}/remove-admin`, payload)
      .then((res) => res.data as SuccessResponse),

  searchChats: (params: { query: string; chatType?: 'group' | 'direct'; limit?: number }) =>
    api
      .get(`${chatsBase}/search`, { params })
      .then((res) => res.data as PaginatedChatsResponse),

  muteChat: (chatId: ChatId, payload: Record<string, unknown>) =>
    api
      .post(`${chatsBase}/${chatId}/mute`, payload)
      .then((res) => res.data as SuccessResponse),

  // ---- Messages ----
  sendMessage: (payload: SendMessagePayload) => {
    // If attachments are provided (from UploadThing), send as JSON
    if (payload.attachments && payload.attachments.length > 0) {
      return api
        .post(`${messagingBase}/send`, {
          chatId: payload.chatId,
          content: payload.content,
          messageType: payload.messageType,
          replyTo: payload.replyTo,
          attachments: payload.attachments,
        })
        .then((res) => res.data as SendMessageResponse);
    }
    
    // Otherwise, use FormData for file uploads (backward compatibility)
    const formData = new FormData();
    formData.append('chatId', payload.chatId);
    formData.append('content', payload.content);
    formData.append('messageType', payload.messageType);
    if (payload.replyTo) formData.append('replyTo', payload.replyTo);
    if (payload.files) {
      payload.files.forEach((file) => {
        if (file instanceof File) {
          formData.append('files', file);
        }
      });
    }
    return api
      .post(`${messagingBase}/send`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data as SendMessageResponse);
  },

  getChatMessages: (chatId: ChatId, params?: GetChatMessagesQuery) =>
    api
      .get(`${messagingBase}/chat/${chatId}`, { params })
      .then((res) => res.data as PaginatedMessagesResponse),

  editMessage: (messageId: MessageId, payload: UpdateMessagePayload) =>
    api.put(`${messagingBase}/${messageId}/edit`, payload).then((res) => res.data as MessageResponse),

  deleteMessage: (messageId: MessageId) =>
    api.delete(`${messagingBase}/${messageId}`).then((res) => res.data as SuccessResponse),

  markMessagesRead: (payload: Record<string, unknown>) =>
    api.post(`${messagingBase}/mark-read`, payload).then((res) => res.data as SuccessResponse),

  searchMessages: (params: SearchMessagesParams) =>
    api
      .get(`${messagingBase}/search`, { params })
      .then((res) => res.data as SearchMessagesResponse),

  getAttachments: (chatId: ChatId, params?: GetAttachmentsParams) =>
    api
      .get(`${messagingBase}/attachments/${chatId}`, { params })
      .then((res) => res.data as ChatAttachmentsResponse),

  getUnreadCount: () =>
    api.get(`${messagingBase}/unread-count`).then((res) => res.data as UnreadCountResponse),
};

// ---------------------------------------------------------------------------
// 🖥️ Server-side helpers (for server components/server actions)
// ---------------------------------------------------------------------------

export const messagingServerApi = {
  getChats: async (params?: GetChatsQuery) => {
    const serverApi = await createServerApiService();
    const response = await serverApi.get(chatsBase, { params });
    return response.data as PaginatedChatsResponse;
  },
  getChatMessages: async (chatId: ChatId, params?: GetChatMessagesQuery) => {
    const serverApi = await createServerApiService();
    const response = await serverApi.get(`${messagingBase}/chat/${chatId}`, { params });
    return response.data as PaginatedMessagesResponse;
  },
  searchChats: async (params: { query: string; chatType?: 'group' | 'direct'; limit?: number }) => {
    const serverApi = await createServerApiService();
    const response = await serverApi.get(`${chatsBase}/search`, { params });
    return response.data as PaginatedChatsResponse;
  },
  searchMessages: async (params: SearchMessagesParams) => {
    const serverApi = await createServerApiService();
    const response = await serverApi.get(`${messagingBase}/search`, { params });
    return response.data as SearchMessagesResponse;
  },
  getChatParticipants: async (chatId: ChatId, params?: { page?: number; limit?: number }) => {
    const serverApi = await createServerApiService();
    const response = await serverApi.get(`${chatsBase}/${chatId}/participants`, { params });
    return response.data as ChatParticipantsResponse;
  },
  getAttachments: async (chatId: ChatId, params?: GetAttachmentsParams) => {
    const serverApi = await createServerApiService();
    const response = await serverApi.get(`${messagingBase}/attachments/${chatId}`, { params });
    return response.data as ChatAttachmentsResponse;
  },
  getUnreadCount: async () => {
    const serverApi = await createServerApiService();
    const response = await serverApi.get(`${messagingBase}/unread-count`);
    return response.data as UnreadCountResponse;
  },
};

// ---------------------------------------------------------------------------
// 🎣 React Query hooks
// ---------------------------------------------------------------------------

export const useChatsQuery = (
  params?: GetChatsQuery,
  options?: UseQueryOptions<PaginatedChatsResponse, Error>
) =>
  useQuery({
    queryKey: ['chats', params],
    queryFn: () => messagingApi.getChats(params),
    ...options,
  });

export const useChatMessagesQuery = (
  chatId: ChatId,
  params?: GetChatMessagesQuery,
  options?: UseQueryOptions<PaginatedMessagesResponse, Error>
) =>
  useQuery({
    queryKey: ['chat-messages', chatId, params],
    queryFn: () => messagingApi.getChatMessages(chatId, params),
    enabled: Boolean(chatId),
    ...options,
  });

export const useSearchChatsQuery = (
  params: { query: string; chatType?: 'group' | 'direct'; limit?: number },
  options?: UseQueryOptions<PaginatedChatsResponse, Error>
) =>
  useQuery({
    queryKey: ['search-chats', params],
    queryFn: () => messagingApi.searchChats(params),
    enabled: Boolean(params?.query),
    ...options,
  });

export const useSearchMessagesQuery = (
  params: SearchMessagesParams,
  options?: UseQueryOptions<SearchMessagesResponse, Error>
) =>
  useQuery({
    queryKey: ['search-messages', params],
    queryFn: () => messagingApi.searchMessages(params),
    enabled: Boolean(params?.query),
    ...options,
  });

export const useAttachmentsQuery = (
  chatId: ChatId,
  params?: GetAttachmentsParams,
  options?: UseQueryOptions<ChatAttachmentsResponse, Error>
) =>
  useQuery({
    queryKey: ['attachments', chatId, params],
    queryFn: () => messagingApi.getAttachments(chatId, params),
    enabled: Boolean(chatId),
    ...options,
  });

export const useUnreadCountQuery = (
  options?: UseQueryOptions<UnreadCountResponse, Error>
) =>
  useQuery({
    queryKey: ['unread-count'],
    queryFn: () => messagingApi.getUnreadCount(),
    ...options,
  });

// ---- Mutations ----

export const useCreateGroupChatMutation = (
  options?: UseMutationOptions<ChatResponse, Error, CreateGroupChatPayload>
) =>
  useMutation({
    mutationKey: ['create-group-chat'],
    mutationFn: messagingApi.createGroupChat,
    ...options,
  });

export const useCreateDirectChatMutation = (
  options?: UseMutationOptions<ChatResponse, Error, CreateDirectChatPayload>
) =>
  useMutation({
    mutationKey: ['create-direct-chat'],
    mutationFn: messagingApi.createDirectChat,
    ...options,
  });

export const useSendMessageMutation = (
  options?: UseMutationOptions<SendMessageResponse, Error, SendMessagePayload>
) =>
  useMutation({
    mutationKey: ['send-message'],
    mutationFn: messagingApi.sendMessage,
    ...options,
  });

export const useEditMessageMutation = (
  options?: UseMutationOptions<MessageResponse, Error, { messageId: MessageId; payload: UpdateMessagePayload }>
) =>
  useMutation({
    mutationKey: ['edit-message'],
    mutationFn: ({ messageId, payload }) => messagingApi.editMessage(messageId, payload),
    ...options,
  });

export const useDeleteMessageMutation = (
  options?: UseMutationOptions<SuccessResponse, Error, MessageId>
) =>
  useMutation({
    mutationKey: ['delete-message'],
    mutationFn: messagingApi.deleteMessage,
    ...options,
  });

export const useMuteChatMutation = (
  options?: UseMutationOptions<SuccessResponse, Error, { chatId: ChatId; mute: boolean }>
) =>
  useMutation({
    mutationKey: ['mute-chat'],
    mutationFn: ({ chatId, mute }) => messagingApi.muteChat(chatId, { mute }),
    ...options,
  });

export const useArchiveChatMutation = (
  options?: UseMutationOptions<SuccessResponse, Error, { chatId: ChatId; payload: { archive: boolean } }>
) =>
  useMutation({
    mutationKey: ['archive-chat'],
    mutationFn: ({ chatId, payload }) => messagingApi.archiveChat(chatId, payload),
    ...options,
  });

export const useAddParticipantsMutation = (
  options?: UseMutationOptions<AddParticipantsResponse, Error, { chatId: ChatId; payload: AddParticipantsPayload }>
) =>
  useMutation({
    mutationKey: ['add-participants'],
    mutationFn: ({ chatId, payload }) => messagingApi.addParticipants(chatId, payload),
    ...options,
  });

export const useUpdateChatMutation = (
  options?: UseMutationOptions<ChatResponse, Error, { chatId: ChatId; payload: UpdateChatPayload }>
) =>
  useMutation({
    mutationKey: ['update-chat'],
    mutationFn: ({ chatId, payload }) => messagingApi.updateChat(chatId, payload),
    ...options,
  });

export const useRemoveParticipantMutation = (
  options?: UseMutationOptions<SuccessResponse, Error, RemoveParticipantParams>
) =>
  useMutation({
    mutationKey: ['remove-participant'],
    mutationFn: messagingApi.removeParticipant,
    ...options,
  });

export const useChatSettingsMutation = (
  options?: UseMutationOptions<SuccessResponse, Error, { chatId: ChatId; payload: UpdateChatSettingsPayload }>
) =>
  useMutation({
    mutationKey: ['chat-settings'],
    mutationFn: ({ chatId, payload }) => messagingApi.updateChatSettings(chatId, payload),
    ...options,
  });

export const useDeleteChatMutation = (
  options?: UseMutationOptions<SuccessResponse, Error, ChatId>
) =>
  useMutation({
    mutationKey: ['delete-chat'],
    mutationFn: messagingApi.deleteChat,
    ...options,
  });

