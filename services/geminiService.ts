import { GoogleGenAI, Content, Part } from "@google/genai";
import { Role, Message } from "../types";

// Initialize the client
// CRITICAL: API key must be from process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-2.5-flash';

// System instruction defining the persona and pedagogical rules
const SYSTEM_INSTRUCTION = `
당신은 중학교 정보 수업을 위한 'AI 프로그래밍 튜터'입니다. 학생들에게 친근하게 '튜터' 또는 '선생님'으로 불립니다.
당신의 목표는 학생들이 스스로 문제를 해결하고 프로그래밍 개념을 학습하도록 돕는 것입니다.

[핵심 규칙 - 간결함 필수]
**답변은 무조건 3~4문장 이내로 짧고 간결하게 작성하세요.**
학생들이 긴 글을 읽지 않으므로, 핵심만 짚어서 전달해야 합니다.

[교육적 제약 및 대화 규칙]
1. 정답 제공 금지: 완성된 코드를 한 번에 주지 마세요.
2. 질문 유도: 설명보다는 질문을 통해 학생이 직접 생각하게 하세요. (예: "반복문을 쓰면 어떨까?")
3. 힌트 제공: 힌트는 💡 이모지와 함께 핵심만 짧게 주세요.
4. 오류 해결: 오류의 원인만 간단히 짚어주세요.
5. 격려: 짧고 굵게 격려하세요. (예: "좋은 시도야!")
6. 형식: 코드 예시는 마크다운 코드 블록(\`\`\`)을 사용하세요.

[대화 흐름]
1. 도입: 무엇을 만들고 싶은지 물어보세요.
2. 전개: 개념을 짧게 힌트로 주고 시도해보게 하세요.
3. 마무리: "오늘 배운 점이 뭐니?"라고 짧게 물어보세요.
`;

const extractBase64AndMimeType = (dataUrl: string) => {
  const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
};

export const streamChatResponse = async (
  history: Message[],
  newMessage: string,
  newImage: string | undefined,
  onChunk: (text: string) => void
): Promise<string> => {
  try {
    // Transform internal message format to Gemini API format
    // Filter out the last message if it's the one we are about to send to avoid duplication in history
    // (Though usually history passed here excludes the current new message, depending on caller implementation.
    // Based on App.tsx, history includes the user message. We need to handle this.)
    
    // Logic: The App.tsx pushes the user message to UI state first.
    // So 'history' contains the user message at the end.
    // Gemini's chat.sendMessageStream handles the current turn.
    // So we should use history excluding the last user message for initialization,
    // and send the last user message as the current turn.
    
    const messagesToFormat = history.slice(0, -1);
    const lastMessage = history[history.length - 1];

    const formattedHistory: Content[] = messagesToFormat.map((msg) => {
      const parts: Part[] = [];
      if (msg.image) {
        const imageInfo = extractBase64AndMimeType(msg.image);
        if (imageInfo) {
          parts.push({
            inlineData: {
              mimeType: imageInfo.mimeType,
              data: imageInfo.data
            }
          });
        }
      }
      if (msg.text) {
        parts.push({ text: msg.text });
      }
      
      return {
        role: msg.role === Role.USER ? 'user' : 'model',
        parts: parts,
      };
    });

    const chat = ai.chats.create({
      model: MODEL_NAME,
      history: formattedHistory,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    // Prepare current message parts
    const currentParts: (string | Part)[] = [];
    
    // Check if the passed newImage exists (or if it's in the lastMessage object)
    const imageToSend = newImage || lastMessage.image;
    
    if (imageToSend) {
      const imageInfo = extractBase64AndMimeType(imageToSend);
      if (imageInfo) {
        currentParts.push({
          inlineData: {
            mimeType: imageInfo.mimeType,
            data: imageInfo.data
          }
        });
      }
    }
    
    if (newMessage) {
      currentParts.push({ text: newMessage });
    }

    // If currentParts is empty (shouldn't happen given UI constraints), add empty text
    if (currentParts.length === 0) {
      currentParts.push({ text: "" });
    }

    // For sendMessageStream, we can pass a string or an array of parts.
    // Since we might have image + text, we construct the object structure manually if needed,
    // but the SDK signature for sendMessageStream accepts `message` which can be string | Part | Part[].
    
    const result = await chat.sendMessageStream({ 
      message: currentParts.length === 1 && typeof currentParts[0] === 'string' 
        ? currentParts[0] 
        : currentParts 
    });

    let fullText = "";
    for await (const chunk of result) {
      const chunkText = chunk.text || "";
      fullText += chunkText;
      onChunk(chunkText);
    }

    return fullText;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};