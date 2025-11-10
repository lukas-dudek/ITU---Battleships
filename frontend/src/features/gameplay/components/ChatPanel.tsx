import { type FormEvent, useState } from 'react';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export interface ChatPanelProps {
  onSend: (message: string) => Promise<void>;
}

export function ChatPanel({ onSend }: ChatPanelProps) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Array<{ id: string; body: string }>>(
    [],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) return;
    const nextMessage = { id: crypto.randomUUID(), body: message };
    setMessages((prev) => [...prev, nextMessage]);
    setMessage('');
    try {
      await onSend(nextMessage.body);
    } catch (error) {
      console.warn('Chat send pending backend', error);
    }
  };

  return (
    <Card title="Match chat" description="Optional UI element owner: gameplay.">
      <div className="flex h-64 flex-col rounded-2xl border border-white/10 bg-slate-900/70 p-4">
        <div className="flex-1 space-y-2 overflow-y-auto pr-1 text-sm text-slate-200">
          {messages.map((entry) => (
            <div key={entry.id} className="rounded-lg bg-white/5 px-3 py-2">
              {entry.body}
            </div>
          ))}
          {!messages.length && (
            <p className="text-center text-xs text-slate-500">
              Messages will render here once WebSocket wiring is complete.
            </p>
          )}
        </div>
        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <input
            className="flex-1 rounded-lg border border-white/10 bg-slate-900/80 px-4 py-2 text-white focus:border-brand-mint focus:outline-none"
            placeholder="Send a supportive ping…"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Button type="submit" variant="secondary">
            Send
          </Button>
        </form>
      </div>
    </Card>
  );
}
