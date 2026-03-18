import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import { apiClient } from "@services/apiClient";

export function useApi<TData = unknown>(
  key: string[],
  url: string,
  options?: Omit<UseQueryOptions<TData>, "queryKey" | "queryFn">
) {
  return useQuery<TData>({
    queryKey: key,
    queryFn: async () => {
      const res = await apiClient.get(url);
      return res.data.data as TData;
    },
    ...options,
  });
}
