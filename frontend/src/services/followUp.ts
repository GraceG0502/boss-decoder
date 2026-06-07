/**
 * 追问服务：POST /api/v1/follow-up
 * VITE_USE_MOCK=true 时走 Mock，否则走真实 API
 */

import type { FollowUpRequest, FollowUpResponse, ApiResponse } from '../types'
import api from './api'
import { mockFollowUpResponse } from '../mocks/followUp'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/**
 * 发送追问
 */
export async function sendFollowUp(request: FollowUpRequest): Promise<FollowUpResponse> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 900))
    return mockFollowUpResponse(request)
  }

  try {
    const response = await api.post<ApiResponse<FollowUpResponse>>(
      '/v1/follow-up',
      request,
      { timeout: 60000, validateStatus: (status) => status === 200 }
    )
    if (response.data.code === 200 && response.data.data) {
      return response.data.data
    }
    throw new Error(response.data.message || '追问失败')
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'response' in error) {
      const axiosError = error as {
        response?: { data?: ApiResponse<FollowUpResponse> }
      }
      const message = axiosError.response?.data?.message
      if (message) {
        throw new Error(message, { cause: error })
      }
    }
    throw error
  }
}
