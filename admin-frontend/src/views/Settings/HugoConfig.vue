<template>
  <div class="hugo-config-page">
    <el-form
      :model="form"
      label-width="140px"
      v-loading="loading"
      class="config-form"
    >
      <!-- Basic Information Section -->
      <FormSection
        title="基础信息"
        icon="Document"
        description="配置站点的基本信息和标识"
      >
        <div class="form-grid">
          <el-form-item label="站点标题" class="full-width">
            <el-input
              v-model="form.title"
              placeholder="请输入站点标题"
              maxlength="60"
              show-word-limit
            />
            <FormHint
              type="info"
              text="显示在浏览器标签页和搜索结果中"
              tooltip="建议使用简洁的站点名称，不超过60个字符，有助于SEO优化"
            />
          </el-form-item>

          <el-form-item label="站点副标题">
            <el-input
              v-model="form.subtitle"
              placeholder="请输入站点副标题"
            />
            <FormHint
              type="tip"
              text="显示在站点标题下方，可选"
            />
          </el-form-item>

          <el-form-item label="站点描述" class="full-width">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="4"
              placeholder="请输入站点描述"
              maxlength="160"
              show-word-limit
            />
            <FormHint
              type="info"
              text="SEO 描述，建议 120-160 字符"
              tooltip="搜索引擎会在搜索结果中显示此描述，清晰的描述能提高点击率"
            />
          </el-form-item>
        </div>
      </FormSection>

      <!-- Visual Identity Section -->
      <FormSection
        title="视觉标识"
        icon="Picture"
        description="上传和管理站点品牌资源"
      >
        <div class="form-grid">
          <el-form-item label="Logo">
            <div class="image-field-wrapper">
              <ImageSelector
                v-model="form.logo"
                placeholder="选择或上传 Logo 图片"
              />
              <img
                v-if="form.logo"
                :src="form.logo"
                class="image-preview-thumb"
                alt="Logo preview"
              />
            </div>
            <FormHint
              type="info"
              text="站点 Logo，建议宽度 200-400px"
              tooltip="支持 PNG、JPG、SVG 格式，透明背景 PNG 效果最佳"
            />
          </el-form-item>

          <el-form-item label="Favicon">
            <div class="image-field-wrapper">
              <ImageSelector
                v-model="form.favicon"
                placeholder="选择或上传 Favicon"
              />
              <img
                v-if="form.favicon"
                :src="form.favicon"
                class="image-preview-thumb"
                alt="Favicon preview"
              />
            </div>
            <FormHint
              type="info"
              text="浏览器标签页图标，建议 32x32 或 64x64"
              tooltip="Favicon 会显示在浏览器标签页、书签栏等位置"
            />
          </el-form-item>
        </div>
      </FormSection>

      <!-- URLs & SEO Section -->
      <FormSection
        title="URLs & SEO"
        icon="Link"
        description="配置站点 URL 和搜索引擎优化设置"
      >
        <el-form-item label="站点 URL">
          <el-input
            v-model="form.baseURL"
            placeholder="https://example.com"
          />
          <FormHint
            type="warning"
            text="必须是完整的 URL（包含 https://），不能以斜杠结尾"
            tooltip="此 URL 用于生成站点地图、RSS 和绝对链接"
          />
        </el-form-item>
      </FormSection>

      <!-- Action Buttons -->
      <el-form-item class="form-actions">
        <el-button
          type="primary"
          size="large"
          @click="saveSettings"
          :loading="saving"
        >
          <el-icon><Select /></el-icon>
          保存配置
        </el-button>
        <el-button size="large" @click="resetForm">
          <el-icon><RefreshLeft /></el-icon>
          重置
        </el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Document, Picture, Link, Select, RefreshLeft } from '@element-plus/icons-vue'
import { getHugoConfig, updateHugoConfig } from '@/api/config'
import ImageSelector from '@/components/ImageSelector.vue'
import FormSection from '@/components/FormSection.vue'
import FormHint from '@/components/FormHint.vue'

const loading = ref(false)
const saving = ref(false)

const form = reactive({
  title: '',
  subtitle: '',
  baseURL: '',
  logo: '',
  favicon: '',
  description: ''
})

const originalForm = ref({})

const loadSettings = async () => {
  loading.value = true
  try {
    const data = await getHugoConfig()
    const config = data.data || {}

    form.title = config.title || ''
    form.subtitle = config.subtitle || ''
    form.baseURL = config.baseURL || ''
    form.logo = config.logo || ''
    form.favicon = config.favicon || ''
    form.description = config.description || ''

    // Store original values for reset
    originalForm.value = { ...form }
  } catch (error) {
    ElMessage.error('加载设置失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

const saveSettings = async () => {
  // Basic validation
  if (!form.title.trim()) {
    ElMessage.warning('请输入站点标题')
    return
  }

  if (!form.baseURL.trim()) {
    ElMessage.warning('请输入站点 URL')
    return
  }

  // URL validation
  try {
    const url = new URL(form.baseURL)
    if (!['http:', 'https:'].includes(url.protocol)) {
      ElMessage.warning('站点 URL 必须以 http:// 或 https:// 开头')
      return
    }
    if (form.baseURL.endsWith('/')) {
      ElMessage.warning('站点 URL 不能以斜杠结尾')
      return
    }
  } catch (error) {
    ElMessage.warning('请输入有效的站点 URL')
    return
  }

  saving.value = true
  try {
    await updateHugoConfig(form)
    ElMessage.success('保存成功')
    originalForm.value = { ...form }
  } catch (error) {
    ElMessage.error('保存失败')
    console.error(error)
  } finally {
    saving.value = false
  }
}

const resetForm = () => {
  Object.assign(form, originalForm.value)
  ElMessage.info('已重置为上次保存的值')
}

onMounted(() => {
  loadSettings()
})
</script>

<style lang="scss" scoped>
@import '@/assets/styles/variables.scss';
@import '@/assets/styles/mixins.scss';
@import '@/assets/styles/form-system.scss';

.hugo-config-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1.5rem;

  @media (max-width: 768px) {
    padding: 1rem;
  }
}

.config-form {
  .form-grid {
    @include form-grid;

    .full-width {
      grid-column: 1 / -1;
    }
  }

  .form-actions {
    margin-top: 2rem;
    padding-top: 1.5rem;
    border-top: 1px solid $border-light;

    :deep(.el-form-item__content) {
      display: flex;
      gap: 1rem;
    }

    .el-button {
      min-height: $form-field-min-height;

      .el-icon {
        margin-right: 6px;
      }
    }
  }
}

// Image field with preview
.image-field-wrapper {
  display: flex;
  align-items: center;
  gap: 1rem;

  .image-preview-thumb {
    @include image-preview-thumb;
    flex-shrink: 0;
  }
}

// Mobile optimization
@media (max-width: 768px) {
  .config-form {
    :deep(.el-form-item__label) {
      min-width: 100px;
    }

    .form-actions {
      :deep(.el-form-item__content) {
        flex-direction: column;

        .el-button {
          width: 100%;
        }
      }
    }
  }

  .image-field-wrapper {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
