import {
  UseMutationOptions,
  UseQueryOptions,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import { api } from "./apiService";
import { createServerApiService } from "./serverApiService";

// ---------------------------------------------------------------------------
// 🔧 Types
// ---------------------------------------------------------------------------

export type MessageChannel = "whatsapp" | "instagram";

export type MessageLabel = "pending" | "sent" | "delivered" | "read" | "failed";

export interface CrossMessage {
  _id: string;
  channel: MessageChannel;
  from: string;
  to: string;
  content: string;
  labels: MessageLabel[];
  starred: boolean;
  important: boolean;
  status?: string;
  timestamp?: string;
  messageType?: string;
  mediaId?: string;
  externalId?: string;
}

// ---------------------------------------------------------------------------
// 📡 Request/Response Types
// ---------------------------------------------------------------------------

// POST /api/messages - Send a message
export interface SendCrossMessagePayload {
  channel: MessageChannel;
  from: string;
  to: string;
  content: string;
  labels?: MessageLabel[];
  starred?: boolean;
  important?: boolean;
  mediaId?: string;
  mediaType?: "image" | "video" | "audio" | "document";
  caption?: string;
  filename?: string;
}

export interface SendCrossMessageResponse {
  success: boolean;
  message: CrossMessage;
  whatsappResponse?: {
    messaging_product: string;
    contacts: Array<{
      input: string;
      wa_id: string;
    }>;
    messages: Array<{
      id: string;
    }>;
  };
}

// GET /api/messages - Fetch messages
export interface GetCrossMessagesQuery {
  channel?: MessageChannel;
  label?: MessageLabel;
  from?: string;
  to?: string;
}

export interface GetCrossMessagesResponse {
  success: boolean;
  messages: CrossMessage[];
}

// POST /api/messages/webhook/instagram - Instagram webhook
export interface InstagramWebhookContact {
  username: string;
  ig_user: string;
  id: string;
}

export interface InstagramWebhookMessage {
  from: string;
  id: string;
  timestamp: string;
  text?: {
    body: string;
  };
  type: string;
}

export interface InstagramWebhookValue {
  messaging_product: "instagram";
  contacts: InstagramWebhookContact[];
  messages: InstagramWebhookMessage[];
}

export interface InstagramWebhookChange {
  value: InstagramWebhookValue;
}

export interface InstagramWebhookEntry {
  id: string;
  changes: InstagramWebhookChange[];
}

export interface InstagramWebhookPayload {
  object: "instagram";
  entry: InstagramWebhookEntry[];
}

export interface InstagramWebhookResponse {
  success: boolean;
  message: string;
}

// Error response
export interface CrossMessagingErrorResponse {
  success: false;
  error?: string;
  message?: string;
}

// ---------------------------------------------------------------------------
// 🧭 Client-side API calls
// ---------------------------------------------------------------------------

const baseUrl = "/messages";

// WhatsApp Media Types
export interface UploadMediaResponse {
  success: boolean;
  mediaId: string;
  message: string;
  details: {
    filename: string;
    size: number;
    mimeType: string;
    mediaType: string;
  };
}

export interface GetMediaUrlResponse {
  success: boolean;
  data: {
    messaging_product: string;
    url: string;
    mime_type: string;
    sha256: string;
    file_size: number;
    id: string;
  };
}

export interface SendMediaMessagePayload {
  channel: "whatsapp";
  from: string;
  to: string;
  mediaId: string;
  mediaType: "image" | "video" | "audio" | "document";
  caption?: string;
  filename?: string;
}

export const crossMessagingApi = {
  /**
   * Send a message via WhatsApp or Instagram
   * POST /api/messages
   */
  sendMessage: (payload: SendCrossMessagePayload) =>
    api
      .post<SendCrossMessageResponse>(baseUrl, payload)
      .then((res) => res.data),

  /**
   * Fetch messages filtered by channel, label, sender, or recipient
   * GET /api/messages
   */
  getMessages: (params?: GetCrossMessagesQuery) =>
    api
      .get<GetCrossMessagesResponse>(baseUrl, { params })
      .then((res) => res.data),

  verifyInstagramConnection: () =>
    api
      .get<{ success: boolean; message?: string; error?: string }>(
        `${baseUrl}/verify/instagram`
      )
      .then((res) => res.data),

  /**
   * Instagram webhook event handler
   * POST /api/messages/webhook/instagram
   */
  handleInstagramWebhook: (payload: InstagramWebhookPayload) =>
    api
      .post<InstagramWebhookResponse>(`${baseUrl}/webhook/instagram`, payload)
      .then((res) => res.data),

  /**
   * Upload media file to WhatsApp
   * POST /api/messages/media/upload
   */
  uploadMedia: (file: File, mediaType?: string) => {
    const formData = new FormData();
    formData.append("file", file);
    if (mediaType) {
      formData.append("mediaType", mediaType);
    }
    return api
      .post<UploadMediaResponse>(`${baseUrl}/media/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((res) => res.data);
  },

  /**
   * Get media URL from media ID
   * GET /api/messages/media/{mediaId}
   */
  getMediaUrl: (mediaId: string) =>
    api
      .get<GetMediaUrlResponse>(`${baseUrl}/media/${mediaId}`)
      .then((res) => res.data),

  /**
   * Send media message via WhatsApp
   * POST /api/messages/media/send
   */
  sendMediaMessage: (payload: SendMediaMessagePayload) =>
    api
      .post<SendCrossMessageResponse>(`${baseUrl}/media/send`, payload)
      .then((res) => res.data),

  /**
   * Download media file
   * GET /api/messages/media/{mediaId}/download
   */
  downloadMedia: (mediaId: string) =>
    api.get(`${baseUrl}/media/${mediaId}/download`, {
      responseType: "blob",
    }),

  /**
   * Delete media from WhatsApp
   * DELETE /api/messages/media/{mediaId}
   */
  deleteMedia: (mediaId: string) =>
    api.delete<{ success: boolean; data: { success: boolean } }>(
      `${baseUrl}/media/${mediaId}`
    ),
};

// ---------------------------------------------------------------------------
// 🖥️ Server-side API helpers
// ---------------------------------------------------------------------------

export const crossMessagingServerApi = {
  getMessages: async (params?: GetCrossMessagesQuery) => {
    const serverApi = await createServerApiService();
    const response = await serverApi.get<GetCrossMessagesResponse>(baseUrl, {
      params,
    });
    return response.data;
  },
};

// ---------------------------------------------------------------------------
// 🎣 React Query Hooks
// ---------------------------------------------------------------------------

/**
 * Hook to fetch cross-platform messages
 */
export const useCrossMessagesQuery = (
  params?: GetCrossMessagesQuery,
  options?: UseQueryOptions<GetCrossMessagesResponse, Error>
) =>
  useQuery({
    queryKey: ["cross-messages", params],
    queryFn: () => crossMessagingApi.getMessages(params),
    ...options,
  });

/**
 * Hook to fetch WhatsApp messages
 */
export const useWhatsAppMessagesQuery = (
  params?: Omit<GetCrossMessagesQuery, "channel">,
  options?: UseQueryOptions<GetCrossMessagesResponse, Error>
) =>
  useQuery({
    queryKey: ["whatsapp-messages", params],
    queryFn: () =>
      crossMessagingApi.getMessages({ ...params, channel: "whatsapp" }),
    ...options,
  });

/**
 * Hook to fetch Instagram messages
 */
export const useInstagramMessagesQuery = (
  params?: Omit<GetCrossMessagesQuery, "channel">,
  options?: UseQueryOptions<GetCrossMessagesResponse, Error>
) =>
  useQuery({
    queryKey: ["instagram-messages", params],
    queryFn: () =>
      crossMessagingApi.getMessages({ ...params, channel: "instagram" }),
    ...options,
  });

/**
 * Hook to send a cross-platform message
 */
export const useSendCrossMessageMutation = (
  options?: UseMutationOptions<
    SendCrossMessageResponse,
    Error,
    SendCrossMessagePayload
  >
) =>
  useMutation({
    mutationKey: ["send-cross-message"],
    mutationFn: crossMessagingApi.sendMessage,
    ...options,
  });

/**
 * Hook to send a WhatsApp message
 */
export const useSendWhatsAppMessageMutation = (
  options?: UseMutationOptions<
    SendCrossMessageResponse,
    Error,
    Omit<SendCrossMessagePayload, "channel">
  >
) =>
  useMutation({
    mutationKey: ["send-whatsapp-message"],
    mutationFn: (payload) =>
      crossMessagingApi.sendMessage({ ...payload, channel: "whatsapp" }),
    ...options,
  });

/**
 * Hook to send an Instagram message
 */
export const useSendInstagramMessageMutation = (
  options?: UseMutationOptions<
    SendCrossMessageResponse,
    Error,
    Omit<SendCrossMessagePayload, "channel">
  >
) =>
  useMutation({
    mutationKey: ["send-instagram-message"],
    mutationFn: (payload) =>
      crossMessagingApi.sendMessage({ ...payload, channel: "instagram" }),
    ...options,
  });

/**
 * Hook to handle Instagram webhook (typically used server-side, but available for testing)
 */
export const useInstagramWebhookMutation = (
  options?: UseMutationOptions<
    InstagramWebhookResponse,
    Error,
    InstagramWebhookPayload
  >
) =>
  useMutation({
    mutationKey: ["instagram-webhook"],
    mutationFn: crossMessagingApi.handleInstagramWebhook,
    ...options,
  });

/**
 * Hook to upload media to WhatsApp
 */
export const useUploadWhatsAppMediaMutation = (
  options?: UseMutationOptions<UploadMediaResponse, Error, { file: File; mediaType?: string }>
) =>
  useMutation({
    mutationKey: ["upload-whatsapp-media"],
    mutationFn: ({ file, mediaType }) =>
      crossMessagingApi.uploadMedia(file, mediaType),
    ...options,
  });

/**
 * Hook to get media URL from media ID
 * Only fetches when enabled is true (on-demand)
 */
export const useGetWhatsAppMediaUrl = (
  mediaId: string | undefined,
  enabled: boolean = true
) =>
  useQuery({
    queryKey: ["whatsapp-media-url", mediaId],
    queryFn: () => {
      if (!mediaId) throw new Error("Media ID is required");
      return crossMessagingApi.getMediaUrl(mediaId);
    },
    enabled: !!mediaId && enabled,
    staleTime: 1000 * 60 * 4, // 4 minutes (URLs expire after 5 minutes)
    retry: 1, // Only retry once if URL expires
  });

/**
 * Hook to send media message via WhatsApp
 */
export const useSendWhatsAppMediaMessageMutation = (
  options?: UseMutationOptions<
    SendCrossMessageResponse,
    Error,
    SendMediaMessagePayload
  >
) =>
  useMutation({
    mutationKey: ["send-whatsapp-media-message"],
    mutationFn: crossMessagingApi.sendMediaMessage,
    ...options,
  });

