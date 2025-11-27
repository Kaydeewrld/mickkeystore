"use client";

import React, { useRef, useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  CrossConversation,
  CrossChatMessage,
  CrossMessagingConfig,
} from "./types";
import { Textarea } from "@/components/ui/textarea";

interface ChatAreaProps {
  conversation: CrossConversation | null;
  messages: CrossChatMessage[];
  isLoading?: boolean;
  isSending?: boolean;
  config: CrossMessagingConfig;
  onSendMessage: (content: string, attachments?: File[]) => void;
  onBack?: () => void;
  onViewProfile?: () => void;
  onCall?: () => void;
  showMobileBack?: boolean;
}

export function ChatArea({
  conversation,
  messages,
  isLoading = false,
  isSending = false,
  config,
  onSendMessage,
  onBack,
  onViewProfile,
  onCall,
  showMobileBack = false,
}: ChatAreaProps) {
  const [messageInput, setMessageInput] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!messageInput.trim() && selectedFiles.length === 0) return;
    onSendMessage(messageInput.trim(), selectedFiles);
    setMessageInput("");
    setSelectedFiles([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setSelectedFiles((prev) => [...prev, ...Array.from(files)]);
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "sent":
        return (
          <Icon icon="mage:check" className="h-3 w-3 text-muted-foreground" />
        );
      case "delivered":
        return (
          <div className="flex -space-x-1">
            <Icon icon="mage:check" className="h-3 w-3 text-muted-foreground" />
            <Icon icon="mage:check" className="h-3 w-3 text-muted-foreground" />
          </div>
        );
      case "read":
        return (
          <div className="flex -space-x-1">
            <Icon icon="mage:check" className="h-3 w-3 text-blue-500" />
            <Icon icon="mage:check" className="h-3 w-3 text-blue-500" />
          </div>
        );
      default:
        return null;
    }
  };

  if (!conversation) {
    return (
      <div
        className="flex-1 flex items-center justify-center"
        style={{ backgroundColor: `${config.secondaryColor}20` }}
      >
        <div className="text-center space-y-4">
          <Icon
            icon={config.platformIcon}
            className="h-20 w-20 mx-auto opacity-30"
            style={{ color: config.primaryColor }}
          />
          <h3 className="text-lg font-medium text-foreground">
            Select a conversation
          </h3>
          <p className="text-sm text-muted-foreground">
            Choose a chat from the sidebar to start messaging
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 flex flex-col h-full"
      style={{ backgroundColor: `${config.secondaryColor}15` }}
    >
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          {showMobileBack && onBack && (
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={onBack}
            >
              <Icon icon="mage:arrow-left" className="h-5 w-5" />
            </Button>
          )}

          <Avatar className="h-10 w-10">
            <AvatarImage src={conversation.avatar} alt={conversation.name} />
            <AvatarFallback style={{ backgroundColor: config.secondaryColor }}>
              {getInitials(conversation.name)}
            </AvatarFallback>
          </Avatar>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-foreground">
                {conversation.name}
              </h3>
              {config.channel === "instagram" && (
                <Badge
                  variant="secondary"
                  className="text-xs"
                  style={{ backgroundColor: config.secondaryColor }}
                >
                  <Icon icon="mdi:instagram" className="h-3 w-3 mr-1" />
                  Instagram
                </Badge>
              )}
            </div>
            {conversation.username && (
              <p className="text-xs text-muted-foreground">
                @{conversation.username}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {config.showCallButton && onCall && (
            <Button variant="ghost" size="icon" onClick={onCall}>
              <Icon icon="mage:phone" className="h-5 w-5" />
            </Button>
          )}

          {/* Action icons */}
          <Button variant="ghost" size="icon">
            <Icon icon="mage:edit-pen" className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <Icon icon="mage:image" className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <Icon
              icon="mage:flag"
              className="h-5 w-5"
              style={{ color: config.primaryColor }}
            />
          </Button>
          <Button variant="ghost" size="icon">
            <Icon icon="mage:star" className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <Icon icon="mage:archive" className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <Icon icon="mage:share" className="h-5 w-5" />
          </Button>

          {config.showProfileButton && onViewProfile && (
            <Button
              variant="outline"
              size="sm"
              onClick={onViewProfile}
              className="ml-2"
            >
              View Profile
            </Button>
          )}
        </div>
      </header>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {/* Date separator */}
          <div className="flex justify-center">
            <Badge
              variant="secondary"
              className="rounded-full px-3 py-1 text-xs"
            >
              {new Date().toLocaleDateString("en-US", {
                day: "numeric",
                month: "long",
              })}
            </Badge>
          </div>

          {/* Star conversation button */}
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              style={{
                borderColor: config.primaryColor,
                color: config.primaryColor,
              }}
            >
              Star Conversation
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex items-start gap-3",
                    i % 2 === 0 ? "justify-start" : "justify-end"
                  )}
                >
                  {i % 2 === 0 && <Skeleton className="h-8 w-8 rounded-full" />}
                  <Skeleton
                    className={cn(
                      "h-16 rounded-2xl",
                      i % 2 === 0 ? "w-64" : "w-48"
                    )}
                  />
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Icon
                icon="mage:message"
                className="h-12 w-12 mx-auto mb-2 opacity-50"
              />
              <p className="text-sm">No messages yet</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex items-end gap-2",
                  msg.type === "sent" ? "justify-end" : "justify-start"
                )}
              >
                {msg.type === "received" && (
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarImage src={msg.avatar} />
                    <AvatarFallback
                      className="text-xs"
                      style={{ backgroundColor: config.secondaryColor }}
                    >
                      {getInitials(conversation.name)}
                    </AvatarFallback>
                  </Avatar>
                )}

                <div
                  className={cn(
                    "max-w-[70%] space-y-1",
                    msg.type === "sent" && "items-end"
                  )}
                >
                  {/* Attachments */}
                  {msg.attachments?.map((att, idx) => (
                    <div key={idx} className="mb-2">
                      {att.type === "image" && (
                        <img
                          src={att.url}
                          alt="attachment"
                          className="max-w-xs rounded-lg"
                        />
                      )}
                      {att.type === "video" && (
                        <div className="relative">
                          <video
                            src={att.url}
                            className="max-w-xs rounded-lg"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-lg">
                            <Icon
                              icon="mage:play-fill"
                              className="h-12 w-12 text-white"
                            />
                          </div>
                        </div>
                      )}
                      {att.type === "audio" && (
                        <div
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-2xl min-w-[200px]",
                            msg.type === "sent"
                              ? "bg-pink-100"
                              : "bg-card border"
                          )}
                        >
                          <Button
                            size="icon"
                            className="rounded-full h-10 w-10"
                            style={{ backgroundColor: config.primaryColor }}
                          >
                            <Icon
                              icon="mage:play-fill"
                              className="h-5 w-5 text-white"
                            />
                          </Button>
                          <div className="flex-1">
                            <div className="h-8 flex items-center gap-0.5">
                              {/* Audio waveform visualization */}
                              {[...Array(20)].map((_, i) => (
                                <div
                                  key={i}
                                  className="w-1 rounded-full"
                                  style={{
                                    height: `${Math.random() * 20 + 8}px`,
                                    backgroundColor: config.primaryColor,
                                    opacity: 0.6,
                                  }}
                                />
                              ))}
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>{att.duration || "0:00"}</span>
                              <span>{att.duration || "0:00"}</span>
                            </div>
                          </div>
                        </div>
                      )}
                      {att.type === "file" && (
                        <div
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-2xl",
                            msg.type === "sent"
                              ? "bg-white/80"
                              : "bg-card border"
                          )}
                        >
                          <Icon
                            icon="mage:file"
                            className="h-10 w-10 text-muted-foreground"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {att.fileName || "Document"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              docx
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Message content */}
                  {msg.content && (
                    <div className="relative">
                      <div
                        className={cn(
                          "px-4 py-2.5 rounded-2xl",
                          msg.type === "sent"
                            ? "text-white"
                            : "bg-card border text-foreground"
                        )}
                        style={{
                          backgroundColor:
                            msg.type === "sent"
                              ? config.primaryColor
                              : undefined,
                        }}
                      >
                        <p className="text-sm whitespace-pre-wrap">
                          {msg.content}
                        </p>
                      </div>

                      {/* Reactions */}
                      {msg.reactions && msg.reactions.length > 0 && (
                        <div
                          className={cn(
                            "absolute -bottom-3 flex items-center gap-0.5 bg-card border rounded-full px-1.5 py-0.5 shadow-sm",
                            msg.type === "sent" ? "right-2" : "left-2"
                          )}
                        >
                          {msg.reactions.slice(0, 3).map((emoji, idx) => (
                            <span key={idx} className="text-sm">
                              {emoji}
                            </span>
                          ))}
                          {msg.reactions.length > 3 && (
                            <span className="text-xs text-muted-foreground ml-0.5">
                              +{msg.reactions.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Time and status */}
                  <div
                    className={cn(
                      "flex items-center gap-1 text-xs text-muted-foreground",
                      msg.type === "sent" ? "justify-end" : "justify-start"
                    )}
                  >
                    <span>{msg.time}</span>
                    {msg.type === "sent" && getStatusIcon(msg.status)}
                    {msg.type === "sent" && (
                      <span className="text-xs text-muted-foreground ml-1">
                        Sent
                      </span>
                    )}
                  </div>
                </div>

                {msg.type === "sent" && (
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarFallback
                      className="text-xs"
                      style={{ backgroundColor: config.primaryColor }}
                    >
                      You
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))
          )}

          {/* Typing indicator */}
          {isSending && (
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback
                  style={{ backgroundColor: config.secondaryColor }}
                >
                  {getInitials(conversation.name)}
                </AvatarFallback>
              </Avatar>
              <div className="bg-card border rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <span
                    className="w-2 h-2 rounded-full animate-bounce"
                    style={{
                      backgroundColor: config.primaryColor,
                      animationDelay: "0ms",
                    }}
                  />
                  <span
                    className="w-2 h-2 rounded-full animate-bounce"
                    style={{
                      backgroundColor: config.primaryColor,
                      animationDelay: "150ms",
                    }}
                  />
                  <span
                    className="w-2 h-2 rounded-full animate-bounce"
                    style={{
                      backgroundColor: config.primaryColor,
                      animationDelay: "300ms",
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Selected files preview */}
      {selectedFiles.length > 0 && (
        <div className="bg-muted/50 border-t border-border px-4 py-2">
          <div className="flex items-center gap-2 overflow-x-auto">
            {selectedFiles.map((file, index) => (
              <div key={index} className="relative flex-shrink-0 group">
                <div className="w-16 h-16 rounded-lg border bg-card flex items-center justify-center">
                  {file.type.startsWith("image/") ? (
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <Icon
                      icon="mage:file"
                      className="h-6 w-6 text-muted-foreground"
                    />
                  )}
                </div>
                <button
                  onClick={() => removeFile(index)}
                  className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Icon icon="jam:close" className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="bg-card border-t border-border p-4 flex-shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />

        <div className="flex items-end gap-3">
          <div className="flex-1 relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-1.5 rounded-full hover:bg-muted transition-colors"
              >
                <Icon
                  icon="clarity:paperclip-line"
                  className="h-5 w-5"
                  style={{ color: config.primaryColor }}
                />
              </button>
            </div>
            <Textarea
              ref={textareaRef}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Send a message..."
              rows={1}
              className={cn(
                "w-full min-h-[52px] max-h-32 py-3.5 pl-12 pr-4 rounded-2xl resize-none",
                "bg-muted/50 border border-border",
                "text-foreground placeholder:text-muted-foreground",
                "focus:outline-none focus:ring-2 focus:border-transparent"
              )}
            />
          </div>

          <div className="flex items-center gap-1 pb-1">
            <button className="p-2 rounded-full hover:bg-muted transition-colors">
              <Icon
                icon="ph:smiley"
                className="h-5 w-5"
                style={{ color: config.primaryColor }}
              />
            </button>
            <button className="p-2 rounded-full hover:bg-muted transition-colors">
              <Icon
                icon="mage:microphone"
                className="h-5 w-5"
                style={{ color: config.primaryColor }}
              />
            </button>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={
                isSending ||
                (!messageInput.trim() && selectedFiles.length === 0)
              }
              className="rounded-full px-4 gap-1.5 text-white"
              style={{ backgroundColor: config.primaryColor }}
            >
              Send
              <Icon icon="mage:send" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
