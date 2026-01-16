import request from './request'

export interface KnowledgeFile {
  id: number
  filename: string
  oss_url: string
  kb_type: 'safety' | 'science' | 'product'
  tags: string[]
  status: 'uploading' | 'processing' | 'completed' | 'failed'
  error_msg: string | null
  created_at: string
}

export interface UploadParams {
  file: File
  kb_type: string
  tags?: string[]
}

export interface SearchResult {
  content: string
  doc_id: number
  kb_type: string
  source: string
  distance: number
}

export interface FileListResponse {
  total: number
  files: KnowledgeFile[]
}

export const uploadFile = (data: UploadParams) => {
  const formData = new FormData()
  formData.append('file', data.file)
  formData.append('kb_type', data.kb_type)
  if (data.tags) {
    formData.append('tags', JSON.stringify(data.tags))
  }
  return request.post<KnowledgeFile>('/knowledge/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

export const getFiles = (params?: { kb_type?: string; status?: string; page?: number; page_size?: number }) => {
  return request.get<FileListResponse>('/knowledge/files', { params })
}

export const deleteFile = (id: number) => {
  return request.delete<{ message: string }>(`/knowledge/files/${id}`)
}

export const searchKnowledge = (data: { query: string; kb_types?: string[]; tags?: string[]; limit?: number }) => {
  return request.post<SearchResult[]>('/knowledge/search', data)
}
