"use client";

import { useState, useMemo } from "react";
import { Icon } from "@iconify/react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  type ChatResponse,
  useAddParticipantsMutation,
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

export function ChatInfoPanelContent({
  selectedChat,
}: {
  selectedChat: ChatResponse["data"];
  isUserOnline?: (userId: string) => boolean;
}) {
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);

  // Get existing participant IDs
  const existingParticipantIds = useMemo(
    () => selectedChat.participants.map((p) => p.user._id),
    [selectedChat.participants]
  );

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
              <p className="text-sm text-muted-foreground">
                No attachments yet
              </p>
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
                  {selectedChat.participants.map((participant, index) => (
                    <div
                      key={`${participant.user._id}-${index}`}
                      className="flex items-center gap-3"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {participant.user.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-foreground truncate">
                        {participant.user.name}
                      </span>
                      {selectedChat.admins.includes(participant.user._id) && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          Admin
                        </Badge>
                      )}
                    </div>
                  ))}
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
