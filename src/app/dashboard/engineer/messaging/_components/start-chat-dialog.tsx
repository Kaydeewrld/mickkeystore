"use client";

import { useMemo, useState } from "react";
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";

import { useMessagingStore } from "@/stores/messaging-store";
import {
  useCreateDirectChatMutation,
  useCreateGroupChatMutation,
} from "@/api/messagingApi";
import { useEmployees } from "@/app/dashboard/super-admin/hooks/useEmployees";
import { cn } from "@/lib/utils";

const getInitialsFromName = (name?: string) => {
  if (!name) return "MS";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

type ChatMode = "direct" | "group";

interface SelectedEmployee {
  _id: string;
  name: string;
}

export function StartChatDialog() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<ChatMode>("direct");

  // Group chat specific state
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [selectedEmployees, setSelectedEmployees] = useState<
    SelectedEmployee[]
  >([]);

  const { employees, loading: employeesLoading } = useEmployees({
    limit: 100,
  });

  const { setSelectedChatId, setShowRightPanel } = useMessagingStore();
  const queryClient = useQueryClient();

  const { mutateAsync: createDirectChat, isPending: creatingDirectChat } =
    useCreateDirectChatMutation();
  const { mutateAsync: createGroupChat, isPending: creatingGroupChat } =
    useCreateGroupChatMutation();

  const isCreating = creatingDirectChat || creatingGroupChat;

  const filteredEmployees = useMemo(() => {
    if (!search.trim()) return employees;
    const query = search.toLowerCase();
    return employees.filter((employee) =>
      [employee.name, employee.email, employee.staffId]
        .filter(Boolean)
        .some((field) => field?.toLowerCase().includes(query))
    );
  }, [employees, search]);

  const handleStartDirectChat = async (
    participantId: string,
    participantName: string
  ) => {
    try {
      const response = await createDirectChat({ participantId });
      const newChat = response.data;

      if (newChat?._id) {
        setSelectedChatId(newChat._id);
        setShowRightPanel(true);
        await queryClient.invalidateQueries({ queryKey: ["chats"] });
        toast.success(`Started chat with ${participantName}`);
        handleClose();
      } else {
        throw new Error("Invalid chat response");
      }
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Failed to start chat. Please try again.");
      }
    }
  };

  const handleCreateGroupChat = async () => {
    if (!groupName.trim()) {
      toast.error("Please enter a group name");
      return;
    }

    if (selectedEmployees.length < 2) {
      toast.error("Please select at least 2 participants for a group chat");
      return;
    }

    try {
      const response = await createGroupChat({
        name: groupName.trim(),
        description: groupDescription.trim() || undefined,
        participants: selectedEmployees.map((e) => e._id),
      });
      const newChat = response.data;

      if (newChat?._id) {
        setSelectedChatId(newChat._id);
        setShowRightPanel(true);
        await queryClient.invalidateQueries({ queryKey: ["chats"] });
        toast.success(`Created group "${groupName}"`);
        handleClose();
      } else {
        throw new Error("Invalid chat response");
      }
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Failed to create group. Please try again.");
      }
    }
  };

  const handleToggleEmployee = (employee: { _id: string; name: string }) => {
    setSelectedEmployees((prev) => {
      const isSelected = prev.some((e) => e._id === employee._id);
      if (isSelected) {
        return prev.filter((e) => e._id !== employee._id);
      }
      return [...prev, { _id: employee._id, name: employee.name }];
    });
  };

  const handleRemoveEmployee = (employeeId: string) => {
    setSelectedEmployees((prev) => prev.filter((e) => e._id !== employeeId));
  };

  const handleClose = () => {
    setOpen(false);
    // Reset state after dialog closes
    setTimeout(() => {
      setSearch("");
      setMode("direct");
      setGroupName("");
      setGroupDescription("");
      setSelectedEmployees([]);
    }, 200);
  };

  const handleModeChange = (newMode: string) => {
    setMode(newMode as ChatMode);
    setSelectedEmployees([]);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => (isOpen ? setOpen(true) : handleClose())}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full justify-center gap-2">
          <Icon icon="mage:conversation" className="h-4 w-4" />
          New Chat
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader className="space-y-1">
          <DialogTitle>Start a new chat</DialogTitle>
          <DialogDescription>
            {mode === "direct"
              ? "Choose a teammate to start chatting with."
              : "Create a group chat with multiple teammates."}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={mode} onValueChange={handleModeChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="direct" className="gap-2">
              <Icon icon="mage:user" className="h-4 w-4" />
              Direct
            </TabsTrigger>
            <TabsTrigger value="group" className="gap-2">
              <Icon icon="mage:users" className="h-4 w-4" />
              Group
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="space-y-4">
          {mode === "group" && (
            <div className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="group-name">Group Name *</Label>
                <Input
                  id="group-name"
                  placeholder="Enter group name..."
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="bg-background"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="group-description">
                  Description (optional)
                </Label>
                <Textarea
                  id="group-description"
                  placeholder="What is this group about?"
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  className="bg-background resize-none"
                  rows={2}
                />
              </div>

              {selectedEmployees.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Selected ({selectedEmployees.length})</Label>
                  <div className="flex flex-wrap gap-2">
                    {selectedEmployees.map((employee) => (
                      <Badge
                        key={employee._id}
                        variant="secondary"
                        className="gap-1 pr-1"
                      >
                        {employee.name}
                        <button
                          type="button"
                          onClick={() => handleRemoveEmployee(employee._id)}
                          className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5"
                        >
                          <Icon icon="mage:close" className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <Input
            placeholder="Search teammates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-background"
          />

          <ScrollArea className="h-64 pr-2">
            {employeesLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, index) => (
                  <div key={index} className="flex items-center gap-3">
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
                No teammates found
              </div>
            ) : (
              <div className="space-y-1">
                {filteredEmployees.map((employee) => {
                  const isSelected = selectedEmployees.some(
                    (e) => e._id === employee._id
                  );

                  if (mode === "direct") {
                    return (
                      <div
                        key={employee._id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-transparent p-2 hover:border-border"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src="" alt={employee.name} />
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {getInitialsFromName(employee.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">
                              {employee.name}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {employee.email}
                            </p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          disabled={isCreating}
                          onClick={() =>
                            handleStartDirectChat(employee._id, employee.name)
                          }
                        >
                          {creatingDirectChat ? "Starting..." : "Chat"}
                        </Button>
                      </div>
                    );
                  }

                  // Group mode - show checkboxes
                  return (
                    <button
                      key={employee._id}
                      type="button"
                      onClick={() => handleToggleEmployee(employee)}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-lg border p-2 text-left transition-colors",
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "border-transparent hover:border-border"
                      )}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => handleToggleEmployee(employee)}
                        className="pointer-events-none"
                      />
                      <Avatar className="h-10 w-10">
                        <AvatarImage src="" alt={employee.name} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {getInitialsFromName(employee.name)}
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
                      {isSelected && (
                        <Icon
                          icon="mage:check"
                          className="h-4 w-4 text-primary flex-shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>

        {mode === "group" && (
          <DialogFooter>
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateGroupChat}
              disabled={
                isCreating || !groupName.trim() || selectedEmployees.length < 2
              }
            >
              {creatingGroupChat ? (
                <>
                  <Icon
                    icon="mage:loader"
                    className="h-4 w-4 mr-2 animate-spin"
                  />
                  Creating...
                </>
              ) : (
                <>
                  <Icon icon="mage:users" className="h-4 w-4 mr-2" />
                  Create Group ({selectedEmployees.length})
                </>
              )}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
