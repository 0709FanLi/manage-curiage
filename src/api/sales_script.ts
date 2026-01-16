import request from './request'

export type SalesScriptToneId = 'expert' | 'friend'

export interface SalesScriptTone {
  id: SalesScriptToneId
  label: string
  is_default: boolean
}

export interface SalesScriptHighlight {
  text: string
  start: number
  end: number
  kind: 'salutation' | 'score' | 'ingredient' | 'search_keyword' | string
}

export interface SalesScriptStep {
  step: 'step1' | 'step2' | 'step3'
  title: string
  text: string
  highlights: SalesScriptHighlight[]
}

export interface SalesScriptResponse {
  is_saved?: boolean
  steps: SalesScriptStep[]
  search_keyword: string
  variables?: Record<string, unknown>
}

export interface SalesScriptConfigResponse {
  tones: SalesScriptTone[]
}

export interface SalesScriptGenerateRequest {
  tone?: SalesScriptToneId
  channel?: string
  channel_source?: string
  recommendation_rule_id?: string | null
}

export interface SalesScriptSaveRequest {
  tone?: SalesScriptToneId
  channel?: string
  channel_source?: string
  step1_text: string
  step2_text: string
  step3_text: string
  search_keyword: string
  core_ingredient_name?: string
}

export const get_sales_script_config = () => {
  return request.get('/admin/sales-script/config') as Promise<SalesScriptConfigResponse>
}

export const generate_sales_script = (
  session_id: string,
  payload: SalesScriptGenerateRequest
) => {
  return request.post(
    `/admin/records/${session_id}/sales-script/generate`,
    payload
  ) as Promise<SalesScriptResponse>
}

export const get_sales_script = (
  session_id: string,
  params?: { tone?: SalesScriptToneId; channel?: string }
) => {
  return request.get(`/admin/records/${session_id}/sales-script`, {
    params
  }) as Promise<SalesScriptResponse>
}

export const save_sales_script = (
  session_id: string,
  payload: SalesScriptSaveRequest
) => {
  return request.put(
    `/admin/records/${session_id}/sales-script`,
    payload
  ) as Promise<SalesScriptResponse>
}



