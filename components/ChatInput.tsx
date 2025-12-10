import React, { useState, useRef, useEffect } from 'react';
import { SendHorizontal, Loader2, Image as ImageIcon, X } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string, image?: string) => void;
  isLoading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, isLoading }) => {
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((input.trim() || selectedImage) && !isLoading) {
      onSend(input.trim(), selectedImage || undefined);
      setInput('');
      setSelectedImage(null);
      // Reset height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault(); // 기본 붙여넣기 동작(파일명 텍스트 붙여넣기 등) 방지
        const file = item.getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
            setSelectedImage(reader.result as string);
          };
          reader.readAsDataURL(file);
          return; // 첫 번째 이미지만 처리
        }
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    // Reset file input value so same file can be selected again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearImage = () => {
    setSelectedImage(null);
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  return (
    <div className="w-full bg-white border-t border-gray-200 p-3 sm:p-4 pb-4 sm:pb-6 z-10 flex-none">
      <div className="max-w-3xl mx-auto w-full">
        {selectedImage && (
          <div className="mb-3 relative inline-block">
            <img 
              src={selectedImage} 
              alt="Preview" 
              className="h-20 w-auto rounded-lg border border-gray-200 shadow-sm object-cover" 
            />
            <button
              onClick={clearImage}
              className="absolute -top-2 -right-2 bg-gray-800 text-white rounded-full p-1 shadow hover:bg-gray-700 transition-colors"
            >
              <X size={12} />
            </button>
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="relative flex items-end gap-2 bg-gray-50 rounded-2xl border border-gray-200 p-2 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />
          
          <button
            type="button"
            onClick={triggerFileInput}
            className="flex-shrink-0 mb-0.5 p-2 rounded-xl text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 transition-colors"
            title="이미지 업로드"
          >
            <ImageIcon size={20} />
          </button>

          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="질문하기... (이미지를 붙여넣거나 업로드할 수 있어요)"
            className="w-full resize-none border-0 bg-transparent py-2.5 px-2 text-gray-900 placeholder:text-gray-400 focus:ring-0 text-sm max-h-[100px] overflow-y-auto"
            rows={1}
            disabled={isLoading}
          />
          
          <button
            type="submit"
            disabled={(!input.trim() && !selectedImage) || isLoading}
            className={`flex-shrink-0 mb-0.5 p-2 rounded-xl transition-all duration-200 ${
              (input.trim() || selectedImage) && !isLoading
                ? 'bg-indigo-500 text-white hover:bg-indigo-600 shadow-sm'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : <SendHorizontal size={18} />}
          </button>
        </form>
      </div>
    </div>
  );
};