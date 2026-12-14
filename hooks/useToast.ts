import { showToast, type ToastOptions } from '@/components/ui/Toast';

export type { ToastOptions };

/** The app's toast (components/ui/Toast). It shows under an open sheet, so close the sheet first. */
export function useToast(): (message: string, options?: ToastOptions) => void {
  return showToast;
}
