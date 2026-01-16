<template>
  <div class="record-detail-page">
    <div class="page-header">
      <div class="header-left">
        <el-button link class="back-btn" @click="goBack">
          <el-icon class="me-1"><ArrowLeft /></el-icon> 返回
        </el-button>
        <div class="header-meta">
          <h3 class="page-title">
            评估详情 <span class="text-muted">#{{ record?.rid || '-' }}</span>
          </h3>
          <div class="meta-line">
            <el-tag v-if="record?.track" size="small" effect="plain" class="me-2">
              {{ record.track }}
            </el-tag>
            <span class="small text-muted">
              用户：{{ record_user_label }}
            </span>
          </div>
        </div>
      </div>

      <div class="header-right">
        <el-tag v-if="record?.status === '已转化'" type="success" effect="dark">
          <el-icon class="me-1"><Select /></el-icon> 已转化
        </el-tag>
        <el-tag v-else type="info" effect="dark">未转化</el-tag>
      </div>
    </div>

    <div class="layout-container" v-loading="loading">
      <el-row v-if="record" :gutter="24" class="h-100">
        <!-- Left: 原始问卷 -->
        <el-col :span="6" class="h-100">
          <div class="content-card h-100">
            <div class="card-header-custom">
              <span class="fw-bold small text-uppercase text-secondary">原始问卷</span>
            </div>
            <div class="card-body-scroll">
              <div v-if="message_items.length === 0" class="empty-muted">暂无问卷数据</div>
              <div v-else class="chat-thread">
                <div
                  v-for="(m, idx) in message_items"
                  :key="idx"
                  class="chat-row"
                  :class="m.role === 'user' ? 'chat-row-user' : 'chat-row-assistant'"
                >
                  <div class="chat-bubble" :class="m.role === 'user' ? 'bubble-user' : 'bubble-assistant'">
                    <div class="chat-content">{{ m.content }}</div>
                    <div v-if="m.created_at" class="chat-time">{{ format_message_time(m.created_at) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </el-col>

        <!-- Middle: A1 评估分析 + 报告快照 -->
        <el-col :span="9" class="h-100">
          <div class="content-card h-100">
            <div class="card-header-custom">
              <span class="fw-bold small text-uppercase text-secondary">A1 评估分析</span>
              <span class="small text-muted">{{ record.created_at }}</span>
            </div>
            <div class="card-body-scroll">
              <div class="report-score-box">
                <div class="score-val" :class="risk_score_class">{{ record_score }}</div>
                <div>
                  <div class="fw-bold" :class="risk_text_class">
                    {{ record_risk_label }}
                  </div>
                  <div class="small text-muted">
                    {{ record?.track ? `${record.track}` : '—' }}
                  </div>
                </div>
              </div>

              <div class="report-html" v-if="record.report_html" v-html="record.report_html"></div>
              <div v-else class="empty-muted">暂无报告快照</div>
            </div>
          </div>
        </el-col>

        <!-- Right: AI 销售助手 -->
        <el-col :span="9" class="h-100">
          <div class="content-card sales-panel h-100">
            <div class="card-header-custom sales-header">
              <div class="sales-title">
                <div class="robot-icon">
                  <el-icon><Cpu /></el-icon>
                </div>
                <span class="fw-bold text-primary">AI 销售助手</span>
              </div>
              <div class="sales-actions">
                <el-button size="small" plain @click="toggle_config">
                  <el-icon class="me-1"><Setting /></el-icon> 配置
                </el-button>
                <el-button
                  size="small"
                  type="primary"
                  :loading="generating"
                  :disabled="!has_report_snapshot"
                  @click="handle_generate"
                >
                  <el-icon class="me-1"><MagicStick /></el-icon> 生成
                </el-button>
                <el-button
                  size="small"
                  type="success"
                  plain
                  :disabled="!has_report_snapshot || steps.length === 0"
                  :loading="saving"
                  @click="handle_save"
                >
                  <el-icon class="me-1"><DocumentChecked /></el-icon> 保存
                </el-button>
              </div>
            </div>

            <div class="config-panel" v-show="show_config">
              <div class="config-row">
                <div class="config-label">语气风格 (Tone)</div>
                <el-select v-model="tone" size="small" class="config-select" :loading="tone_loading">
                  <el-option
                    v-for="t in tones"
                    :key="t.id"
                    :label="t.label"
                    :value="t.id"
                  />
                </el-select>
              </div>
            </div>

            <div class="card-body-scroll bg-soft" v-loading="sales_loading">
              <div v-if="!has_report_snapshot" class="empty-muted" style="margin-bottom: 12px;">
                暂无报告数据，报告生成后才可生成营销话术
              </div>
              <div class="channel-tag-box" :class="{ 'channel-editing': channel_editing }">
                <template v-if="!channel_editing">
                  <div class="channel-left">
                    <img
                      class="channel-source-img"
                      :src="String(channel_icon_component)"
                      alt=""
                      loading="lazy"
                    />
                    <div>
                      <div class="channel-name">{{ channel_display_name }}</div>
                      <div class="channel-source">
                        Source: {{ record?.channel_ext_id || '—' }}
                      </div>
                    </div>
                  </div>
                  <el-button link size="small" @click="start_channel_edit">
                    <el-icon class="me-1"><Edit /></el-icon> 修改
                  </el-button>
                </template>
                <template v-else>
                  <div class="channel-edit-form">
                    <div class="channel-edit-row">
                      <div class="channel-edit-label">渠道类型</div>
                      <el-select
                        v-model="channel_form_source"
                        size="small"
                        class="channel-edit-control"
                        clearable
                        placeholder="选择渠道"
                        :loading="channel_options_loading"
                      >
                        <el-option
                          v-for="opt in channel_options"
                          :key="opt.id"
                          :label="opt.label"
                          :value="opt.id"
                        />
                      </el-select>
                    </div>
                    <div class="channel-edit-row">
                      <div class="channel-edit-label">外部ID / 备注</div>
                      <el-input
                        v-model="channel_form_ext_id"
                        size="small"
                        placeholder="ID/备注（选填）"
                        clearable
                      />
                    </div>
                    <div class="channel-edit-actions">
                      <el-button size="small" @click="cancel_channel_edit">取消</el-button>
                      <el-button
                        size="small"
                        type="primary"
                        :loading="channel_saving"
                        @click="save_channel_edit"
                      >
                        保存
                      </el-button>
                    </div>
                  </div>
                </template>
              </div>

              <div class="section-title">推荐跟单话术（搜索导向）</div>

              <div v-if="steps.length === 0 && !sales_loading" class="empty-muted">
                正在生成默认「专业专家」话术…
              </div>

              <div v-for="step in steps" :key="step.step" class="pitch-card" :class="pitch_class(step.step)">
                <div class="pitch-head" :class="pitch_head_class(step.step)">
                  <span :class="pitch_label_class(step.step)">
                    {{ step.title }}
                  </span>
                  <div class="pitch-actions">
                    <el-button link size="small" @click="toggle_edit(step.step)">
                      <el-icon><Edit /></el-icon>
                    </el-button>
                    <el-button link size="small" @click="copy_text(current_step_text(step.step))">
                      <el-icon><CopyDocument /></el-icon>
                    </el-button>
                  </div>
                </div>

                <div class="pitch-body">
                  <template v-if="editing_step === step.step">
                    <el-input
                      v-model="step_text_map[step.step]"
                      type="textarea"
                      :autosize="{ minRows: 3, maxRows: 10 }"
                    />
                  </template>
                  <template v-else>
                    <div class="pitch-content">
                      <template
                        v-for="(seg, idx) in highlighted_segments(step)"
                        :key="idx"
                      >
                        <span v-if="seg.highlight" class="pitch-highlight" :title="seg.kind">
                          {{ seg.text }}
                        </span>
                        <span v-else>{{ seg.text }}</span>
                      </template>
                    </div>
                  </template>
                </div>
              </div>
            </div>

            <div class="sales-footer">
              <div class="search-keyword-card">
                <div class="search-icon">
                  <el-icon><Search /></el-icon>
                </div>
                <div class="search-info">
                  <div class="search-title">推荐搜索关键词（点击复制）</div>
                  <div class="search-text">{{ search_keyword || '0' }}</div>
                </div>
                <el-button size="small" @click="copy_text(search_keyword || '')">复制</el-button>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>

      <div v-else class="empty-page" v-if="!loading">
        未找到记录信息
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getRecordDetail } from '@/api'
import { 
  ArrowLeft,
  Select,
  Cpu,
  Setting,
  MagicStick,
  DocumentChecked,
  ChatDotSquare,
  Edit,
  CopyDocument,
  Search
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import {
  generate_sales_script,
  get_channel_sources_config,
  get_sales_script,
  get_sales_script_config,
  save_sales_script,
  update_record_channel_source,
  type SalesScriptStep,
  type SalesScriptTone
} from '@/api'
import { get_channel_icon_url } from '@/utils/channel_icons'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const record = ref<any>(null)

// ========= Messages（对话问卷） =========
type MessageItem = { role: 'user' | 'assistant'; content: string; created_at?: string }

const message_items = computed<MessageItem[]>(() => {
  const raw = record.value?.messages
  if (Array.isArray(raw)) {
    return raw
      .map(
        (m: any): MessageItem => ({
        role: m?.role === 'user' ? 'user' : 'assistant',
        content: String(m?.content || ''),
        created_at: m?.created_at ? String(m.created_at) : undefined
        })
      )
      .filter((m) => Boolean(m.content.trim()))
  }

  // 兼容旧数据：无 messages 时回退到 qna 字符串
  const qna: string = record.value?.qna || ''
  if (!qna) return []
  return qna
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((pair): MessageItem[] => {
      const qIdx = pair.indexOf('Q:')
      const aIdx = pair.indexOf('A:')
      if (qIdx !== -1 && aIdx !== -1 && aIdx > qIdx) {
        const q = pair.slice(qIdx + 2, aIdx).trim()
        const a = pair.slice(aIdx + 2).trim()
        const items: MessageItem[] = []
        if (q) items.push({ role: 'assistant', content: q })
        if (a) items.push({ role: 'user', content: a })
        return items
      }
      return [{ role: 'assistant', content: pair } as MessageItem]
    })
    .flat()
    .filter((m) => Boolean(m.content.trim()))
})

const format_message_time = (raw: string) => {
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return raw
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${mm}-${dd} ${hh}:${mi}`
}

const record_score = computed(() => {
  const val = record.value?.score
  if (typeof val === 'number' && !Number.isNaN(val)) return String(val)
  return '0'
})

const record_risk_label = computed(() => {
  const risk = record.value?.risk
  if (risk === '高') return '高风险 (High)'
  if (risk === '中') return '中风险 (Medium)'
  if (risk === '低') return '低风险 (Low)'
  return risk || '—'
})

const risk_score_class = computed(() => {
  const risk = record.value?.risk
  if (risk === '高') return 'text-danger'
  if (risk === '中') return 'text-warning'
  if (risk === '低') return 'text-success'
  return 'text-primary'
})

const risk_text_class = computed(() => risk_score_class.value)

const record_user_label = computed(() => {
  const age = record.value?.age
  const gender = record.value?.gender
  const ageTxt = typeof age === 'number' ? `${age}岁` : '—'
  const genderTxt = gender ? `${gender}` : '—'
  return `${ageTxt}（${genderTxt}）`
})

// ========= Channel Source =========
type ChannelOption = { id: string; label: string; icon_key: string | null }

const channel_options_loading = ref(false)
const channel_options = ref<ChannelOption[]>([])
const channel_editing = ref(false)
const channel_saving = ref(false)
const channel_form_source = ref<string | null>(null)
const channel_form_ext_id = ref<string>('')

const find_channel_option = (channel_source: string | null | undefined) => {
  if (!channel_source) return null
  return channel_options.value.find((o) => o.id === channel_source) || null
}

const channel_display_name = computed(() => {
  const src = record.value?.channel_source as string | null | undefined
  if (!src) return '未标记'
  return find_channel_option(src)?.label || src
})

const channel_icon_component = computed(() => {
  const src = record.value?.channel_source as string | null | undefined
  const opt = find_channel_option(src || null)
  return get_channel_icon_url(opt?.icon_key || 'other')
})

const channel_icon_color = computed(() => {
  const src = record.value?.channel_source as string | null | undefined
  const opt = find_channel_option(src || null)
  // 兼容旧代码：保留颜色字段但不再用于 URL 图标
  return opt?.icon_key ? '#0f172a' : '#64748b'
})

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

const start_channel_edit = () => {
  channel_editing.value = true
  channel_form_source.value = record.value?.channel_source ?? null
  channel_form_ext_id.value = record.value?.channel_ext_id ?? ''
}

const cancel_channel_edit = () => {
  channel_editing.value = false
  channel_form_source.value = null
  channel_form_ext_id.value = ''
}

const save_channel_edit = async () => {
  const session_id = String(route.params.id || '')
  if (!session_id) return
  channel_saving.value = true
  try {
    const payload = {
      channel_source: channel_form_source.value || null,
      channel_ext_id: (channel_form_ext_id.value || '').trim() || null
    }
    const res = await update_record_channel_source(session_id, payload)
    record.value = {
      ...(record.value || {}),
      channel_source: res.channel_source,
      channel_ext_id: res.channel_ext_id
    }
    channel_editing.value = false
    ElMessage.success('已保存')
  } catch (e) {
    ElMessage.error('保存失败，请稍后再试')
  } finally {
    channel_saving.value = false
  }
}

// ========= Sales Script =========
const tones = ref<SalesScriptTone[]>([])
const tone = ref<'expert' | 'friend'>('expert')
const tone_loading = ref(false)
const show_config = ref(false)

const steps = ref<SalesScriptStep[]>([])
const search_keyword = ref('')
const generating = ref(false)
const saving = ref(false)
const sales_loading = ref(false)
const auto_generated_once = ref(false)

const editing_step = ref<'step1' | 'step2' | 'step3' | ''>('')
const step_text_map = ref<Record<'step1' | 'step2' | 'step3', string>>({
  step1: '',
  step2: '',
  step3: ''
})

const toggle_config = () => {
  show_config.value = !show_config.value
}

const apply_steps_to_edit_map = (newSteps: SalesScriptStep[]) => {
  const map: Record<'step1' | 'step2' | 'step3', string> = {
    step1: '',
    step2: '',
    step3: ''
  }
  for (const s of newSteps) {
    if (s.step === 'step1' || s.step === 'step2' || s.step === 'step3') {
      map[s.step] = s.text || ''
    }
  }
  step_text_map.value = map
}

const persist_generated_script = async (
  session_id: string,
  payload: { tone: 'expert' | 'friend'; channel: string; channel_source: string },
  generated: { steps?: SalesScriptStep[]; search_keyword?: string }
) => {
  const stepsArr = generated.steps || []
  const map: Record<'step1' | 'step2' | 'step3', string> = {
    step1: '',
    step2: '',
    step3: ''
  }
  for (const s of stepsArr) {
    if (s.step === 'step1' || s.step === 'step2' || s.step === 'step3') {
      map[s.step] = s.text || ''
    }
  }

  try {
    await save_sales_script(session_id, {
      tone: payload.tone,
      channel: payload.channel,
      channel_source: payload.channel_source,
      step1_text: map.step1,
      step2_text: map.step2,
      step3_text: map.step3,
      search_keyword: generated.search_keyword || ''
    })
  } catch (e) {
    // 保存失败不阻塞当前展示，避免用户每次进入都必须生成时可再手动点“保存”
    ElMessage.warning('话术已生成，但自动保存失败，请稍后点「保存」')
  }
}

const load_tone_config = async () => {
  tone_loading.value = true
  try {
    const res = await get_sales_script_config()
    tones.value = res.tones || []
    const def = tones.value.find((t) => t.is_default)
    if (def) tone.value = def.id
  } catch (e) {
    // 非关键：无配置时使用默认 expert
    tones.value = []
  } finally {
    tone_loading.value = false
  }
}

const load_saved_script = async (session_id: string) => {
  try {
    const res = await get_sales_script(session_id, { tone: tone.value })
    steps.value = res.steps || []
    search_keyword.value = res.search_keyword || ''
    apply_steps_to_edit_map(steps.value)
    return res
  } catch (e) {
    // 未保存则忽略
    steps.value = []
    search_keyword.value = ''
    apply_steps_to_edit_map([])
    return null
  }
}

const strip_html_to_text = (html: string): string => {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// 是否已有“有效报告快照”（中间栏展示 report_html）。
// 注意：后端可能返回空壳 HTML（例如 <p><br/></p>），这种不应触发任何营销话术相关接口。
const has_report_snapshot = computed<boolean>(() => {
  const html = String(record.value?.report_html || '').trim()
  if (!html) return false

  const text = strip_html_to_text(html)
  if (text) {
    // 后端可能返回“暂无报告/生成中/失败”等占位内容，这类不视为已生成报告
    const placeholder_hit =
      text.length <= 30 &&
      /(暂无报告|暂无报告数据|暂无报告快照|生成中|报告生成中|生成失败|失败|error|retry)/i.test(text)
    if (!placeholder_hit) return true
  }

  // 纯结构但可能有图片/图表等内容
  return /<(img|svg|canvas|table|ul|ol|li|h[1-6])\b/i.test(html)
})

const ensure_sales_script_on_open = async (session_id: string) => {
  // 仅在首次打开详情页时自动生成一次（无保存话术的情况）
  if (auto_generated_once.value) return

  // 无报告：不请求 /sales-script 也不请求 /sales-script/generate
  if (!has_report_snapshot.value) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.info('[DEBUG][RecordDetail] skip sales-script on open: no report snapshot', {
        session_id,
        report_html_len: String(record.value?.report_html || '').length,
        report_text_len: strip_html_to_text(String(record.value?.report_html || '')).length
      })
    }
    steps.value = []
    search_keyword.value = ''
    apply_steps_to_edit_map([])
    auto_generated_once.value = true
    return
  }

  sales_loading.value = true
  try {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.info('[DEBUG][RecordDetail] ensure_sales_script_on_open start', {
        session_id,
        report_html_len: String(record.value?.report_html || '').length,
        report_text_len: strip_html_to_text(String(record.value?.report_html || '')).length
      })
    }
    const res = await load_saved_script(session_id)

    const is_saved = Boolean(res?.is_saved)
    const has_steps = Array.isArray(res?.steps) && res?.steps.length > 0

    if (is_saved && has_steps) {
      auto_generated_once.value = true
      return
    }

    // 无保存 -> 立即生成默认专家（仅右侧loading），并自动保存
    const gen_payload = {
      tone: 'expert' as const,
      channel: 'wechat_private',
      channel_source: '朋友圈海报'
    }
    tone.value = gen_payload.tone
    generating.value = true
    try {
      const gen = await generate_sales_script(session_id, gen_payload)
      steps.value = gen.steps || []
      search_keyword.value = gen.search_keyword || ''
      apply_steps_to_edit_map(steps.value)
      editing_step.value = ''
      await persist_generated_script(session_id, gen_payload, gen)
    } finally {
      generating.value = false
    }
    auto_generated_once.value = true
  } catch (e) {
    // 自动生成失败：保持空结构，让用户手动点“生成”
    auto_generated_once.value = true
  } finally {
    sales_loading.value = false
  }
}

const handle_generate = async () => {
  const session_id = String(route.params.id || '')
  if (!session_id) return
  if (!has_report_snapshot.value) {
    ElMessage.warning('暂无报告数据，无法生成营销话术')
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.info('[DEBUG][RecordDetail] blocked manual generate: no report snapshot', {
        session_id,
        report_html_len: String(record.value?.report_html || '').length
      })
    }
    return
  }
  const gen_payload = {
    tone: tone.value,
    channel: 'wechat_private',
    channel_source: '朋友圈海报'
  }
  generating.value = true
  sales_loading.value = true
  try {
    const res = await generate_sales_script(session_id, gen_payload)
    steps.value = res.steps || []
    search_keyword.value = res.search_keyword || ''
    apply_steps_to_edit_map(steps.value)
    editing_step.value = ''
    await persist_generated_script(session_id, gen_payload, res)
    ElMessage.success('话术已生成')
  } catch (e) {
    ElMessage.error('生成失败，请稍后再试')
  } finally {
    generating.value = false
    sales_loading.value = false
  }
}

const handle_save = async () => {
  const session_id = String(route.params.id || '')
  if (!session_id) return
  if (!has_report_snapshot.value) {
    ElMessage.warning('暂无报告数据，无法保存营销话术')
    return
  }
  saving.value = true
  try {
    const res = await save_sales_script(session_id, {
      tone: tone.value,
      channel: 'wechat_private',
      channel_source: '朋友圈海报',
      step1_text: step_text_map.value.step1,
      step2_text: step_text_map.value.step2,
      step3_text: step_text_map.value.step3,
      search_keyword: search_keyword.value || ''
    })
    steps.value = res.steps || []
    search_keyword.value = res.search_keyword || ''
    apply_steps_to_edit_map(steps.value)
    editing_step.value = ''
    ElMessage.success('已保存')
  } catch (e) {
    ElMessage.error('保存失败，请稍后再试')
  } finally {
    saving.value = false
  }
}

watch(tone, async () => {
  const session_id = String(route.params.id || '')
  if (!session_id) return
  if (!has_report_snapshot.value) return
  // 切换 tone 时只回显已保存内容；若未保存则保持空，用户可手动生成
  sales_loading.value = true
  try {
    await load_saved_script(session_id)
  } finally {
    sales_loading.value = false
  }
})

const toggle_edit = (step: 'step1' | 'step2' | 'step3') => {
  editing_step.value = editing_step.value === step ? '' : step
}

const current_step_text = (step: 'step1' | 'step2' | 'step3') => {
  return step_text_map.value[step] || ''
}

const copy_text = async (text: string) => {
  const val = (text || '').trim()
  if (!val) {
    ElMessage.warning('无可复制内容')
    return
  }
  try {
    await navigator.clipboard.writeText(val)
    ElMessage.success('已复制')
  } catch (e) {
    ElMessage.error('复制失败')
  }
}

type HighlightedSegment = {
  text: string
  highlight: boolean
  kind?: string
}

const normalize_highlights = (text: string, highlights: any[], stepId: string) => {
  if (!Array.isArray(highlights) || !text) return []
  const max = text.length
  const tipIdx = stepId === 'step3' ? text.indexOf('💡') : -1
  return highlights
    .map((h) => ({
      start: Number(h.start),
      end: Number(h.end),
      kind: h.kind,
      text: h.text
    }))
    .filter((h) => Number.isFinite(h.start) && Number.isFinite(h.end))
    .map((h) => ({
      start: Math.max(0, Math.min(max, h.start)),
      end: Math.max(0, Math.min(max, h.end)),
      kind: h.kind,
      text: h.text
    }))
    .filter((h) => h.end > h.start)
    .filter((h) => {
      // Step3：不高亮“💡 专家提示”及其之后的内容
      if (tipIdx >= 0 && h.start >= tipIdx) return false
      if (typeof h.text === 'string' && h.text.includes('专家提示')) return false
      return true
    })
    .sort((a, b) => a.start - b.start)
}

const highlighted_segments = (step: SalesScriptStep): HighlightedSegment[] => {
  const text = step.text || ''
  const hs = normalize_highlights(text, step.highlights || [], step.step)
  if (hs.length === 0) return [{ text, highlight: false }]
  const segs: HighlightedSegment[] = []
  let cursor = 0
  for (const h of hs) {
    if (h.start > cursor) {
      segs.push({ text: text.slice(cursor, h.start), highlight: false })
    }
    segs.push({
      text: text.slice(h.start, h.end),
      highlight: true,
      kind: h.kind
    })
    cursor = Math.max(cursor, h.end)
  }
  if (cursor < text.length) {
    segs.push({ text: text.slice(cursor), highlight: false })
  }
  return segs
}

const pitch_class = (step: string) => {
  if (step === 'step3') return 'pitch-card-warning'
  return ''
}

const pitch_head_class = (step: string) => {
  if (step === 'step3') return 'pitch-head-warning'
  return ''
}

const pitch_label_class = (step: string) => {
  if (step === 'step1') return 'text-danger'
  if (step === 'step2') return 'text-primary'
  return 'text-dark'
}

const goBack = () => {
  router.push('/records')
}

const fetchData = async () => {
  const id = route.params.id as string
  if (!id) return
  
  loading.value = true
  try {
    const res = await getRecordDetail(id)
    record.value = res
    // 无报告时，右侧销售助手禁用：不需要请求 tone 配置（避免任何 sales-script 相关请求）
    if (has_report_snapshot.value) {
      await Promise.all([load_channel_options(), load_tone_config()])
    } else {
      await load_channel_options()
    }
  } catch (e) {
    console.error('Failed to fetch record detail', e)
  } finally {
    loading.value = false
  }

  // 生成话术的 loading 只覆盖右侧面板（不阻塞全屏 loading）
  if (has_report_snapshot.value) {
    ensure_sales_script_on_open(id)
  } else {
    // 无报告：确保右侧不残留上一条记录的数据
    steps.value = []
    search_keyword.value = ''
    apply_steps_to_edit_map([])
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.record-detail-page {
  background-color: #f8fafc;
  min-height: 100vh;
}

.page-header {
  background: #fff;
  border-bottom: 1px solid #e2e8f0;
  height: 70px;
  padding: 0 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-btn {
  font-weight: 700;
  color: #64748b;
}

.header-meta .page-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 800;
  color: #0f172a;
}

.meta-line {
  margin-top: 6px;
  display: flex;
  align-items: center;
}

.layout-container {
  padding: 20px 30px;
  max-width: 1600px;
  margin: 0 auto;
  height: calc(100vh - 70px);
}

.content-card {
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
}

.card-header-custom {
  padding: 15px 20px;
  border-bottom: 1px solid #f1f5f9;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  z-index: 10;
}

.card-body-scroll {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
  background: #fff;
}

.bg-soft {
  background: rgba(248, 250, 252, 0.6);
}

.empty-muted {
  color: #94a3b8;
  font-size: 0.9rem;
}

/* Q&A */
.qa-item {
  margin-bottom: 15px;
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 15px;
}

.qa-q {
  font-weight: 700;
  font-size: 0.9rem;
  color: #1e293b;
  margin-bottom: 6px;
}

.qa-a {
  font-size: 0.85rem;
  color: #64748b;
  background: #f1f5f9;
  padding: 6px 10px;
  border-radius: 6px;
  display: inline-block;
}

/* Chat (messages) */
.chat-thread {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.chat-row {
  display: flex;
}

.chat-row-assistant {
  justify-content: flex-start;
}

.chat-row-user {
  justify-content: flex-end;
}

.chat-bubble {
  max-width: 92%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

.bubble-assistant {
  background: #f8fafc;
  color: #0f172a;
}

.bubble-user {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}

.chat-content {
  white-space: pre-wrap;
  line-height: 1.6;
  font-size: 0.9rem;
}

.chat-time {
  margin-top: 6px;
  font-size: 0.72rem;
  opacity: 0.75;
  text-align: right;
}

/* Analysis */
.report-score-box {
  background: linear-gradient(135deg, #eff6ff 0%, #fff 100%);
  border: 1px solid #bfdbfe;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
}

.score-val {
  font-size: 2.2rem;
  font-weight: 800;
  margin-right: 15px;
  line-height: 1;
}

.report-html {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 15px;
}

/* Sales Panel */
.sales-panel {
  border: 1px solid #e0e7ff;
  box-shadow: 0 10px 15px -3px rgba(99, 102, 241, 0.1);
}

.sales-header {
  background: #eef2ff;
  border-bottom: 1px solid #e0e7ff;
}

.sales-title {
  display: flex;
  align-items: center;
  gap: 10px;
}

.robot-icon {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: #2563eb;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sales-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.config-panel {
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  padding: 15px 20px;
}

.config-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.config-label {
  font-size: 0.85rem;
  color: #64748b;
  font-weight: 700;
}

.config-select {
  width: 260px;
}

.channel-tag-box {
  background: #fff;
  border: 1px dashed #94a3b8;
  border-radius: 8px;
  padding: 8px 12px;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.85rem;
  transition: 0.2s;
}

.channel-tag-box:hover {
  border-color: #6366f1;
  background: #f5f3ff;
}

.channel-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.channel-source-img {
  width: 18px;
  height: 18px;
  border-radius: 4px;
  object-fit: cover;
}

.channel-name {
  font-weight: 800;
  color: #0f172a;
  font-size: 0.85rem;
}

.channel-source {
  color: #94a3b8;
  font-size: 0.75rem;
}

.channel-editing {
  border-style: solid;
  border-color: #c7d2fe;
}

.channel-edit-form {
  width: 100%;
}

.channel-edit-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.channel-edit-label {
  width: 90px;
  font-size: 0.8rem;
  color: #64748b;
  font-weight: 700;
}

.channel-edit-control {
  width: 100%;
  flex: 1;
}

.channel-edit-row :deep(.el-input),
.channel-edit-row :deep(.el-select) {
  width: 100%;
}

.channel-edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}

.section-title {
  font-size: 0.75rem;
  font-weight: 800;
  color: #64748b;
  text-transform: uppercase;
  margin: 10px 0 12px;
}

.pitch-card {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  margin-bottom: 15px;
  transition: all 0.2s;
  background: #fff;
}

.pitch-card:hover {
  border-color: #818cf8;
  box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.1);
  transform: translateY(-2px);
}

.pitch-head {
  background: #f8fafc;
  padding: 8px 12px;
  font-size: 0.75rem;
  font-weight: 800;
  color: #64748b;
  text-transform: uppercase;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pitch-head-warning {
  background: rgba(245, 158, 11, 0.12);
}

.pitch-body {
  padding: 12px;
  font-size: 0.9rem;
  color: #334155;
  line-height: 1.6;
  position: relative;
}

.pitch-highlight {
  background-color: #fef3c7;
  color: #92400e;
  padding: 0 4px;
  border-radius: 3px;
  font-weight: 600;
  border-bottom: 1px dotted #d97706;
  cursor: help;
}

.pitch-actions {
  display: flex;
  gap: 4px;
}

.sales-footer {
  padding: 12px 15px;
  border-top: 1px solid #e2e8f0;
  background: #fff;
}

.search-keyword-card {
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.search-icon {
  width: 40px;
  height: 40px;
  background: #fff1f2;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #e11d48;
}

.search-title {
  font-size: 0.85rem;
  color: #64748b;
  margin-bottom: 2px;
}

.search-text {
  font-weight: 800;
  font-size: 0.95rem;
  color: #0f172a;
  font-family: monospace;
  letter-spacing: 0.5px;
}

.empty-page {
  padding: 40px 0;
  text-align: center;
  color: #94a3b8;
}

.text-muted {
  color: #94a3b8;
}

.small {
  font-size: 0.85rem;
}

.me-1 {
  margin-right: 4px;
}

.me-2 {
  margin-right: 8px;
}
</style>

