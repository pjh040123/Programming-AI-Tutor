import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Terminal, AlertTriangle, CheckCircle2 } from 'lucide-react';

declare global {
  interface Window {
    loadPyodide: any;
  }
}

export const CodeEditor: React.FC = () => {
  const [code, setCode] = useState("# 여기에 파이썬 코드를 작성하세요\n\nname = input('이름이 뭐니? ')\nprint(f'안녕, {name}!')\n\nfor i in range(1, 6):\n    print(f'숫자 세기: {i}')");
  const [output, setOutput] = useState("실행 결과가 여기에 표시됩니다...");
  const [isPyodideReady, setIsPyodideReady] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [pyodide, setPyodide] = useState<any>(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  
  const outputRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initPyodide = async () => {
      try {
        if (window.loadPyodide) {
          const pyodideInstance = await window.loadPyodide();
          
          // 파이썬의 input() 함수를 브라우저의 prompt()로 대체하는 스크립트 실행
          await pyodideInstance.runPythonAsync(`
            import builtins
            import js
            
            def custom_input(prompt=""):
                val = js.prompt(prompt)
                if val is None:
                    val = ""
                print(str(prompt) + str(val))
                return str(val)
            
            builtins.input = custom_input
          `);

          setPyodide(pyodideInstance);
          setIsPyodideReady(true);
          setOutput("Python 환경 준비 완료! 코드를 실행해보세요.");
        }
      } catch (error) {
        console.error("Pyodide loading failed:", error);
        setOutput("Python 환경 로드 실패. 페이지를 새로고침 해주세요.");
      }
    };
    initPyodide();
  }, []);

  // 결과가 나올 때마다 스크롤을 맨 아래로 이동
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output]);

  const runCode = async () => {
    if (!pyodide) return;
    
    setIsRunning(true);
    setOutput(""); 
    
    try {
      pyodide.setStdout({
        batched: (text: string) => {
          setOutput((prev) => prev + text + "\n");
        }
      });

      await pyodide.runPythonAsync(code);
    } catch (err: any) {
      setOutput((prev) => prev + `\n⚠️ 오류 발생:\n${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  // 커서 위치 업데이트
  const updateCursorPos = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const textarea = e.currentTarget;
    const val = textarea.value;
    const selectionStart = textarea.selectionStart;
    
    const lines = val.substr(0, selectionStart).split("\n");
    const currentLine = lines.length;
    const currentCol = lines[lines.length - 1].length + 1;
    
    setCursorPos({ line: currentLine, col: currentCol });
  };

  // 스크롤 동기화
  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const lineCount = code.split('\n').length;
  const lines = Array.from({ length: lineCount }, (_, i) => i + 1);

  return (
    <div className="flex flex-col h-full bg-[#1E1E1E] text-white">
      {/* Editor Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#252526] border-b border-[#333]">
        <div className="flex items-center gap-2">
          <Terminal size={16} className="text-blue-400" />
          <span className="font-medium text-sm">main.py</span>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setCode("")}
            className="p-1.5 text-gray-400 hover:text-white transition-colors"
            title="코드 초기화"
          >
            <RotateCcw size={16} />
          </button>
          <button
            onClick={runCode}
            disabled={!isPyodideReady || isRunning}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-all ${
              !isPyodideReady 
                ? 'bg-gray-600 text-gray-400 cursor-wait'
                : isRunning
                ? 'bg-yellow-600 text-white cursor-wait'
                : 'bg-green-600 hover:bg-green-500 text-white'
            }`}
          >
            {isRunning ? '실행 중...' : <><Play size={14} fill="currentColor" /> 실행</>}
          </button>
        </div>
      </div>

      {/* Code Input Area with Line Numbers */}
      <div className="flex-1 relative flex overflow-hidden">
        {/* Line Numbers Gutter */}
        <div 
          ref={lineNumbersRef}
          className="w-12 flex-shrink-0 bg-[#1E1E1E] border-r border-[#333] text-gray-600 text-right pr-3 pt-4 select-none overflow-hidden font-mono text-sm leading-6"
        >
          {lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            updateCursorPos(e);
          }}
          onScroll={handleScroll}
          onClick={updateCursorPos}
          onKeyUp={updateCursorPos}
          className="flex-1 h-full bg-[#1E1E1E] text-[#D4D4D4] p-4 pt-4 font-mono text-sm resize-none focus:outline-none leading-6 whitespace-pre overflow-auto w-full"
          spellCheck="false"
          wrap="off"
        />
        
        {!isPyodideReady && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-[1px] z-10">
            <div className="text-sm text-gray-300 flex items-center gap-2">
              <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></span>
              파이썬 엔진 로딩 중...
            </div>
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="px-4 py-1 bg-[#007acc] text-white text-xs flex justify-end gap-4 font-mono">
        <span>Ln {cursorPos.line}, Col {cursorPos.col}</span>
        <span>Python 3</span>
      </div>

      {/* Console Output Area */}
      <div className="h-[35%] flex flex-col bg-[#1E1E1E] border-t border-[#333]">
        <div className="px-4 py-2 bg-[#252526] border-b border-[#333] flex items-center gap-2 text-xs text-gray-400 uppercase tracking-wider font-semibold">
          <Terminal size={12} />
          실행 결과 (Console)
        </div>
        <div 
          ref={outputRef}
          className="flex-1 p-4 font-mono text-sm overflow-y-auto whitespace-pre-wrap text-gray-300 scroll-smooth"
        >
          {output || <span className="text-gray-600 italic">실행 버튼을 누르면 결과가 여기에 나타납니다.</span>}
        </div>
      </div>
    </div>
  );
};