import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";
import {
  getAntiplagiatChecks,
  refreshAntiplagiatCheck,
  retryAntiplagiatCheck,
  startAntiplagiatCheck,
} from "../api/antiplagiatAPI";
import { GetAntiplagiatChecksParams } from "./antiplagiatTypes";

function retryUnlessClientError(failureCount: number, error: unknown) {
  if (
    axios.isAxiosError(error) &&
    [401, 403, 404].includes(error.response?.status ?? 0)
  ) {
    return false;
  }
  return failureCount < 2;
}

export const antiplagiatQueries = {
  checks: (params?: GetAntiplagiatChecksParams) =>
    queryOptions({
      queryKey: ["antiplagiat", "checks", params],
      queryFn: () => getAntiplagiatChecks(params),
      retry: retryUnlessClientError,
      staleTime: 1000 * 30, // 30 секунд
    }),
};

export const useRefreshAntiplagiatCheckMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (checkId: string) => refreshAntiplagiatCheck(checkId),
    onSuccess: () => {
      toast.success("Результаты проверки обновлены");
      queryClient.invalidateQueries({ queryKey: ["antiplagiat"] });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Не удалось обновить статус проверки";
      toast.error(msg);
    },
  });
};

export const useRetryAntiplagiatCheckMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (checkId: string) => retryAntiplagiatCheck(checkId),
    onSuccess: () => {
      toast.success("Проверка отправлена на повторный запуск");
      queryClient.invalidateQueries({ queryKey: ["antiplagiat"] });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Не удалось повторить проверку";
      toast.error(msg);
    },
  });
};

export const useStartAntiplagiatCheckMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (checkId: string) => startAntiplagiatCheck(checkId),
    onSuccess: () => {
      toast.success("Проверка успешно запущена");
      queryClient.invalidateQueries({ queryKey: ["antiplagiat"] });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Не удалось запустить проверку";
      toast.error(msg);
    },
  });
};
