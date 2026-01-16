<template>
  <div class="knowledge-container">
    <div class="page-header">
      <div>
        <h3 class="page-title">企业知识中台</h3>
        <p class="page-subtitle">知识库状态管理与上传</p>
      </div>
      <el-button type="primary" size="large" @click="toggleUploadModal">
        <el-icon class="el-icon--left"><Upload /></el-icon>上传新资料
      </el-button>
    </div>

    <!-- Status Cards -->
    <el-row :gutter="20" class="card-row">
      <el-col :span="8" v-for="(info, type) in folderInfoMap" :key="type">
        <div 
          class="folder-card" 
          :class="[`folder-${type}`, { active: currentKbFilter === type }]"
          @click="filterKb(type)"
        >
          <div class="folder-card-body">
            <div class="folder-header">
              <div class="folder-icon-wrapper">
                <el-icon :size="32"><component :is="info.icon" /></el-icon>
              </div>
              <span class="folder-badge" :class="info.badgeClass">{{ info.folderName }}</span>
            </div>
            <h5 class="folder-title">{{ info.name }}</h5>
            <p class="folder-status">状态：{{ info.status }}</p>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- Upload Area -->
    <transition name="el-zoom-in-top">
      <div v-if="isUploadVisible" class="upload-section">
        <div class="upload-card">
          <h5 class="section-title">资料上传向导</h5>
          <div class="upload-form">
            <div class="form-item file-input">
               <input type="file" class="custom-file-input" ref="fileInput" @change="handleFileChange" style="width: 60%">
            </div>
            <div class="form-item">
              <el-select v-model="uploadForm.kb_type" placeholder="选择知识库" style="width: 80%">
                <el-option label="Folder C: 产品转化" value="product" />
                <el-option label="Folder B: 赛道科普" value="science" />
                <el-option label="Folder A: 安全红线" value="safety" />
              </el-select>
            </div>
            <div class="form-item">
              <el-select v-model="uploadForm.scope" placeholder="选择Agent范围" style="width: 80%">
                <el-option label="双端共享" value="shared" />
                <el-option label="仅健康 Agent" value="health" />
                <el-option label="仅内容 Agent" value="content" />
              </el-select>
            </div>
            <div class="form-item action-btn">
              <el-button type="success" style="width: 100%" @click="handleUpload" :loading="isUploading">
                {{ isUploading ? '上传中...' : '开始 AI 学习' }}
              </el-button>
            </div>
          </div>
          
          <div v-if="uploadProgress > 0" class="progress-wrapper">
            <el-progress :percentage="uploadProgress" :status="uploadStatus === 'fail' ? 'exception' : (uploadProgress === 100 ? 'success' : '')" />
          </div>
          <div v-if="uploadMessage" class="status-message" :class="uploadStatus === 'fail' ? 'text-danger' : 'text-success'">
            {{ uploadMessage }}
          </div>
        </div>
      </div>
    </transition>

    <!-- File List Table -->
    <el-card class="table-card" shadow="never" :body-style="{ padding: '0' }">
      <template #header>
        <div class="card-header">
          <span class="fw-bold"><el-icon class="header-icon"><Folder /></el-icon> {{ tableTitle }}</span>
        </div>
      </template>
      
      <el-table :data="files" style="width: 100%" :row-style="{ height: '60px' }">
        <el-table-column label="文件名" min-width="250">
          <template #default="scope">
            <div class="file-name-cell">
              <el-icon class="file-icon"><Document /></el-icon>
              <span class="file-name">{{ scope.row.filename }}</span>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="所属库" width="180">
          <template #default="scope">
            <el-tag :type="getFolderTagType(scope.row.kb_type)" effect="light" class="folder-tag" :class="'tag-' + scope.row.kb_type">
              {{ getFolderName(scope.row.kb_type) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="Agent 应用范围" width="200">
          <template #default="scope">
            <div v-if="scope.row.tags.includes('shared')" class="scope-badge scope-both">
              <el-icon><Connection /></el-icon> 双端共享
            </div>
            <div v-else-if="scope.row.tags.includes('health')" class="scope-badge scope-health">
              <el-icon><FirstAidKit /></el-icon> 健康 Agent
            </div>
            <div v-else-if="scope.row.tags.includes('content')" class="scope-badge scope-content">
              <el-icon><EditPen /></el-icon> 内容 Agent
            </div>
            <div v-else>
              <el-tag size="small">{{ scope.row.tags.join(',') }}</el-tag>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="状态" width="150">
          <template #default="scope">
             <div class="status-cell">
               <el-icon :class="getStatusColor(scope.row.status)"><component :is="getStatusIcon(scope.row.status)" /></el-icon>
               <span :class="getStatusColor(scope.row.status)">{{ scope.row.status }}</span>
             </div>
          </template>
        </el-table-column>
        
        <el-table-column label="更新时间" width="180">
          <template #default="scope">
            <span class="text-muted">{{ formatDate(scope.row.created_at) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="100" align="center">
          <template #default="scope">
             <el-button type="danger" link size="small" @click="handleDelete(scope.row.id)">删除</el-button>
          </template>
        </el-table-column>
        
        <template #empty>
          <el-empty description="暂无数据" />
        </template>
      </el-table>
      <div class="pagination-wrapper" v-if="total > 0">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { getFiles, uploadFile, deleteFile, type KnowledgeFile } from '@/api/knowledge'
import { 
  Upload, Folder, Document, Connection, FirstAidKit, EditPen, 
  CircleCheckFilled, CircleCloseFilled, Loading, Lock, Reading, Coin,
  Wallet
} from '@element-plus/icons-vue'

// Types
type KbType = 'safety' | 'science' | 'product'

// State
const files = ref<KnowledgeFile[]>([])
const currentKbFilter = ref<KbType | 'all'>('all')
const isUploadVisible = ref(false)
const isUploading = ref(false)
const uploadProgress = ref(0)
const uploadStatus = ref('') // 'success' | 'fail' | ''
const uploadMessage = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File | null>(null)

// Pagination State
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const uploadForm = ref({
  kb_type: 'science',
  scope: 'shared'
})

// Constants & Maps
const folderInfoMap = {
  safety: { 
    name: '安全与红线库', 
    folderName: 'Folder A', 
    badgeClass: 'badge-safety', 
    status: '已生效 (Effective)',
    icon: 'Lock'
  },
  science: { 
    name: '七大赛道科普库', 
    folderName: 'Folder B', 
    badgeClass: 'badge-science', 
    status: '已学习 (Learned)',
    icon: 'Reading'
  },
  product: { 
    name: '产品与转化库', 
    folderName: 'Folder C', 
    badgeClass: 'badge-product', 
    status: '已关联 (Associated)',
    icon: 'Wallet'
  }
}

// Computed
const tableTitle = computed(() => {
  return currentKbFilter.value === 'all' 
    ? '所有文件列表' 
    : `${folderInfoMap[currentKbFilter.value as KbType].name}列表`
})

// Methods
const fetchFiles = async () => {
  try {
    const params: any = {
      page: currentPage.value,
      page_size: pageSize.value
    }
    
    if (currentKbFilter.value !== 'all') {
      params.kb_type = currentKbFilter.value
    }

    const res = await getFiles(params)
    
    // Handle both old array format and new { total, files } format
    if (Array.isArray(res)) {
      files.value = res
      total.value = res.length
    } else if (res && Array.isArray(res.files)) {
      files.value = res.files
      total.value = res.total
    } else {
      files.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('Failed to fetch files', error)
    files.value = []
    total.value = 0
  }
}

const filterKb = (type: KbType) => {
  currentKbFilter.value = currentKbFilter.value === type ? 'all' : type
  currentPage.value = 1 // Reset to first page
  fetchFiles()
}

const toggleUploadModal = () => {
  isUploadVisible.value = !isUploadVisible.value
}

const handleFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  if (input.files && input.files.length > 0) {
    selectedFile.value = input.files[0]
  }
}

const handleUpload = async () => {
  if (!selectedFile.value) {
    alert('请先选择文件')
    return
  }

  isUploading.value = true
  uploadProgress.value = 0
  uploadStatus.value = ''
  uploadMessage.value = ''

  const interval = setInterval(() => {
    if (uploadProgress.value < 90) {
      uploadProgress.value += 10
    }
  }, 200)

  try {
    await uploadFile({
      file: selectedFile.value,
      kb_type: uploadForm.value.kb_type,
      tags: [uploadForm.value.scope]
    })
    
    uploadProgress.value = 100
    uploadStatus.value = 'success'
    uploadMessage.value = '上传成功，正在进行后台向量化处理...'
    setTimeout(() => {
      isUploadVisible.value = false
      selectedFile.value = null
      if (fileInput.value) fileInput.value.value = ''
      uploadProgress.value = 0
      uploadStatus.value = ''
      uploadMessage.value = ''
      fetchFiles()
    }, 1500)
  } catch (error) {
    console.error('Upload failed', error)
    uploadStatus.value = 'fail'
    uploadMessage.value = '上传失败，请重试'
  } finally {
    clearInterval(interval)
    isUploading.value = false
  }
}

const handleDelete = async (id: number) => {
  if (!confirm('确定要删除该文件吗？')) return
  try {
    await deleteFile(id)
    fetchFiles()
  } catch (error) {
    console.error('Delete failed', error)
  }
}

const handleSizeChange = (val: number) => {
  pageSize.value = val
  fetchFiles()
}

const handlePageChange = (val: number) => {
  currentPage.value = val
  fetchFiles()
}

// Helper Functions
const getFolderName = (type: string) => {
  const map: Record<string, string> = {
    safety: '安全与红线库',
    science: '七大赛道科普库',
    product: '产品与转化库'
  }
  return map[type] || type
}

const getFolderTagType = (type: string) => {
  const map: Record<string, string> = {
    safety: 'danger',
    science: '', // primary (default)
    product: 'warning'
  }
  return map[type] || 'info'
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': return 'CircleCheckFilled'
    case 'processing': return 'Loading'
    case 'failed': return 'CircleCloseFilled'
    default: return 'Loading'
  }
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed': return 'text-success'
    case 'processing': return 'text-primary'
    case 'failed': return 'text-danger'
    default: return 'text-muted'
  }
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  return dateStr.substring(0, 10)
}

onMounted(() => {
  fetchFiles()
})
</script>

<style scoped>
.knowledge-container {
  padding: 0 0 20px 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-title {
  font-size: 24px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px 0;
}

.page-subtitle {
  color: #64748b;
  margin: 0;
  font-size: 14px;
}

/* Folder Cards */
.folder-card {
  background: #fff;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  height: 100%;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  overflow: hidden;
}

.folder-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0,0,0,0.05);
}

.folder-card.active {
  border-color: currentColor; /* will inherit color from folder-type class */
  background-color: #fff;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

.folder-card-body {
  padding: 24px;
}

.folder-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
}

.folder-icon-wrapper {
  font-size: 32px;
  display: flex;
  align-items: center;
}

.folder-badge {
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  height: fit-content;
}

.folder-title {
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 8px;
}

.folder-status {
  font-size: 13px;
  color: #64748b;
}

/* Card Variations */
.folder-safety { color: #dc3545; }
.folder-safety.active { border-color: #dc3545; }
.folder-safety .folder-icon-wrapper { color: #dc3545; }
.badge-safety { background-color: rgba(220, 53, 69, 0.1); color: #dc3545; }

.folder-science { color: #0d6efd; }
.folder-science.active { border-color: #0d6efd; }
.folder-science .folder-icon-wrapper { color: #0d6efd; }
.badge-science { background-color: rgba(13, 110, 253, 0.1); color: #0d6efd; }

.folder-product { color: #f59e0b; }
.folder-product.active { border-color: #f59e0b; }
.folder-product .folder-icon-wrapper { color: #f59e0b; }
.badge-product { background-color: rgba(245, 158, 11, 0.1); color: #1e293b; }

/* Upload Section */
.upload-section {
  margin-top: 24px;
  margin-bottom: 24px;
}

.upload-card {
  background: #f8fafc;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid #e2e8f0;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #334155;
}

.upload-form {
  display: flex;
  gap: 15px;
  align-items: center;
  flex-wrap: wrap;
}

.form-item {
  flex: 1;
  min-width: 200px;
}

.file-input {
  flex: 1.5;
}

.action-btn {
  flex: 0.5;
  min-width: 120px;
}

.custom-file-input {
  display: block;
  width: 100%;
  padding: 7px 12px;
  font-size: 14px;
  line-height: 1.5;
  color: #334155;
  background-color: #fff;
  background-clip: padding-box;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
}

.custom-file-input:focus {
  border-color: #3b82f6;
  outline: 0;
}

.progress-wrapper {
  margin-top: 15px;
}

.status-message {
  font-size: 13px;
  margin-top: 8px;
}

/* Table */
.table-card {
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  overflow: hidden;
  margin-top: 24px;
}

.card-header {
  display: flex;
  align-items: center;
  font-size: 15px;
  color: #0f172a;
}

.header-icon {
  margin-right: 6px;
  font-size: 16px;
  color: #64748b;
}

.file-name-cell {
  display: flex;
  align-items: center;
}

.file-icon {
  margin-right: 10px;
  font-size: 18px;
  color: #94a3b8;
}

.file-name {
  font-weight: 500;
  color: #334155;
}

.folder-tag {
  font-weight: 500;
  border: 0;
}

.tag-safety { background-color: rgba(220, 53, 69, 0.1); color: #dc3545; }
.tag-science { background-color: rgba(13, 110, 253, 0.1); color: #0d6efd; }
.tag-product { background-color: rgba(245, 158, 11, 0.1); color: #854d0e; }

.scope-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  color: #fff;
  gap: 4px;
}

.scope-both { background-color: #6f42c1; }
.scope-health { background-color: #198754; }
.scope-content { background-color: #0dcaf0; color: #000; }

.status-cell {
  display: flex;
  align-items: center;
  font-size: 13px;
  gap: 4px;
}

.text-success { color: #10b981; }
.text-primary { color: #3b82f6; }
.text-danger { color: #ef4444; }
.text-muted { color: #94a3b8; }

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  padding: 16px;
  border-top: 1px solid #ebeef5;
}
</style>
