/**
 * 分析服务：POST /api/v1/analyze
 * VITE_USE_MOCK=true 时走 Mock，否则走真实 API
 */

import type { AnalyzeRequest, AnalyzeResponseData, ApiResponse } from '../types'
import api from './api'
import { mockAnalyzeResponse } from '../mocks/analyze'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/**
 * 分析对话
 */
export async function analyzeConversation(
  request: AnalyzeRequest
): Promise<AnalyzeResponseData> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 1400))
    return mockAnalyzeResponse(request)
  }

  try {
    const response = await api.post<ApiResponse<AnalyzeResponseData>>(
      '/v1/analyze',
      request,
      {
        timeout: 60000,
        validateStatus: (status) => status === 200 || status === 422,
      }
    )
    if (response.data.data) {
      return response.data.data
    }
    throw new Error(response.data.message || '分析失败')
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'response' in error) {
      const axiosError = error as {
        response?: { status?: number; data?: ApiResponse<AnalyzeResponseData> }
      }
      const payload = axiosError.response?.data
      if (payload?.data) {
        return payload.data
      }
      if (payload?.message) {
        throw new Error(payload.message, { cause: error })
      }
    }
    throw error
  }
}
