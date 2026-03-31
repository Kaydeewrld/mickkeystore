"use client";

import { useState, useMemo } from "react";
import { Icon } from "@iconify/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  type ChatResponse,
  useAddParticipantsMutation,
  useChatMessagesQuery,
} from "@/api/messagingApi";
import { useAuth } from "@/hooks/useAuth";
import { useEmployees } from "@/app/dashboard/super-admin/hooks/useEmployees";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

import {
  getChatAvatar,
  getChatDisplayName,
  getChatInitials,
} from "./chat-helpers";

interface ChatInfoPanelProps {
  selectedChat?: ChatResponse["data"];
  isUserOnline?: (userId: string) => boolean;
}

// Add Member Modal Component
function AddMemberModal({
  isOpen,
  onClose,
  chatId,
  existingParticipantIds,
}: {
  isOpen: boolean;
  onClose: () => void;
  chatId: string;
  existingParticipantIds: string[];
}) {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const { employees, loading: employeesLoading } = useEmployees({
    limit: 100,
  });

  const { mutateAsync: addParticipants, isPending: isAdding } =
    useAddParticipantsMutation();

  // Filter employees: exclude current user and existing participants
  const availableEmployees = useMemo(() => {
    if (!employees || !user) return [];
    return employees.filter(
      (employee) =>
        employee._id !== user._id &&
        !existingParticipantIds.includes(employee._id)
    );
  }, [employees, user, existingParticipantIds]);

  // Filter employees by search
  const filteredEmployees = useMemo(() => {
    if (!search.trim()) return availableEmployees;
    const query = search.toLowerCase();
    return availableEmployees.filter((employee) =>
      [employee.name, employee.email, employee.staffId]
        .filter(Boolean)
        .some((field) => field?.toLowerCase().includes(query))
    );
  }, [availableEmployees, search]);

  const handleToggleEmployee = (employeeId: string) => {
    setSelectedEmployeeIds((prev) =>
      prev.includes(employeeId)
        ? prev.filter((id) => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  const handleAddMembers = async () => {
    if (selectedEmployeeIds.length === 0) {
      toast.error("Please select at least one member to add");
      return;
    }

    try {
      await addParticipants({
        chatId,
        payload: { participants: selectedEmployeeIds },
      });
      toast.success("Members added successfully");
      // Invalidate chats query to refresh the chat data
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      // Reset and close
      setSelectedEmployeeIds([]);
      setSearch("");
      onClose();
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : (error as { response?: { data?: { message?: string } } })?.response
              ?.data?.message || "Failed to add members";
      toast.error(errorMessage);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Add Members</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Select employees to add to this group chat
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search Input */}
          <Input
            placeholder="Search employees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border-input bg-card"
          />

          {/* Employees List */}
          <ScrollArea className="h-[300px] border border-border rounded-md p-4">
            {employeesLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <Skeleton className="h-4 flex-1" />
                  </div>
                ))}
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Icon
                  icon="mage:users"
                  className="h-12 w-12 mx-auto mb-2 opacity-50"
                />
                <p>
                  {search.trim()
                    ? "No employees found matching your search"
                    : "No employees available to add"}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredEmployees.map((employee) => (
                  <div
                    key={employee._id}
                    className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer"
                    onClick={() => handleToggleEmployee(employee._id)}
                  >
                    <Checkbox
                      checked={selectedEmployeeIds.includes(employee._id)}
                      onCheckedChange={() => handleToggleEmployee(employee._id)}
                    />
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {employee.name?.slice(0, 2).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {employee.name}
                      </p>
                      {employee.email && (
                        <p className="text-xs text-muted-foreground truncate">
                          {employee.email}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {selectedEmployeeIds.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {selectedEmployeeIds.length} member
              {selectedEmployeeIds.length !== 1 ? "s" : ""} selected
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedEmployeeIds([]);
              setSearch("");
              onClose();
            }}
            disabled={isAdding}
          >
            Cancel
          </Button>
          <Button
            onClick={handleAddMembers}
            disabled={isAdding || selectedEmployeeIds.length === 0}
            className="bg-primary hover:bg-primary/90"
          >
            {isAdding ? (
              <>
                <Icon
                  icon="mage:refresh"
                  className="h-4 w-4 mr-2 animate-spin"
                />
                Adding...
              </>
            ) : (
              <>
                <Icon icon="mage:check" className="h-4 w-4 mr-2" />
                Add{" "}
                {selectedEmployeeIds.length > 0 &&
                  `(${selectedEmployeeIds.length})`}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Helper functions to determine file types
const isImageFile = (fileType: string) =>
  fileType.startsWith("image/") ||
  ["jpg", "jpeg", "png", "gif", "webp"].includes(fileType.toLowerCase());

const isVideoFile = (fileType: string) =>
  fileType.startsWith("video/") ||
  ["mp4", "webm", "ogg", "mov"].includes(fileType.toLowerCase());

const isAudioFile = (fileType: string) =>
  fileType.startsWith("audio/") ||
  ["mp3", "wav", "ogg", "m4a", "webm"].includes(fileType.toLowerCase());

export function ChatInfoPanelContent({
  selectedChat,
}: {
  selectedChat: ChatResponse["data"];
  isUserOnline?: (userId: string) => boolean;
}) {
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);

  // Get existing participant IDs
  const existingParticipantIds = useMemo(
    () => selectedChat.participants?.map((p) => p?.user?._id).filter(Boolean) as string[],
    [selectedChat.participants]
  );

  // Fetch messages to get attachments
  const messageQueryParams = useMemo(() => ({ page: 1, limit: 100 }), []);
  const chatId = selectedChat._id ?? "";

  const { data: messagesData, isLoading: messagesLoading } =
    useChatMessagesQuery(chatId, messageQueryParams, {
      enabled: Boolean(selectedChat),
    });

  const messages = useMemo(
    () => messagesData?.data?.messages ?? [],
    [messagesData?.data?.messages]
  );

  // Extract all attachments from all messages
  const allAttachments = useMemo(() => {
    const attachments: Array<{
      fileUrl: string;
      fileName: string;
      fileType: string;
      messageId: string;
      createdAt: string;
    }> = [];

    messages.forEach((message) => {
      if (message.attachments && message.attachments.length > 0) {
        message.attachments.forEach((attachment) => {
          attachments.push({
            fileUrl: attachment.fileUrl,
            fileName: attachment.fileName,
            fileType: attachment.fileType,
            messageId: message._id,
            createdAt: message.createdAt,
          });
        });
      }
    });

    // Sort by creation date (newest first)
    return attachments.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [messages]);

  // Group attachments by type
  const attachmentsByType = useMemo(() => {
    return {
      images: allAttachments.filter((att) => isImageFile(att.fileType)),
      videos: allAttachments.filter((att) => isVideoFile(att.fileType)),
      audio: allAttachments.filter((att) => isAudioFile(att.fileType)),
      files: allAttachments.filter(
        (att) =>
          !isImageFile(att.fileType) &&
          !isVideoFile(att.fileType) &&
          !isAudioFile(att.fileType)
      ),
    };
  }, [allAttachments]);

  return (
    <>
      <div className="flex flex-col h-full">
        <div className="p-6 text-center border-b border-border">
          <Avatar className="h-20 w-20 mx-auto mb-4">
            <AvatarImage src={getChatAvatar() || ""} />
            <AvatarFallback className="bg-primary/10 text-primary text-lg">
              {getChatInitials(selectedChat)}
            </AvatarFallback>
          </Avatar>
          <h3 className="font-semibold text-foreground">
            {/* {getChatDisplayName(selectedChat)} */}
            {selectedChat.chatType === "group"
              ? selectedChat.description
              : getChatDisplayName(selectedChat)}
          </h3>
          {/* <p className="text-sm text-muted-foreground">
            {selectedChat.description || "No description"}
          </p> */}
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-6">
            <section>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-foreground">Attachments</h4>
                <Icon
                  icon="mage:chevron-down"
                  className="h-4 w-4 text-muted-foreground"
                />
              </div>
              {messagesLoading ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : allAttachments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No attachments yet
                </p>
              ) : (
                <div className="space-y-4">
                  {/* Images */}
                  {attachmentsByType.images.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">
                        Images ({attachmentsByType.images.length})
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {attachmentsByType.images
                          .slice(0, 9)
                          .map((attachment, idx) => (
                            <a
                              key={`${attachment.messageId}-${idx}`}
                              href={attachment.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="relative aspect-square rounded-md overflow-hidden border border-border hover:opacity-90 transition-opacity group"
                            >
                              <img
                                src={attachment.fileUrl}
                                alt={attachment.fileName}
                                className="w-full h-full object-cover"
                              />
                              {attachmentsByType.images.length > 9 &&
                                idx === 8 && (
                                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                    <span className="text-xs text-white font-medium">
                                      +{attachmentsByType.images.length - 9}
                                    </span>
                                  </div>
                                )}
                            </a>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Videos */}
                  {attachmentsByType.videos.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">
                        Videos ({attachmentsByType.videos.length})
                      </p>
                      <div className="space-y-2">
                        {attachmentsByType.videos
                          .slice(0, 5)
                          .map((attachment, idx) => (
                            <a
                              key={`${attachment.messageId}-${idx}`}
                              href={attachment.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 rounded-md border border-border hover:bg-muted/50 transition-colors group"
                            >
                              <div className="relative w-12 h-12 rounded overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
                                <Icon
                                  icon="mage:video"
                                  className="h-6 w-6 text-muted-foreground"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">
                                  {attachment.fileName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Video
                                </p>
                              </div>
                              <Icon
                                icon="mage:download"
                                className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                              />
                            </a>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Audio */}
                  {attachmentsByType.audio.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">
                        Audio ({attachmentsByType.audio.length})
                      </p>
                      <div className="space-y-2">
                        {attachmentsByType.audio
                          .slice(0, 5)
                          .map((attachment, idx) => (
                            <a
                              key={`${attachment.messageId}-${idx}`}
                              href={attachment.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 rounded-md border border-border hover:bg-muted/50 transition-colors group"
                            >
                              <div className="w-12 h-12 rounded bg-muted flex items-center justify-center flex-shrink-0">
                                <Icon
                                  icon="mage:music"
                                  className="h-6 w-6 text-muted-foreground"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">
                                  {attachment.fileName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Audio
                                </p>
                              </div>
                              <Icon
                                icon="mage:download"
                                className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                              />
                            </a>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Files */}
                  {attachmentsByType.files.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">
                        Files ({attachmentsByType.files.length})
                      </p>
                      <div className="space-y-2">
                        {attachmentsByType.files
                          .slice(0, 10)
                          .map((attachment, idx) => (
                            <a
                              key={`${attachment.messageId}-${idx}`}
                              href={attachment.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-2 rounded-md border border-border hover:bg-muted/50 transition-colors group"
                            >
                              <div className="w-12 h-12 rounded bg-muted flex items-center justify-center flex-shrink-0">
                                <Icon
                                  icon="mage:file"
                                  className="h-6 w-6 text-muted-foreground"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">
                                  {attachment.fileName}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {attachment.fileType}
                                </p>
                              </div>
                              <Icon
                                icon="mage:download"
                                className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                              />
                            </a>
                          ))}
                        {attachmentsByType.files.length > 10 && (
                          <p className="text-xs text-muted-foreground text-center pt-2">
                            +{attachmentsByType.files.length - 10} more files
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {selectedChat.chatType === "group" && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-foreground">Members</h4>
                  <Icon
                    icon="mage:chevron-down"
                    className="h-4 w-4 text-muted-foreground"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mb-4"
                  onClick={() => setIsAddMemberModalOpen(true)}
                >
                  <Icon icon="mage:plus" className="h-4 w-4 mr-2" />
                  Add Member
                </Button>
                <div className="space-y-3">
                  {selectedChat.participants?.map((participant, index) => {
                    const userId = participant?.user?._id;
                    const userName = participant?.user?.name || "Unknown";
                    if (!userId) return null;
                    return (
                    <div
                      key={`${userId}-${index}`}
                      className="flex items-center gap-3"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {userName.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-foreground truncate">
                        {userName}
                      </span>
                      {selectedChat.admins?.includes(userId) && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          Admin
                        </Badge>
                      )}
                    </div>
                  )})}
                </div>
              </section>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Add Member Modal */}
      <AddMemberModal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        chatId={selectedChat._id}
        existingParticipantIds={existingParticipantIds}
      />
    </>
  );
}

export default function ChatInfoPanel({
  selectedChat,
  isUserOnline,
}: ChatInfoPanelProps) {
  return (
    <aside className="hidden lg:flex w-80 border-l border-border bg-card flex-col sticky top-0 h-full">
      {selectedChat ? (
        <ChatInfoPanelContent
          selectedChat={selectedChat}
          isUserOnline={isUserOnline}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
          Select a chat to view details
        </div>
      )}
    </aside>
  );
}
