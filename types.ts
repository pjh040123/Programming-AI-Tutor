export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface Message {
  id: string;
  role: Role;
  text: string;
  image?: string; // Data URL format (e.g., "data:image/png;base64,...")
  isError?: boolean;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
}