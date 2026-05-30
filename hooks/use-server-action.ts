"use client";

import { useState, useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function useServerAction<TArgs extends unknown[], TResult>(
  action: (
    ...args: TArgs
  ) => Promise<{
    success: boolean;
    error?: string;
    message?: string;
    data?: TResult;
  }>,
) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const execute = useCallback(
    async (...args: TArgs) => {
      const result = await action(...args);
      if (result.success) {
        if (result.message) toast.success(result.message);
        startTransition(() => router.refresh());
      } else {
        if (result.error) toast.error(result.error);
      }
      return result;
    },
    [action, router],
  );

  return { execute, isPending };
}

export function useDialogState() {
  const [open, setOpen] = useState(false);

  const handleOpen = useCallback(() => setOpen(true), []);
  const handleClose = useCallback(() => setOpen(false), []);
  const handleToggle = useCallback(() => setOpen((prev) => !prev), []);

  return { open, setOpen, handleOpen, handleClose, handleToggle };
}

export function usePagination(initialPage = 1, initialPageSize = 10) {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const goToPage = useCallback((newPage: number) => setPage(newPage), []);
  const nextPage = useCallback(() => setPage((p) => p + 1), []);
  const prevPage = useCallback(() => setPage((p) => Math.max(1, p - 1)), []);

  return { page, pageSize, setPage: goToPage, nextPage, prevPage, setPageSize };
}
