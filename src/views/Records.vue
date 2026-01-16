<template>
  <div class="records-container">
    <h3 class="page-title mb-4">健康评估记录 (Sessions)</h3>

    <div class="table-card">
      <!-- Filters -->
      <div class="filter-bar">
        <el-row :gutter="16">
          <el-col :span="4">
            <el-select
              v-model="filters.track"
              placeholder="所有赛道"
              clearable
              :loading="track_options_loading"
              @change="on_filters_change"
            >
              <el-option
                v-for="opt in track_options"
                :key="opt.name"
                :label="opt.display_name || opt.name"
                :value="opt.name"
              />
            </el-select>
          </el-col>
          <el-col :span="4">
            <el-select
              v-model="filters.status"
              placeholder="所有状态"
              clearable
              @change="on_filters_change"
            >
              <el-option label="已转化" value="已转化" />
              <el-option label="未转化" value="未转化" />
            </el-select>
          </el-col>
          <el-col :span="4">
            <el-select
              v-model="filters.channel_source"
              placeholder="来源渠道"
              clearable
              :loading="channel_options_loading"
              @change="on_filters_change"
            >
              <el-option
                v-for="opt in channel_options"
                :key="opt.id"
                :label="opt.label"
                :value="opt.id"
              />
            </el-select>
          </el-col>
          <el-col :span="4">
            <el-date-picker
              v-model="filters.report_date"
              type="date"
              placeholder="报告日期"
              value-format="YYYY-MM-DD"
              clearable
              style="width: 100%"
              @change="on_filters_change"
            />
          </el-col>
          <el-col :span="8" class="text-right">
            <el-input
              v-model="filters.search"
              placeholder="搜索 User ID 或 Record ID..."
              clearable
              @keyup.enter="on_filters_change"
            >
              <template #append>
                <el-button :icon="Search" @click="on_filters_change" />
              </template>
            </el-input>
          </el-col>
        </el-row>
      </div>

      <!-- Table -->
      <el-table
        class="records-table"
        :data="records"
        v-loading="loading"
        style="width: 100%"
        row-key="rid"
      >
        <el-table-column prop="rid" label="记录 ID (Session)" width="180">
          <template #default="{ row }">
            <span class="font-monospace fw-bold">{{ row.rid }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="uid" label="用户 ID" width="100">
          <template #default="{ row }">
            <span class="font-monospace text-muted">{{ row.uid }}</span>
            <el-icon v-if="row.uid === 'U-8888'" class="ms-1 text-primary" title="回头客"><Refresh /></el-icon>
          </template>
        </el-table-column>

        <el-table-column label="来源渠道（点击修改）" align="center" width="240">
          <template #default="{ row }">
            <el-popover
              placement="bottom-start"
              trigger="manual"
              :width="200"
              :visible="popover_open_session_id === String(row.session_id || '')"
            >
              <template #reference>
                <div class="channel-cell" @click.stop="open_channel_popover(row)">
                  <template v-if="row.channel_source">
                    <span class="channel-pill">
                      <img
                        class="channel-icon-img"
                        :src="get_channel_icon_url(get_channel_icon_key(row.channel_source))"
                        alt=""
                        loading="lazy"
                      />
                      <span class="channel-label">{{ row.channel_source }}</span>
                      <span v-if="row.channel_ext_id" class="channel-ext">
                        {{ row.channel_ext_id }}
                      </span>
                    </span>
                  </template>
                  <template v-else>
                    <span class="channel-pill-empty">
                      <span class="channel-plus">+</span>
                      标记来源
                    </span>
                  </template>
                </div>
              </template>

              <div class="popover-title">添加来源</div>
              <el-select
                v-model="channel_form_source"
                clearable
                placeholder="选择来源"
                size="small"
                class="w-100"
                :loading="channel_options_loading"
              >
                <el-option
                  v-for="opt in channel_options"
                  :key="opt.id"
                  :label="opt.label"
                  :value="opt.id"
                />
              </el-select>
              <el-input
                v-model="channel_form_ext_id"
                placeholder="ID/备注（选填）"
                size="small"
                class="w-100 mt-2"
                clearable
              />
              <div class="popover-actions">
                <el-button size="small" @click="close_channel_popover">取消</el-button>
                <el-button
                  size="small"
                  type="primary"
                  :loading="channel_saving"
                  @click="save_channel_source(row)"
                >
                  保存
                </el-button>
              </div>
            </el-popover>
          </template>
        </el-table-column>

         <el-table-column prop="health_score" label="健康评分" width="110">
          <template #default="{ row }">
             <template
               v-if="
                 typeof row.health_score === 'number' &&
                 !Number.isNaN(row.health_score) &&
                 row.health_score > 0
               "
             >
              <el-tag :type="get_score_tag_type(row.health_score)" effect="dark">
                {{ row.health_score }}
              </el-tag>
            </template>
            <template v-else>
              <span class="text-muted"></span>
            </template>
          </template>
        </el-table-column>

        <el-table-column prop="track" width="260" label="咨询赛道">
          <template #default="{ row }">
            <el-tag effect="plain" type="info" class="track-tag">{{ row.track }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="risk" width="200" label="风险评级" show-overflow-tooltip="true" >
          <template #default="{ row }">
            <div :class="getRiskClass(row.risk)">
              <el-icon><component :is="getRiskIcon(row.risk)" /></el-icon>
              {{ row.risk }}风险
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="time" width="150" label="报告时间" />

        <el-table-column prop="status" width="100" label="转化">
          <template #default="{ row }">
            <el-tag v-if="row.status === '已转化'" type="success" effect="dark">
              <el-icon class="me-1"><Select /></el-icon> 已转化
            </el-tag>
            <el-tag v-else type="info" effect="dark">未转化</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="{ row }">
            <el-button 
              size="small" 
              type="primary" 
              plain 
              @click="viewDetail(row)"
            >
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Pagination -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="fetchData"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Search,
  Select,
  WarningFilled,
  CircleCheckFilled,
  WarnTriangleFilled,
  Refresh
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  getRecordsList,
  get_channel_sources_config,
  get_tracks,
  update_record_channel_source
} from '@/api'
import { get_channel_icon_url } from '@/utils/channel_icons'

const router = useRouter()
const loading = ref(false)
const records = ref<any[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

const channel_options_loading = ref(false)
const channel_options = ref<{ id: string; label: string; icon_key: string | null }[]>([])
const popover_open_session_id = ref<string>('')
const channel_form_source = ref<string | null>(null)
const channel_form_ext_id = ref<string>('')
const channel_saving = ref(false)

const track_options_loading = ref(false)
const track_options = ref<{ name: string; display_name: string }[]>([])

const filters = reactive({
  track: '',
  status: '',
  channel_source: '',
  report_date: '',
  search: ''
})

const viewDetail = (row: any) => {
  // Use session_id if available, otherwise fallback to rid if that's what API expects
  // Based on docs, detail endpoint is /admin/records/{session_id}
  // And list item has session_id field.
  const id = row.session_id || row.rid
  router.push(`/records/${id}`)
}

const on_filters_change = () => {
  currentPage.value = 1
  fetchData()
}

const fetchData = async () => {
  loading.value = true
  try {
    const res: any = await getRecordsList({
      page: currentPage.value,
      page_size: pageSize.value,
      ...filters
    })
    records.value = res.records
    total.value = res.total
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const load_track_options = async () => {
  track_options_loading.value = true
  try {
    const res = await get_tracks()
    track_options.value = Array.isArray(res) ? res : []
  } catch (e) {
    track_options.value = []
  } finally {
    track_options_loading.value = false
  }
}

const load_channel_options = async () => {
  channel_options_loading.value = true
  try {
    const res = await get_channel_sources_config()
    channel_options.value = res.options || []
  } catch (e) {
    channel_options.value = []
  } finally {
    channel_options_loading.value = false
  }
}

const find_channel_option = (channel_source: string) => {
  return channel_options.value.find((o) => o.id === channel_source) || null
}

const get_channel_icon_key = (channel_source: string) => {
  const opt = find_channel_option(channel_source)
  return opt?.icon_key || 'other'
}

const open_channel_popover = (row: any) => {
  const sid = String(row.session_id || '')
  if (!sid) return
  popover_open_session_id.value = sid
  channel_form_source.value = row.channel_source ?? null
  channel_form_ext_id.value = row.channel_ext_id ?? ''
}

const close_channel_popover = () => {
  popover_open_session_id.value = ''
  channel_form_source.value = null
  channel_form_ext_id.value = ''
}

const save_channel_source = async (row: any) => {
  const sid = String(row.session_id || '')
  if (!sid) return
  channel_saving.value = true
  try {
    const payload = {
      channel_source: channel_form_source.value || null,
      channel_ext_id: (channel_form_ext_id.value || '').trim() || null
    }
    const res = await update_record_channel_source(sid, payload)
    row.channel_source = res.channel_source
    row.channel_ext_id = res.channel_ext_id
    close_channel_popover()
    ElMessage.success('已保存')
  } catch (e) {
    ElMessage.error('保存失败')
  } finally {
    channel_saving.value = false
  }
}

const get_score_tag_type = (score: number) => {
  if (score >= 80) return 'success'
  if (score >= 60) return 'warning'
  return 'danger'
}

const getRiskClass = (risk: string) => {
  if (risk === '高') return 'text-danger fw-bold'
  if (risk === '中') return 'text-warning fw-bold'
  return 'text-success fw-bold'
}

const getRiskIcon = (risk: string) => {
  if (risk === '高') return 'WarnTriangleFilled'
  if (risk === '中') return 'WarningFilled'
  return 'CircleCheckFilled'
}

onMounted(() => {
  load_track_options()
  load_channel_options()
  fetchData()
})
</script>

<style scoped>
.page-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #0f172a;
}

.table-card {
  background: #fff;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  padding: 24px;
  overflow: hidden;
}

.table-card :deep(.el-scrollbar__wrap) {
  overflow-x: auto !important;
}

.records-table :deep(.el-table__cell) {
  white-space: nowrap;
}

.records-table :deep(.cell) {
  white-space: nowrap;
}

.filter-bar {
  padding-bottom: 24px;
  border-bottom: 1px solid #f1f5f9;
  margin-bottom: 0;
}

.text-right {
  text-align: right;
}

.font-monospace {
  font-family: monospace;
}

.track-tag {
  background: #f8fafc;
  border-color: #e2e8f0;
  color: #334155;
}

.text-danger { color: #ef4444; }
.text-warning { color: #f59e0b; }
.text-success { color: #10b981; }
.text-muted { color: #94a3b8; }
.text-primary { color: #3b82f6; }
.fw-bold { font-weight: 600; }

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.w-100 {
  width: 100%;
}

.mt-2 {
  margin-top: 8px;
}

.channel-cell {
  cursor: pointer;
}

.channel-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #0f172a;
  border: 1px solid #e2e8f0;
  font-size: 12px;
  max-width: 100%;
  white-space: nowrap;
}

.channel-pill-empty {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px dashed #cbd5e1;
  color: #64748b;
  background: #f8fafc;
  font-size: 12px;
}

.channel-plus {
  font-weight: 800;
}

.channel-icon-img {
  width: 14px;
  height: 14px;
  border-radius: 3px;
  object-fit: cover;
}

.channel-ext {
  opacity: 0.85;
  font-family: monospace;
}

.popover-title {
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 10px;
}

.popover-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>
