import { api } from '@/services/api/apiClient';

// ── Types (mirror SupportTicketResponseDto / SupportChatMessage(Payload)Dto) ───

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type SenderRole = 'USER' | 'AGENT' | 'SYSTEM';

/** Mirrors SupportTicketResponseDto. Dates arrive as ISO 8601 strings. */
export interface Ticket {
  id: string;
  userId: string;
  /** The opening message text — shown as the ticket subject in the list. */
  message: string;
  status: TicketStatus;
  /** Timestamp of the most recent message; drives "active first" ordering. */
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors SupportChatMessage(Payload)Dto — the wire shape of one chat message.
 *  Identical for REST history, the REST send response, and live WS frames. */
export interface Message {
  id: string;
  ticketId: string;
  senderRole: SenderRole;
  /** The user ID of the author; null for AGENT/SYSTEM messages. */
  senderUserId: string | null;
  content: string;
  /** ISO 8601 timestamp. */
  createdAt: string;
}

/** Mirrors PaginatedSupportChatMessagesDto. */
export interface PaginatedMessages {
  messages: Message[];
  total: number;
  hasMore: boolean;
}

const PAGE_SIZE = 50;

// ── Service ───────────────────────────────────────────────────────────────────

export const ticketsApi = {
  getTickets() {
    return api.get<Ticket[]>('/support/tickets');
  },

  /** Starts a talk with the first message of it. */
  create(message: string) {
    return api.post<{ ticketId: string }>('/support/tickets', { message });
  },

  /** The newest messages, in the order of the talk. Leaves out the newest `skip` of them. */
  getMessages(ticketId: string, skip = 0) {
    return api.get<PaginatedMessages>(
      `/support/tickets/${ticketId}/messages?limit=${PAGE_SIZE}&offset=${skip}`,
    );
  },

  /** Answers with the message as it was stored. Everybody in the talk gets it live. */
  sendMessage(ticketId: string, content: string) {
    return api.post<Message>(`/support/tickets/${ticketId}/messages`, { content });
  },
};
