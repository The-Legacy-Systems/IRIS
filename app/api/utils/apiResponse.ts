// src\app\api\utils\apiResponse.ts
import type { ApiResponse } from '@/types-interfaces/api';

export function apiResponse<T>(response: ApiResponse<T>): ApiResponse<T> {
    return {
        data: response.data ?? null,
        error: response.error ?? null,
        message: response.message,
        success: response.success,
    };
}
