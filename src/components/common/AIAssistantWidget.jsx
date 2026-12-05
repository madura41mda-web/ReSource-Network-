import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { AI_ASSISTANT_PRESETS } from '../../data/mockData';

export default function AIAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Namaskara! I am the ReSource Demo Guide. Ask me about the 20% commission split, dashboards, or food/textile recovery—all answers use predefined frontend demo responses.',
    },
  ]);
  const [input, setInput] = useState('');

  const handleReply = (question) => {
    const q = question.trim();
    if (!q) return;

    const lower = q.toLowerCase();
    let answer =
      'In this frontend demo, you can explore the Resource Marketplace, switch among all 4 role dashboards (Business, Collector, NGO, Admin), test the ₹200 commission calculator, or verify a collection via simulated QR/OTP.';

    if (lower.includes('commission') || lower.includes('20%') || lower.includes('fee') || lower.includes('money')) {
      answer = AI_ASSISTANT_PRESETS[0].a;
    } else if (lower.includes('food') || lower.includes('safe') || lower.includes('hygiene')) {
      answer = AI_ASSISTANT_PRESETS[1].a;
    } else if (lower.includes('dashboard') || lower.includes('role') || lower.includes('test')) {
      answer = AI_ASSISTANT_PRESETS[2].a;
    } else if (lower.includes('textile') || lower.includes('fabric') || lower.includes('garment')) {
      answer = AI_ASSISTANT_PRESETS[3].a;
    }

    setMessages((prev) => [
      ...prev,
      { sender: 'user', text: q },
      { sender: 'bot', text: answer },
    ]);
    setInput('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="mb-3 w-[340px] sm:w-[370px] surface-card rounded-2xl overflow-hidden shadow-2xl border border-amber/25"
          >
            <div className="px-4 py-3 bg-forest-850 border-b border-ivory/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-amber/15 text-amber">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-ivory">ReSource Assistant</p>
                  <p className="text-[10px] font-mono text-sage">Predefined Demo Helper</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-ivory-muted hover:text-ivory"
                aria-label="Close assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 h-64 overflow-y-auto space-y-2.5 text-xs">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-xl leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-amber text-forest-950 font-medium'
                        : 'bg-forest-800 text-ivory border border-ivory/10'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-3.5 pb-2 flex flex-wrap gap-1.5">
              {AI_ASSISTANT_PRESETS.slice(0, 2).map((p) => (
                <button
                  key={p.q}
                  type="button"
                  onClick={() => handleReply(p.q)}
                  className="text-[10px] px-2.5 py-1 rounded-full bg-forest-900 border border-ivory/10 text-ivory-muted hover:text-amber hover:border-amber/40 transition truncate max-w-full"
                >
                  {p.q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleReply(input);
              }}
              className="p-3 border-t border-ivory/10 flex items-center gap-2 bg-forest-950/60"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a demo question..."
                className="flex-1 bg-forest-900 border border-ivory/10 rounded-xl px-3 py-2 text-xs text-ivory focus:outline-none focus:border-amber"
              />
              <button
                type="submit"
                className="p-2 rounded-xl bg-amber text-forest-950 hover:bg-amber-soft transition"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-forest-800 border border-amber/40 text-ivory shadow-glow-amber hover:border-amber transition"
        aria-label="Toggle ReSource Demo Assistant"
      >
        <Bot className="w-4 h-4 text-amber" />
        <span className="text-xs font-medium hidden sm:inline">ReSource Guide</span>
      </motion.button>
    </div>
  );
}
