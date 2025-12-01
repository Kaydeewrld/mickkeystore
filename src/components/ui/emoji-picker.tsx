"use client";

import React from "react";
import EmojiPicker, { EmojiClickData, Theme } from "emoji-picker-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  children: React.ReactNode;
}

export function EmojiPickerComponent({
  onEmojiSelect,
  children,
}: EmojiPickerProps) {
  const handleEmojiClick = (emojiData: EmojiClickData) => {
    onEmojiSelect(emojiData.emoji);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        className="w-auto p-0 border-none shadow-lg"
        align="start"
      >
        <div className="[&_.epr-emoji-category-label]:bg-background [&_.epr-emoji-category-label]:text-foreground [&_.epr-search-container]:bg-background [&_.epr-search-container]:border-border [&_.epr-emoji-category]:bg-background [&_.epr-emoji]:hover:bg-muted">
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            theme={Theme.AUTO}
            width={350}
            height={400}
            searchDisabled={false}
            skinTonesDisabled={false}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
