// src\types-interfaces\api.ts
export type ApiResponse<T> = {
  data?: T | null;
  error?: string | null;
  message: string;
  success: boolean;
};