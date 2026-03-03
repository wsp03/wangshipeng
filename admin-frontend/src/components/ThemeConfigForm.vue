<template>
  <div class="theme-config-form">
    <!-- Loading State -->
    <div v-if="loading" class="form-loading">
      <el-skeleton :rows="5" animated />
    </div>

    <!-- Form Content -->
    <template v-else>
      <!-- Config File Tabs -->
      <el-tabs v-model="activeConfigFile" @tab-change="handleConfigFileChange">
        <el-tab-pane
          v-for="file in configFiles"
          :key="file.key"
          :label="file.label"
          :name="file.key"
        >
          <!-- Config Sections (Collapse Panels) -->
          <el-collapse
            v-model="activeSections"
            class="config-sections"
          >
            <el-collapse-item
              v-for="section in currentSections"
              :key="section.id"
              :name="section.id"
            >
              <template #title>
                <div class="section-title-wrapper">
                  <el-icon v-if="section.icon" class="section-icon">
                    <component :is="section.icon" />
                  </el-icon>
                  <span class="section-title">{{ section.title }}</span>
                  <el-tooltip v-if="section.description" :content="section.description" placement="top">
                    <el-icon class="section-info-icon"><QuestionFilled /></el-icon>
                  </el-tooltip>
                </div>
              </template>

              <!-- Section Fields -->
              <div class="section-fields">
                <template v-for="field in section.fields" :key="field.key">
                  <!-- Nested Object Field -->
                  <template v-if="isNestedKey(field.key)">
                    <FormGroup :title="getFieldLabel(field.key)">
                      <template v-for="subField in getNestedFields(field, section)" :key="subField.key">
                        <FormField
                          :field="subField"
                          :model-value="getNestedValue(subField.key)"
                          @update:model-value="updateFieldValue(subField.key, $event)"
                        />
                      </template>
                    </FormGroup>
                  </template>

                  <!-- Regular Field -->
                  <FormField
                    v-else
                    :field="field"
                    :model-value="getNestedValue(field.key)"
                    @update:model-value="updateFieldValue(field.key, $event)"
                  />
                </template>
              </div>
            </el-collapse-item>
          </el-collapse>
        </el-tab-pane>
      </el-tabs>

      <!-- Form Actions -->
      <div class="form-actions">
        <el-button type="primary" :loading="saving" @click="handleSave">
          <el-icon><Check /></el-icon>
          保存配置
        </el-button>
        <el-button @click="handleReset">
          <el-icon><RefreshRight /></el-icon>
          重置
        </el-button>
        <el-button @click="handleMerge" :loading="merging">
          <el-icon><Refresh /></el-icon>
          手动合并配置
        </el-button>
        <el-button type="info" @click="handlePreviewJSON">
          <el-icon><Document /></el-icon>
          预览JSON
        </el-button>
      </div>
    </template>

    <!-- JSON Preview Dialog -->
    <el-dialog
      v-model="previewDialogVisible"
      title="配置预览 (JSON)"
      width="800px"
      :destroy-on-close="true"
    >
      <el-input
        :model-value="JSON.stringify(currentConfig, null, 2)"
        type="textarea"
        :rows="20"
        readonly
        class="json-preview"
      />
      <template #footer>
        <el-button @click="previewDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="copyJSON">复制</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Check,
  RefreshRight,
  Refresh,
  Document,
  QuestionFilled
} from '@element-plus/icons-vue'
import { mergeConfig } from '@/api/theme'
import { getThemeSchema, getThemeConfigFiles } from '@/config/themeSchemas'
import FormField from './ThemeConfigFormField.vue'
import FormGroup from './FormGroup.vue'

