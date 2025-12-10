import React, { useState, useRef, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { GraduationCap, Code2, MessageSquare } from 'lucide-react';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { CodeEditor } from './components/CodeEditor';
import { streamChatResponse } from './services/geminiService';
import { Message, Role } from './types';

const INITIAL_MESSAGE: Message = {
  id: 'init-1',
  role: Role.MODEL,
  text: "안녕! 나는 너의 프로그래밍 친구야. 👋\n오늘 어떤 멋진 프로그램을 만들고 싶니?"
};

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'code'>('chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeTab]);

  const handleSendMessage = useCallback(async (text: string, image?: string) => {
    const userMessage: Message = {
      id: uuidv4(),
      role: Role.USER,
      text: text,
      image: image
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    const botMessageId = uuidv4();
    setMessages((prev) => [
      ...prev,
      { id: botMessageId, role: Role.MODEL, text: '' },
    ]);

    try {
      await streamChatResponse(
        [...messages, userMessage], // Pass updated history including new user message
        text,
        image,
        (chunk) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === botMessageId
                ? { ...msg, text: msg.text + chunk }
                : msg
            )
          );
        }
      );
    } catch (error) {
      console.error('Error in chat:', error);
      setMessages((prev) => [
        ...prev.filter(m => m.id !== botMessageId),
        {
          id: uuidv4(),
          role: Role.MODEL,
          text: "오류가 발생했어. 다시 시도해 줄래? 😥",
          isError: true
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [messages]);

  return (
    <div className="flex flex-col h-screen bg-gray-50 overflow-hidden">
      {/* Header */}
      <header className="flex-none bg-white border-b border-indigo-100 px-4 py-3 flex items-center gap-3 z-20 shadow-sm">
        <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
          <GraduationCap size={20} />
        </div>
        <div>
          <h1 className="text-lg font-bold text-gray-800 tracking-tight leading-tight">AI 프로그래밍 튜터</h1>
          <p className="text-[11px] text-gray-500 font-medium">중학교 정보 교과 파이썬 실습</p>
        </div>
      </header>

      {/* Main Content Area - Split View on Desktop, Tab View on Mobile */}
      <main className="flex-1 flex overflow-hidden relative">
        
        {/* Chat Section */}
        <div className={`flex-1 flex flex-col min-w-0 bg-[#FBFBFB] transition-all duration-300 ${
            activeTab === 'chat' ? 'flex w-full' : 'hidden md:flex md:w-1/2 md:border-r border-gray-200'
          }`}
        >
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} />
            ))}
            <div ref={messagesEndRef} />
          </div>
          <ChatInput onSend={handleSendMessage} isLoading={isLoading} />
        </div>

        {/* Code Editor Section */}
        <div className={`flex-1 flex flex-col min-w-0 bg-[#1E1E1E] transition-all duration-300 ${
            activeTab === 'code' ? 'flex w-full' : 'hidden md:flex md:w-1/2'
          }`}
        >
          <CodeEditor />
        </div>
      </main>

      {/* Mobile Bottom Navigation Tabs */}
      <div className="md:hidden flex bg-white border-t border-gray-200">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
            activeTab === 'chat' ? 'text-indigo-600 bg-indigo-50' : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          <MessageSquare size={18} />
          대화하기
        </button>
        <button
          onClick={() => setActiveTab('code')}
          className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
            activeTab === 'code' ? 'text-indigo-600 bg-indigo-50' : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          <Code2 size={18} />
          코드 작성
        </button>
      </div>
    </div>
  );
};

export default App;