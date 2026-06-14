import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { useStore } from '../../store';

export default function Chat({ onSendMessage }) {
  const { messages } = useStore();
  const [chatInput, setChatInput] = useState('');
  const chatBottomRef = useRef(null);

  // Auto-scroll to the bottom when a new chat message arrives
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    onSendMessage(chatInput.trim());
    setChatInput('');
  };

  return (
    <div className="flex flex-col h-2/3 bg-white dark:bg-[#191d17] p-4 transition-colors duration-200">
      
      {/* Section Header */}
      <div className="flex items-center gap-2 mb-3 text-earthy-bark dark:text-earthy-ivory">
        <MessageSquare className="h-4.5 w-4.5 text-earthy-clay" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-earthy-bark/50 dark:text-earthy-ivory/50">
          Room Chat
        </h3>
      </div>

      {/* Messages Window */}
      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 mb-3 bg-earthy-linen/50 dark:bg-earthy-shadow/30 rounded-xl p-3 border border-earthy-sand/50 dark:border-earthy-sand/10">
        {messages.map((msg) => (
          <div key={msg.id} className="flex flex-col text-left">
            {/* Header info */}
            <div className="flex items-baseline gap-2 mb-0.5">
              <span 
                className="text-xs font-bold font-mono tracking-tight" 
                style={{ color: msg.color }}
              >
                {msg.username}
              </span>
              <span className="text-[9px] text-earthy-bark/40 dark:text-earthy-ivory/40 font-bold uppercase tracking-wider">{msg.timestamp}</span>
            </div>
            
            {/* Message Body */}
            <p className="text-sm text-earthy-bark/80 dark:text-earthy-ivory/80 break-words font-medium">
              {msg.text}
            </p>
          </div>
        ))}

        {messages.length === 0 && (
          <div className="h-full flex items-center justify-center text-center text-xs text-earthy-bark/40 dark:text-earthy-ivory/40 font-semibold italic py-12">
            No messages yet. Say hello!
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Chat Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          maxLength={200}
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="Send a chat message..."
          className="flex-1 rounded-lg border border-earthy-sand dark:border-earthy-sand/20 bg-white dark:bg-earthy-shadow px-3.5 py-2 text-xs text-earthy-bark dark:text-earthy-ivory placeholder-earthy-sand/70 focus:outline-none focus:border-earthy-moss transition-colors"
        />
        <button
          type="submit"
          title="Send Message"
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-earthy-moss hover:bg-earthy-moss/90 text-white shadow-sm active:scale-95 transition-all"
        >
          <Send className="h-3.5 w-3.5 fill-white" />
        </button>
      </form>

    </div>
  );
}
