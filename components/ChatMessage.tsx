import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Role, Message } from '../types';
import { Bot, User, AlertCircle } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === Role.USER;
  const isError = message.isError;

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[85%] md:max-w-[75%] gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
          isUser ? 'bg-indigo-500 text-white' : isError ? 'bg-red-100 text-red-500' : 'bg-emerald-100 text-emerald-600'
        }`}>
          {isUser ? <User size={18} /> : isError ? <AlertCircle size={18} /> : <Bot size={18} />}
        </div>

        {/* Bubble */}
        <div
          className={`px-4 py-3 rounded-2xl text-sm md:text-base leading-relaxed shadow-sm overflow-hidden flex flex-col gap-2 ${
            isUser
              ? 'bg-indigo-500 text-white rounded-tr-none'
              : isError
              ? 'bg-red-50 text-red-800 border border-red-100 rounded-tl-none'
              : 'bg-[#E0F7FA] text-gray-800 rounded-tl-none'
          }`}
        >
          {message.image && (
            <img 
              src={message.image} 
              alt="Uploaded content" 
              className="max-w-full rounded-lg mb-1 border border-black/10" 
              style={{ maxHeight: '300px', objectFit: 'contain' }}
            />
          )}
          
          {message.text && (
            isUser ? (
              <div className="whitespace-pre-wrap">{message.text}</div>
            ) : (
              <div className="prose prose-sm max-w-none prose-p:my-1 prose-pre:bg-slate-800 prose-pre:text-slate-100 prose-pre:rounded-lg prose-code:text-pink-600 prose-code:bg-white/50 prose-code:px-1 prose-code:rounded prose-code:before:content-none prose-code:after:content-none">
                 <ReactMarkdown>{message.text}</ReactMarkdown>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};