const props = defineProps({
  themeName: {
    type: String,
    required: true
  },
  config: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['save', 'reset'])

// State
const loading = ref(false)
const saving = ref(false)
const merging = ref(false)
const previewDialogVisible = ref(false)

// Current configuration data (working copy)
const currentConfig = ref({})

// Active config file tab
const activeConfigFile = ref('params')

// Active collapse sections
const activeSections = ref(['homepage', 'blogger'])

// Available config files for current theme
const configFiles = computed(() => {
  return getThemeConfigFiles(props.themeName)
})

// Current sections based on active config file
const currentSections = computed(() => {
  const schema = getThemeSchema(props.themeName)
  if (!schema || !schema[activeConfigFile.value]) return []
  return schema[activeConfigFile.value].sections || []
})

// Initialize configuration
const initConfig = () => {
  // Deep clone the prop config to avoid mutations
  currentConfig.value = JSON.parse(JSON.stringify(props.config || {}))
  // Expand first section by default
  if (currentSections.value.length > 0) {
    activeSections.value = [currentSections.value[0].id]
  }
}

// Check if key contains dot notation (nested object)
const isNestedKey = (key) => {
  return key.includes('.')
}

// Get label for nested key (e.g., 'homepage.paginatePCSize' -> 'paginatePCSize')
const getFieldLabel = (key) => {
  const parts = key.split('.')
  return parts[parts.length - 1]
}

// Get nested fields for a section
const getNestedFields = (field, section) => {
  const prefix = field.key
  return section.fields
    .filter(f => f.key.startsWith(prefix + '.'))
    .map(f => ({
      ...f,
      key: f.key.substring(prefix.length + 1),
      fullKey: f.key
    }))
}

// Get value from nested object using dot notation
const getNestedValue = (key) => {
  const parts = key.split('.')
  let value = currentConfig.value

  for (const part of parts) {
    if (value && typeof value === 'object' && part in value) {
      value = value[part]
    } else {
      return undefined
    }
  }

  return value
}

// Set value in nested object using dot notation
const setNestedValue = (obj, key, value) => {
  const parts = key.split('.')
  const lastPart = parts.pop()

  let current = obj
  for (const part of parts) {
    if (!(part in current) || typeof current[part] !== 'object') {
      current[part] = {}
    }
    current = current[part]
  }

  current[lastPart] = value
}

// Update field value
const updateFieldValue = (key, value) => {
  setNestedValue(currentConfig.value, key, value)
}

// Handle config file tab change
const handleConfigFileChange = (tabName) => {
  activeConfigFile.value = tabName
  // Reset active sections
  if (currentSections.value.length > 0) {
    activeSections.value = [currentSections.value[0].id]
  }
}

// Handle save
const handleSave = async () => {
  // Validate configuration before saving
  const validationErrors = validateConfig()
  if (validationErrors.length > 0) {
    ElMessage.error('配置验证失败：\n' + validationErrors.join('\n'))
    return
  }

  try {
    await ElMessageBox.confirm(
      '确定要保存当前配置吗？保存后将自动触发配置合并。',
      '确认保存',
      {
        confirmButtonText: '保存',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    saving.value = true
    emit('save', {
      fileName: configFiles.value.find(f => f.key === activeConfigFile.value)?.fileName,
      config: currentConfig.value
    })
  } catch (error) {
    // User cancelled
  } finally {
    saving.value = false
  }
}

// Validate configuration
const validateConfig = () => {
  const errors = []
  const schema = getThemeSchema(props.themeName)

  if (!schema || !schema[activeConfigFile.value]) return errors

  const sections = schema[activeConfigFile.value].sections || []

  for (const section of sections) {
    for (const field of section.fields) {
      const value = getNestedValue(field.key)

      // Required field validation
      if (field.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field.label} 是必填项`)
      }

      // Type-specific validation
      if (value !== undefined && value !== null) {
        // Number range validation
        if (field.type === 'number') {
          const numValue = Number(value)
          if (isNaN(numValue)) {
            errors.push(`${field.label} 必须是有效的数字`)
          } else {
            if (field.min !== undefined && numValue < field.min) {
              errors.push(`${field.label} 不能小于 ${field.min}`)
            }
            if (field.max !== undefined && numValue > field.max) {
              errors.push(`${field.label} 不能大于 ${field.max}`)
            }
          }
        }

        // URL validation for image fields
        if (field.type === 'image' && value && !isValidUrl(value)) {
          errors.push(`${field.label} 必须是有效的URL`)
        }
      }
    }
  }

  return errors
}

// Simple URL validation
const isValidUrl = (string) => {
  try {
    new URL(string)
    return true
  } catch (_) {
    return false
  }
}

// Handle reset
const handleReset = () => {
  ElMessageBox.confirm(
    '确定要重置所有未保存的修改吗？',
    '确认重置',
    {
      confirmButtonText: '重置',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    initConfig()
    ElMessage.success('已重置为原始配置')
  }).catch(() => {
    // User cancelled
  })
}

// Handle manual merge
const handleMerge = async () => {
  merging.value = true
  try {
    const res = await mergeConfig()
    if (res.code === 200) {
      ElMessage.success('配置合并成功')
    } else {
      ElMessage.error(res.message || '配置合并失败')
    }
  } catch (error) {
    ElMessage.error('配置合并失败：' + (error.message || '未知错误'))
  } finally {
    merging.value = false
  }
}

// Handle JSON preview
const handlePreviewJSON = () => {
  previewDialogVisible.value = true
}

// Copy JSON to clipboard
const copyJSON = () => {
  const json = JSON.stringify(currentConfig.value, null, 2)
  navigator.clipboard.writeText(json).then(() => {
    ElMessage.success('已复制到剪贴板')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

// Watch for prop config changes
watch(() => props.config, () => {
  initConfig()
}, { deep: true })

// Initialize on mount
onMounted(() => {
  initConfig()
})

// Expose methods for parent component
defineExpose({
  getConfig: () => currentConfig.value,
  resetConfig: initConfig
})
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables.scss' as *;
@use '@/assets/styles/form-system.scss' as *;

.theme-config-form {
  .form-loading {
    padding: $spacing-6;
  }

  .config-sections {
    border: none;

    :deep(.el-collapse-item) {
      margin-bottom: $spacing-4;
      border-radius: $form-section-radius;
      border: 1px solid $form-section-border;
      overflow: hidden;

      &:last-child {
        margin-bottom: 0;
      }
    }

    :deep(.el-collapse-item__header) {
      background: $form-section-bg;
      border-bottom: none;
      padding: $spacing-4 $spacing-5;
      height: auto;
      line-height: 1.5;
      font-weight: 500;
    }

    :deep(.el-collapse-item__wrap) {
      border-bottom: none;
      background: $form-section-bg;
    }

    :deep(.el-collapse-item__content) {
      padding: $spacing-5;
      border-top: 1px solid $border-light;
    }
  }

  .section-title-wrapper {
    display: flex;
    align-items: center;
    gap: $spacing-2;

    .section-icon {
      font-size: 18px;
      color: $primary;
    }

    .section-title {
      font-size: 15px;
      font-weight: 500;
      color: $text-primary;
    }

    .section-info-icon {
      font-size: 14px;
      color: $text-muted;
      cursor: help;

      &:hover {
        color: $primary;
      }
    }
  }

  .section-fields {
    display: flex;
    flex-direction: column;
    gap: $spacing-5;
  }

  .form-actions {
    display: flex;
    gap: $spacing-3;
    padding-top: $spacing-6;
    border-top: 1px solid $border-light;
    margin-top: $spacing-6;

    @media (max-width: $breakpoint-md) {
      flex-wrap: wrap;

      .el-button {
        flex: 1;
        min-width: 120px;
      }
    }
  }

  .json-preview {
    :deep(textarea) {
      font-family: 'Fira Code', monospace;
      font-size: 13px;
      line-height: 1.5;
    }
  }
}
</style>
