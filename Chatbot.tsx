

import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';
import { getChatbotResponse } from '../services/geminiService';
import { ChatMessage, ChatbotConfig } from '../types';

interface ChatbotProps {
    chatbotConfig: ChatbotConfig;
    logoImage: string;
}

const Chatbot: React.FC<ChatbotProps> = ({ chatbotConfig, logoImage }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { sender: 'bot', text: 'مرحباً بك في KARAZE perfume! كيف يمكنني مساعدتك اليوم؟' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isExpanded) {
        scrollToBottom();
    }
  }, [messages, isExpanded]);

  const handleSend = async () => {
    if (input.trim() === '' || isLoading) return;

    const userMessage: ChatMessage = { sender: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    
    const geminiHistory = messages.map(msg => ({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
    }));

    try {
        const responseText = await getChatbotResponse(input, geminiHistory, chatbotConfig.systemPrompt);
        const botMessage: ChatMessage = { sender: 'bot', text: responseText };
        setMessages(prev => [...prev, botMessage]);
    } catch (error) {
        const errorMessage: ChatMessage = { sender: 'bot', text: 'عذراً، حدث خطأ أثناء التواصل مع المساعد.' };
        setMessages(prev => [...prev, errorMessage]);
    } finally {
        setIsLoading(false);
    }
  };
  
  const chatbotIcon = chatbotConfig.icon || logoImage;
  const chatbotName = chatbotConfig.name || "المساعد الذكي";

  return (
    <div className="fixed bottom-5 right-5 z-50">
      <div 
        className={`transition-all duration-300 ease-in-out ${isExpanded ? 'w-80 md:w-96 h-[60vh] rounded-xl' : 'w-16 h-16 rounded-full cursor-pointer'}`}
      >
        {/* Minimized state button */}
        {!isExpanded && (
           <button
            onClick={() => setIsExpanded(true)}
            className="w-full h-full gold-gradient-bg rounded-full shadow-lg shadow-amber-500/30 hover:scale-110 transition-transform flex items-center justify-center p-2"
            aria-label="Open Chat"
          >
            {chatbotIcon ? (
                <img src={chatbotIcon} alt="Chatbot icon" className="w-full h-full object-contain" />
            ) : (
                <MessageSquare size={28} className="text-black" />
            )}
          </button>
        )}

        {/* Expanded chat window */}
        {isExpanded && (
            <div className="w-full h-full bg-black/80 backdrop-blur-md border border-amber-700/50 rounded-xl shadow-2xl shadow-black/50 flex flex-col animate-fade-in-quick">
                <div className="p-4 flex justify-between items-center gold-gradient-bg text-black rounded-t-xl">
                    <h3 className="font-bold text-lg font-playfair">{chatbotName}</h3>
                    <button onClick={() => setIsExpanded(false)} className="text-black/70 hover:text-black" aria-label="Close Chat">
                        <X size={24}/>
                    </button>
                </div>
                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                    {messages.map((msg, index) => (
                    <div key={index} className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {msg.sender === 'bot' && <div className="p-2 bg-gray-800 rounded-full"><Bot className="text-amber-400" size={20} /></div>}
                        <div className={`p-3 rounded-lg max-w-[80%] ${msg.sender === 'user' ? 'bg-amber-600/80 text-white rounded-br-none' : 'bg-gray-700 text-gray-200 rounded-bl-none'}`}>
                        <p className="text-sm">{msg.text}</p>
                        </div>
                        {msg.sender === 'user' && <div className="p-2 bg-gray-800 rounded-full"><User className="text-amber-400" size={20}/></div>}
                    </div>
                    ))}
                    {isLoading && (
                    <div className="flex justify-start gap-2.5">
                        <div className="p-2 bg-gray-800 rounded-full"><Bot className="text-amber-400" size={20} /></div>
                        <div className="p-3 bg-gray-700 rounded-lg rounded-bl-none flex items-center space-x-2">
                            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse delay-0"></span>
                            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse delay-150"></span>
                            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse delay-300"></span>
                        </div>
                    </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
                <div className="p-3 border-t border-amber-700/50 flex items-center">
                    <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="اكتب رسالتك هنا..."
                    className="flex-1 bg-gray-800 text-white border-0 focus:ring-0 rounded-md p-2"
                    disabled={isLoading}
                    />
                    <button onClick={handleSend} disabled={isLoading} className="mr-2 p-2 text-amber-400 hover:text-amber-300 disabled:text-gray-500">
                    <Send size={22} />
                    </button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default Chatbot;