import React, { useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { 
  Send, 
  ShieldCheck, 
  CheckCheck, 
  BookOpen
} from 'lucide-react';

export const Messages: React.FC = () => {
  const [activeConversationId, setActiveConversationId] = useState('conv-1');
  const [newMessage, setNewMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'm1',
      sender_id: 'vikram',
      sender_name: 'Vikram Joshi',
      content: 'Hey Rohit! Thanks for accepting the exchange for the GATE handbook.',
      timestamp: '11:20 AM',
      isMe: false,
    },
    {
      id: 'm2',
      sender_id: 'me',
      sender_name: 'Rohit Sharma',
      content: 'Hey Vikram! Absolutely, glad to help. When are you free on campus today?',
      timestamp: '11:25 AM',
      isMe: true,
    },
    {
      id: 'm3',
      sender_id: 'vikram',
      sender_name: 'Vikram Joshi',
      content: 'Can we meet at the KSIT canteen around 1:30 PM after 4th period?',
      timestamp: '11:28 AM',
      isMe: false,
    },
  ]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setMessages((prev) => [
      ...prev,
      {
        id: Math.random().toString(),
        sender_id: 'me',
        sender_name: 'Rohit Sharma',
        content: newMessage,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isMe: true,
      },
    ]);
    setNewMessage('');
  };

  return (
    <Layout>
      <div className="bg-ivory-100 min-h-screen py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="bg-white rounded-3xl border border-sage-200 shadow-book overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[750px]">
            
            {/* Conversations List (Left 4 cols) */}
            <div className="md:col-span-4 border-r border-sage-200 flex flex-col h-full bg-ivory-50/50">
              <div className="p-4 border-b border-sage-200 text-left">
                <h2 className="font-serif font-bold text-xl text-forest-950">
                  Campus Chats
                </h2>
                <p className="text-xs text-charcoal-500">
                  Coordinate handovers and exchange details safely
                </p>
              </div>

              <div className="overflow-y-auto flex-grow divide-y divide-sage-100">
                <div
                  onClick={() => setActiveConversationId('conv-1')}
                  className={`p-4 text-left cursor-pointer transition-colors ${
                    activeConversationId === 'conv-1' ? 'bg-forest-50/80 border-l-4 border-forest-800' : 'hover:bg-sage-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-forest-100 text-forest-900 flex items-center justify-center font-bold text-xs shrink-0">
                        VJ
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm text-charcoal-900 truncate">
                          Vikram Joshi
                        </h4>
                        <p className="text-[11px] text-forest-800 font-medium truncate">
                          GATE 2026 CS Handbook
                        </p>
                        <p className="text-xs text-charcoal-500 truncate mt-0.5">
                          Can we meet at the KSIT canteen around 1:30 PM...
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-charcoal-400 shrink-0">
                      11:28 AM
                    </span>
                  </div>
                </div>

                <div
                  onClick={() => setActiveConversationId('conv-2')}
                  className={`p-4 text-left cursor-pointer transition-colors ${
                    activeConversationId === 'conv-2' ? 'bg-forest-50/80 border-l-4 border-forest-800' : 'hover:bg-sage-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-sage-200 text-forest-950 flex items-center justify-center font-bold text-xs shrink-0">
                        AR
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm text-charcoal-900 truncate">
                          Ananya Rao
                        </h4>
                        <p className="text-[11px] text-forest-800 font-medium truncate">
                          Operating System Concepts
                        </p>
                        <p className="text-xs text-charcoal-500 truncate mt-0.5">
                          Sent you an exchange request
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-charcoal-400 shrink-0">
                      10m ago
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Conversation (Right 8 cols) */}
            <div className="md:col-span-8 flex flex-col h-full bg-white text-left">
              
              {/* Chat Header */}
              <div className="p-4 border-b border-sage-200 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-forest-100 text-forest-900 flex items-center justify-center font-bold text-xs">
                    VJ
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-base text-charcoal-900">
                      Vikram Joshi
                    </h3>
                    <p className="text-xs text-charcoal-500">
                      Information Science & Engg • 4th Year • Verified Student
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1 text-xs text-forest-800 font-medium bg-forest-50 px-2.5 py-1 rounded-full border border-forest-100">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Campus Verified</span>
                </div>
              </div>

              {/* Book Context Banner */}
              <div className="px-4 py-2.5 bg-ivory-100 border-b border-sage-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-charcoal-700">
                  <BookOpen className="w-4 h-4 text-forest-800 shrink-0" />
                  <span>Exchanging: <strong>GATE 2026 Computer Science & IT Handbook</strong></span>
                </div>
                <span className="font-semibold text-forest-800">
                  Scheduled Today @ 1:30 PM
                </span>
              </div>

              {/* Messages Feed */}
              <div className="flex-grow p-6 overflow-y-auto space-y-4 bg-ivory-50/30">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-md rounded-2xl px-4 py-3 text-sm shadow-xs ${
                        msg.isMe
                          ? 'bg-forest-800 text-white rounded-br-none'
                          : 'bg-white border border-sage-200 text-charcoal-800 rounded-bl-none'
                      }`}
                    >
                      <p className="leading-relaxed">{msg.content}</p>
                    </div>
                    <div className="flex items-center gap-1 mt-1 px-1 text-[10px] text-charcoal-400">
                      <span>{msg.timestamp}</span>
                      {msg.isMe && <CheckCheck className="w-3 h-3 text-forest-700" />}
                    </div>
                  </div>
                ))}
              </div>

              {/* Message Input Form */}
              <div className="p-4 border-t border-sage-200 bg-white">
                <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type message to coordinate handover..."
                    className="flex-grow bg-ivory-50 border border-sage-300 rounded-xl px-4 py-3 text-sm text-charcoal-900 placeholder-charcoal-400 focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="shrink-0 px-4 py-3"
                    disabled={!newMessage.trim()}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>

            </div>

          </div>

        </div>
      </div>
    </Layout>
  );
};
