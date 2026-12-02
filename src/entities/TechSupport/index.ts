export type {
  CreateTechSupportTicketPayload,
  TechSupportCategory,
  TechSupportMessage,
  TechSupportStatus,
  TechSupportTicket,
  TechSupportTicketDetail,
} from "./model/types";
export {
  techSupportQueries,
  useCreateTechSupportTicket,
  useSendTechSupportMessage,
  useUpdateTechSupportStatus,
} from "./model/techSupportQueries";
