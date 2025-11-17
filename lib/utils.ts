// Utility functions for React Native

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(date: Date, formatStr: string): string {
  // Basic date formatting - for more complex needs, use date-fns
  return date.toLocaleDateString();
}