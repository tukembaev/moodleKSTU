import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import {
  createTechSupportTicket,
  getTechSupportTicket,
  getTechSupportTickets,
  sendTechSupportMessage,
  updateTechSupportStatus,
} from "../api/techSupportAPI";
import { CreateTechSupportTicketPayload, TechSupportStatus } from "./types";

export const techSupportKeys = {
  all: ["tech-support"] as const,
  list: () => ["tech-support", "list"] as const,
  detail: (id: string) => ["tech-support", "detail", id] as const,
};

function errorText(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  const data = error.response?.data;
  if (data && typeof data === "object") {
    if (typeof data.detail === "string") return data.detail;
    const first = Object.values(data)[0];
    if (Array.isArray(first) && typeof first[0] === "string") return first[0];
    if (typeof first === "string") return first;
  }
  return fallback;
}

export const techSupportQueries = {
  list: () =>
    queryOptions({
      queryKey: techSupportKeys.list(),
      queryFn: getTechSupportTickets,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: techSupportKeys.detail(id),
      queryFn: () => getTechSupportTicket(id),
      refetchInterval: 10_000,
    }),
};

export function useCreateTechSupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTechSupportTicketPayload) =>
      createTechSupportTicket(payload),
    onSuccess: (ticket) => {
      toast.success("Обращение отправлено");
      queryClient.setQueryData(techSupportKeys.detail(ticket.id), ticket);
      queryClient.invalidateQueries({ queryKey: techSupportKeys.list() });
    },
    onError: (error) => {
      toast.error(errorText(error, "Не удалось отправить обращение"));
    },
  });
}

export function useSendTechSupportMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) =>
      sendTechSupportMessage(id, text),
    onSuccess: (_message, { id }) => {
      queryClient.invalidateQueries({ queryKey: techSupportKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: techSupportKeys.list() });
    },
    onError: (error) => {
      toast.error(errorText(error, "Не удалось отправить сообщение"));
    },
  });
}

export function useUpdateTechSupportStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TechSupportStatus }) =>
      updateTechSupportStatus(id, status),
    onSuccess: (ticket) => {
      queryClient.setQueryData(techSupportKeys.detail(ticket.id), ticket);
      queryClient.invalidateQueries({ queryKey: techSupportKeys.list() });
    },
    onError: (error) => {
      toast.error(errorText(error, "Не удалось изменить статус"));
    },
  });
};
