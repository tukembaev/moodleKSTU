import { $api_base_edu } from "shared/api/api_base_edu";
import {
  CreateTechSupportTicketPayload,
  TechSupportMessage,
  TechSupportStatus,
  TechSupportTicket,
  TechSupportTicketDetail,
} from "../model/types";

export const getTechSupportTickets = async (): Promise<TechSupportTicket[]> => {
  const response = await $api_base_edu.get<TechSupportTicket[]>(
    "v1/techsupport/tickets/"
  );
  return response.data;
};

export const getTechSupportTicket = async (
  id: string
): Promise<TechSupportTicketDetail> => {
  const response = await $api_base_edu.get<TechSupportTicketDetail>(
    `v1/techsupport/tickets/${id}/`
  );
  return response.data;
};

export const createTechSupportTicket = async (
  payload: CreateTechSupportTicketPayload
): Promise<TechSupportTicketDetail> => {
  const response = await $api_base_edu.post<TechSupportTicketDetail>(
    "v1/techsupport/tickets/",
    payload
  );
  return response.data;
};

export const sendTechSupportMessage = async (
  id: string,
  text: string
): Promise<TechSupportMessage> => {
  const response = await $api_base_edu.post<TechSupportMessage>(
    `v1/techsupport/tickets/${id}/messages/`,
    { text }
  );
  return response.data;
};

export const updateTechSupportStatus = async (
  id: string,
  status: TechSupportStatus
): Promise<TechSupportTicketDetail> => {
  const response = await $api_base_edu.patch<TechSupportTicketDetail>(
    `v1/techsupport/tickets/${id}/`,
    { status }
  );
  return response.data;
};
