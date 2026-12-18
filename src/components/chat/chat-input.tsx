"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AtSign, Loader2, Send, Smile } from "lucide-react";
import EmojiPicker, { QUICK_EMOJIS } from "./emoji-picker";
import MentionPopup, { InternProfile } from "./mention-popup";

const MAX_LENGTH = 2000;

type Props = {
  interns: InternProfile[];
  onSendMessage: (content: string, mentions: string[]) => Promise<boolean>;
  disabled?: boolean;
  insertSignal?: { id: number; text: string } | null;
};

export default function ChatInput({
  interns,
  onSendMessage,
  disabled,
  insertSignal,
}: Props) {
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Mention state
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionFilter, setMentionFilter] = useState("");
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mentionStartPos, setMentionStartPos] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastSignalIdRef = useRef<number | null>(null);

  const filteredInterns = useMemo(() => {
    const q = mentionFilter.toLowerCase().trim();
    return interns.filter((i) => i.nama.toLowerCase().includes(q));
  }, [interns, mentionFilter]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 130)}px`;
  }, [content]);

  // Handle external insert (e.g. clicking @ on members list)
  useEffect(() => {
    if (!insertSignal || insertSignal.id === lastSignalIdRef.current) return;
    lastSignalIdRef.current = insertSignal.id;

    setContent((prev) => {
      const needsSpace = prev.length > 0 && !/\s$/.test(prev);
      const next = `${prev}${needsSpace ? " " : ""}${insertSignal.text}`;
      return next.slice(0, MAX_LENGTH);
    });
    setMentionOpen(false);
    setShowEmojiPicker(false);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const end = el.value.length;
      el.setSelectionRange(end, end);
    });
  }, [insertSignal]);

  const insertTextAtCursor = (textToInsert: string) => {
    if (disabled || sending) return;
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => (prev + textToInsert).slice(0, MAX_LENGTH));
      return;
    }

    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const newContent = (content.slice(0, start) + textToInsert + content.slice(end)).slice(
      0,
      MAX_LENGTH
    );

    setContent(newContent);

    requestAnimationFrame(() => {
      el.focus();
      const nextPos = Math.min(start + textToInsert.length, newContent.length);
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  const handleOpenMentionButton = () => {
    if (disabled || sending) return;
    setShowEmojiPicker(false);
    const el = textareaRef.current;
    const start = el?.selectionStart ?? content.length;
    const charBefore = start > 0 ? content[start - 1] : " ";
    const insertStr = charBefore === " " || charBefore === "\n" ? "@" : " @";
    const atPos = start + (insertStr.length - 1);

    insertTextAtCursor(insertStr);
    setMentionOpen(true);
    setMentionFilter("");
    setMentionStartPos(atPos);
    setMentionIndex(0);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const cursorPos = e.target.selectionStart;
    setContent(val);

    const textBeforeCursor = val.slice(0, cursorPos);
    const lastAtPos = textBeforeCursor.lastIndexOf("@");

    if (lastAtPos !== -1) {
      const charBeforeAt = lastAtPos > 0 ? textBeforeCursor[lastAtPos - 1] : " ";
      if (charBeforeAt === " " || charBeforeAt === "\n" || lastAtPos === 0) {
        const query = textBeforeCursor.slice(lastAtPos + 1);
        if (!query.includes("\n") && query.length <= 25) {
          setShowEmojiPicker(false);
          setMentionOpen(true);
          setMentionFilter(query);
          setMentionStartPos(lastAtPos);
          setMentionIndex(0);
          return;
        }
      }
    }

    setMentionOpen(false);
    setMentionStartPos(null);
  };

  const handleSelectMention = (intern: InternProfile) => {
    const el = textareaRef.current;
    const cursorPos = el?.selectionStart ?? content.length;
    const start = mentionStartPos !== null ? mentionStartPos : cursorPos;

    const mentionTag = `@${intern.nama} `;
    const newContent = (content.slice(0, start) + mentionTag + content.slice(cursorPos)).slice(
      0,
      MAX_LENGTH
    );

    setContent(newContent);
    setMentionOpen(false);
    setMentionStartPos(null);

    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const nextPos = Math.min(start + mentionTag.length, newContent.length);
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  const extractMentions = (text: string): string[] => {
    const mentions: string[] = [];
    interns.forEach((intern) => {
      if (text.includes(`@${intern.nama}`)) {
        mentions.push(intern.nama);
      }
    });
    return mentions;
  };

  const handleSend = async () => {
    if (!content.trim() || sending || disabled) return;

    setSending(true);
    const text = content.trim();
    const mentions = extractMentions(text);

    const success = await onSendMessage(text, mentions);
    setSending(false);

    if (success) {
      setContent("");
      setMentionOpen(false);
      setMentionStartPos(null);
      setShowEmojiPicker(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.focus();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionOpen && filteredInterns.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMentionIndex((prev) => (prev + 1) % filteredInterns.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setMentionIndex((prev) => (prev - 1 + filteredInterns.length) % filteredInterns.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        handleSelectMention(filteredInterns[mentionIndex]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setMentionOpen(false);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="relative border-t border-ink/10 bg-paper p-2.5 sm:p-3.5 shrink-0 space-y-2">
      {/* Mention Popup */}
      <MentionPopup
        interns={interns}
        filter={mentionFilter}
        selectedIndex={mentionIndex}
        onSelect={handleSelectMention}
        open={mentionOpen}
      />

      {/* Emoji Picker Popover */}
      <EmojiPicker
        open={showEmojiPicker}
        onClose={() => setShowEmojiPicker(false)}
        onSelect={(emoji) => insertTextAtCursor(emoji)}
      />

      {/* Quick Emojis Strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5 select-none [scrollbar-width:none]">
        <span className="text-[11px] text-ink-muted mr-1 shrink-0">Cepat:</span>
        {QUICK_EMOJIS.map((em) => (
          <button
            key={em}
            type="button"
            disabled={disabled || sending}
            onClick={() => insertTextAtCursor(em)}
            className="w-7 h-7 flex items-center justify-center text-base hover:bg-brand-primary/12 active:scale-125 hover:scale-125 transition-transform rounded-xl shrink-0 disabled:opacity-40"
            title={`Sisipkan emoji ${em}`}
          >
            {em}
          </button>
        ))}
      </div>

      {/* Input area */}
      <div className="flex items-end gap-1.5 sm:gap-2 rounded-3xl bg-ink/[0.04] border border-ink/12 focus-within:border-brand-primary focus-within:ring-2 focus-within:ring-brand-primary/20 transition-all p-1.5 sm:p-2">
        <div className="flex items-center gap-0.5 shrink-0 pb-0.5">
          <button
            type="button"
            disabled={disabled || sending}
            onClick={() => {
              setMentionOpen(false);
              setShowEmojiPicker((v) => !v);
            }}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors disabled:opacity-40 ${
              showEmojiPicker
                ? "text-brand-primary bg-brand-primary/12"
                : "text-ink/60 hover:text-ink hover:bg-ink/[0.06]"
            }`}
            title="Pilih emoji"
            aria-label="Pilih emoji"
          >
            <Smile size={18} />
          </button>

          <button
            type="button"
            disabled={disabled || sending}
            onClick={handleOpenMentionButton}
            className="w-9 h-9 rounded-full flex items-center justify-center text-ink/60 hover:text-brand-primary hover:bg-brand-primary/12 transition-colors disabled:opacity-40"
            title="Tag rekan intern (@)"
            aria-label="Tag rekan intern"
          >
            <AtSign size={18} />
          </button>
        </div>

        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled || sending}
          maxLength={MAX_LENGTH}
          placeholder="Tulis pesan... (ketik @ untuk tag teman)"
          rows={1}
          className="flex-1 bg-transparent border-0 resize-none focus:outline-none text-xs sm:text-sm text-ink placeholder:text-ink/35 max-h-32 py-2 leading-relaxed"
        />

        <button
          type="button"
          onClick={handleSend}
          disabled={!content.trim() || sending || disabled}
          className="liquid-btn-primary inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 sm:px-4 h-9 text-xs font-medium disabled:opacity-40 shrink-0"
          aria-label="Kirim pesan"
        >
          {sending ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span className="hidden sm:inline">Kirim...</span>
            </>
          ) : (
            <>
              <Send size={14} />
              <span className="hidden sm:inline">Kirim</span>
            </>
          )}
        </button>
      </div>

      <div className="flex items-center justify-between px-1.5 text-[10px] sm:text-[11px] text-ink-muted">
        <p>
          <span className="hidden sm:inline">
            <span className="font-medium text-ink/75">Enter</span> kirim ·{" "}
            <span className="font-medium text-ink/75">Shift + Enter</span> baris baru
          </span>
          <span className="sm:hidden">
            Ketik <span className="font-semibold text-brand-primary">@</span> untuk tag teman
          </span>
        </p>
        {content.length > 0 && (
          <span
            className={`tabular-nums ${
              content.length >= MAX_LENGTH - 100 ? "text-red-600 dark:text-red-400 font-medium" : ""
            }`}
          >
            {content.length}/{MAX_LENGTH}
          </span>
        )}
      </div>
    </div>
  );
}