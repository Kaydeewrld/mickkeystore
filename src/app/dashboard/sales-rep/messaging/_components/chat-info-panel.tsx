"use client";

import { Icon } from "@iconify/react";

import { type ChatResponse } from "@/api/messagingApi";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

import {
  getChatAvatar,
  getChatDisplayName,
  getChatInitials,
} from "./chat-helpers";

interface ChatInfoPanelProps {
  selectedChat?: ChatResponse["data"];
  isUserOnline?: (userId: string) => boolean;
}

export function ChatInfoPanelContent({
  selectedChat,
  isUserOnline,
}: {
  selectedChat: ChatResponse["data"];
  isUserOnline?: (userId: string) => boolean;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-6 text-center border-b border-border">
        <Avatar className="h-20 w-20 mx-auto mb-4">
          <AvatarImage src={getChatAvatar() || ""} />
          <AvatarFallback className="bg-primary/10 text-primary text-lg">
            {getChatInitials(selectedChat)}
          </AvatarFallback>
        </Avatar>
        <h3 className="font-semibold text-foreground">
          {getChatDisplayName(selectedChat)}
        </h3>
        <p className="text-sm text-muted-foreground">
          {selectedChat.description || "No description"}
        </p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          <section>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-foreground">Attachments</h4>
              <Icon icon="mage:chevron-down" className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">No attachments yet</p>
          </section>

          {selectedChat.chatType === "group" && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-foreground">Members</h4>
                <Icon icon="mage:chevron-down" className="h-4 w-4 text-muted-foreground" />
              </div>
              <Button variant="outline" size="sm" className="w-full mb-4">
                <Icon icon="mage:plus" className="h-4 w-4 mr-2" />
                Add Member
              </Button>
              <div className="space-y-3">
                {selectedChat.participants.map((participant, index) => (
                  <div
                    key={`${participant.user}-${index}`}
                    className="flex items-center gap-3"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {typeof participant.user === "string"
                          ? participant.user.slice(0, 2).toUpperCase()
                          : "US"}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm text-foreground truncate">
                      {typeof participant.user === "string"
                        ? participant.user
                        : "Member"}
                    </span>
                    {selectedChat.admins.includes(
                      typeof participant.user === "string"
                        ? participant.user
                        : ""
                    ) && (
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
  );
}

export default function ChatInfoPanel({ selectedChat, isUserOnline }: ChatInfoPanelProps) {
  return (
    <aside className="hidden lg:flex w-80 border-l border-border bg-card flex-col sticky top-0 h-full">
      {selectedChat ? (
        <ChatInfoPanelContent selectedChat={selectedChat} isUserOnline={isUserOnline} />
      ) : (
        <div className="flex-1 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
          Select a chat to view details
        </div>
      )}
    </aside>
  );
}


