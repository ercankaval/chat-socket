// Hand-written types that mirror the Java DTOs in chat-socket-api.
// Timestamps are epoch millis (long) — see chat-socket-api MessageDto for why.

export type ConversationType = 'DIRECT' | 'GROUP';

export type UserSummary = {
  id: string;
  email: string;
  displayName: string;
};

export type Conversation = {
  id: string;
  type: ConversationType;
  name: string | null;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
  memberIds: string[];
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: number;
};

export type AuthResponse = {
  token: string;
  userId: string;
  email: string;
  displayName: string;
};
