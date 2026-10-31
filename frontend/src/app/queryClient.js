import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1, // try once more on failure, then show the error
      refetchOnWindowFocus: false, // don't refetch every time the tab is clicked
    },
  },
});
