"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  SYSTEM_PROMPT,
  STARTER_MESSAGE,
  SUGGESTED_PROMPTS,
  Message,
  UserMessage,
  BotMessage,
} from "@/lib/data";
import ChatBubble from "@/lib/components/ChatBubble";
import TypingIndicator from "@/lib/components/TypingIndicator";
import SendButton from "@/lib/components/SendButton";
import SuggestedPrompts from "@/lib/components/SuggestedPrompts";

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([STARTER_MESSAGE]);
  const [input, setInput] = useState("");
  const [isWaiting, setIsWaiting] = useState(false);
  const [ready, setReady] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load Puter.js script
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://js.puter.com/v2/";
    script.onload = () => setReady(true);
    script.onerror = () => setReady(true); // Graceful fallback — will show errors later
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isWaiting]);

  const getReplyFromAI = useCallback(
    async (userMessage: string): Promise<string> => {
      const history = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Use Puter.js if loaded, else fallback to LLM7.io
      if ((window as any).puter?.ai) {
        const fullPrompt = `${SYSTEM_PROMPT}\n\nConversation so far:\n${history
          .map((m) => `${m.role}: ${m.content}`)
          .join("\n")}\nuser: ${userMessage}`;
        const reply = await (window as any).puter.ai.chat(fullPrompt);
        return reply || "Sorry, something went wrong. Try again.";
      }

      // Fallback: LLM7.io (OpenAI-compatible, no key)
      const res = await fetch("https://api.llm7.io/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...history,
            { role: "user", content: userMessage },
          ],
        }),
      });

      if (!res.ok) {
        throw new Error("API request failed");
      }

      const data = await res.json();
      return (
        data.choices?.[0]?.message?.content ||
        "Sorry, something went wrong. Try again."
      );
    },
    [messages]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isWaiting) return;

      const userMessage: UserMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setInput("");
      setIsWaiting(true);

      try {
        const replyContent = await getReplyFromAI(trimmed);
        const botMessage: BotMessage = {
          id: `bot-${Date.now()}`,
          role: "assistant",
          content: replyContent,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, botMessage]);
      } catch (err) {
        const errorMessage: BotMessage = {
          id: `bot-error-${Date.now()}`,
          role: "assistant",
          content: "Sorry, something went wrong. Try again.",
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsWaiting(false);
        inputRef.current?.focus();
      }
    },
    [isWaiting, getReplyFromAI]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const clearChat = () => {
    setMessages([STARTER_MESSAGE]);
    setIsWaiting(false);
    setInput("");
  };

  const handleSuggestedPrompt = (text: string) => {
    sendMessage(text);
  };

  return (
    <div className="flex flex-col h-[100dvh] max-w-2xl mx-auto bg-white">
      {/* Header */}
      <header className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 bg-white">
        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-lg font-bold text-indigo-700">
          S
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-gray-900 truncate">
            Socrates Study Buddy
          </h1>
          <p className="text-xs text-gray-500 truncate">
            Your patient Socratic tutor — asks questions, not answers
          </p>
        </div>
        <button
          onClick={clearChat}
          className="flex-shrink-0 text-xs text-gray-400 hover:text-red-500 transition-colors px-2 py-1 rounded hover:bg-gray-100"
          title="Clear chat"
        >
          Clear
        </button>
      </header>

      {/* Suggested prompts */}
      <SuggestedPrompts
        prompts={SUGGESTED_PROMPTS}
        onSelect={handleSuggestedPrompt}
      />

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-0 bg-white">
        {messages.map((msg) => (
          <ChatBubble key={msg.id} message={msg} />
        ))}
        {isWaiting && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div className="border-t border-gray-200 px-4 py-3 bg-white">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste notes or ask a question..."
            disabled={isWaiting}
            className="flex-1 px-4 py-2.5 rounded-full border border-gray-300 bg-gray-50 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent disabled:opacity-50"
          />
          <SendButton
            disabled={!input.trim() || isWaiting}
            onClick={() => sendMessage(input)}
          />
        </div>
        <p className="text-[10px] text-gray-400 mt-1.5 text-center">
          I never give answers — only questions that lead you there.
        </p>
      </div>
    </div>
  );
}
// fix later
