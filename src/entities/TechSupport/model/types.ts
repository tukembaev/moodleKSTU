export type TechSupportCategory = "course" | "theme" | "test" | "other";
export type TechSupportStatus = "open" | "closed";

export interface TechSupportMessage {
  id: string;
  sender_id: number;
  sender_name: string;
  is_staff: boolean;
  text: string;
  created_at: string;
}

export interface TechSupportTicket {
  id: string;
  author_id: number;
  author_name: string;
  category: TechSupportCategory;
  description: string;
  status: TechSupportStatus;
  preview: string;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TechSupportTicketDetail extends TechSupportTicket {
  messages: TechSupportMessage[];
}

export interface CreateTechSupportTicketPayload {
  category: TechSupportCategory;
  description: string;
}
