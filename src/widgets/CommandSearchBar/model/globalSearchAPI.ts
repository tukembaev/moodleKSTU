import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import $api_base_edu from "shared/api/api_base_edu";
import { API_URL } from "shared/api/config";
import { getStoredUser, hasAuthSession } from "shared/lib/auth";
import { SearchBar } from "./search";

const getGlobalSearchData = async (search: string): Promise<SearchBar> => {
  const isAuthed = hasAuthSession(getStoredUser());
  const url = isAuthed
    ? "v1/global-search/"
    : `${API_URL}v1/global-search/`;
  const client = isAuthed ? $api_base_edu : axios;
  const response = await client.get<SearchBar>(url, {
    params: { search },
    withCredentials: true,
  });
  return response.data;
};

export const searchQueries = {
  searchResults: (searchText: string | null) =>
    queryOptions({
      queryKey: ["search", searchText],
      queryFn: () => getGlobalSearchData(searchText as string),
      enabled: !!searchText,
    }),
};
