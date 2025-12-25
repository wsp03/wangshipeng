<template>
  <div class="post-edit" :class="{ 'mobile-mode': isMobile, 'fullscreen-mode': isFullscreen }">
    <!-- 移动端顶部操作栏 -->
    <div v-if="isMobile" class="mobile-header">
      <el-button text @click="goBack" class="mobile-btn">
        <el-icon><ArrowLeft /></el-icon>
      </el-button>
      <span class="mobile-title">{{ isCreate ? '新建文章' : '编辑文章' }}</span>
      <el-button
        type="primary"
        @click="savePost"
        :loading="saving"
        class="mobile-btn"
      >
        保存
      </el-button>
    </div>

    <el-card shadow="never" v-if="!isMobile || !isFullscreen">
      <template #header v-if="!isMobile">
        <div class="edit-header">
          <span>{{ isCreate ? '新建文章' : '编辑文章' }}</span>
          <div class="header-actions">
            <el-button @click="goBack">返回</el-button>
            <el-button type="primary" @click="savePost" :loading="saving">
              保存
            </el-button>
          </div>
        </div>
      </template>

      <el-form :model="form" :label-width="isMobile ? '80px' : '120px'" v-loading="loading">
        <!-- 移动端：可折叠的元数据区域 -->
        <el-collapse v-if="isMobile" v-model="activeCollapse" class="mobile-meta-collapse">
          <el-collapse-item title="文章信息" name="meta">
            <el-form-item label="文章标题" required>
              <el-input v-model="form.title" placeholder="请输入文章标题" />
            </el-form-item>

            <el-form-item label="保存位置">
              <DirectorySelector
                v-model="form.directoryPath"
                placeholder="选择保存目录"
                clearable
              />
            </el-form-item>

            <el-form-item label="文件名">
              <el-input
                v-model="form.filename"
                placeholder="留空自动生成，支持前缀如: 1.kubernetes.md"
              />
              <div class="field-hint">文件名需要包含.md扩展名</div>
            </el-form-item>

            <el-form-item label="排序权重">
              <WeightEditor
                v-model="form.weight"
                type="weight"
                mode="dialog"
                :min="0"
                :max="9999"
                button-type="default"
                size="small"
              />
            </el-form-item>

            <el-form-item label="分类">
              <el-select
                v-model="form.categories"
                multiple
                filterable
                allow-create
                placeholder="选择或输入分类"
                style="width: 100%"
              >
                <el-option
                  v-for="cat in categoryOptions"
                  :key="cat"
                  :label="cat"
                  :value="cat"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="标签">
              <el-select
                v-model="form.tags"
                multiple
                filterable
                allow-create
                placeholder="选择或输入标签"
                style="width: 100%"
              >
                <el-option
                  v-for="tag in tagOptions"
                  :key="tag"
                  :label="tag"
                  :value="tag"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="发布日期">
              <el-date-picker
                v-model="form.date"
                type="datetime"
                placeholder="选择日期时间"
                value-format="YYYY-MM-DDTHH:mm:ssZ"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="是否草稿">
              <el-switch v-model="form.draft" />
            </el-form-item>

            <el-form-item label="描述">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="3"
                placeholder="文章描述"
              />
            </el-form-item>

            <el-form-item label="封面图">
              <el-input v-model="form.coverImg" placeholder="封面图 URL" />
              <div v-if="form.coverImg" class="cover-preview">
                <img :src="form.coverImg" alt="封面图预览" @error="handleImageError" />
              </div>
            </el-form-item>
          </el-collapse-item>
        </el-collapse>

        <!-- 移动端：文章内容折叠面板 -->
        <el-collapse v-if="isMobile" v-model="activeCollapse" class="mobile-content-collapse">
          <el-collapse-item title="文章内容" name="content">
            <div class="editor-wrapper">
              <MarkdownEditor
                v-model="form.content"
                @fullscreen-change="handleFullscreenChange"
              />
            </div>
          </el-collapse-item>
        </el-collapse>

        <!-- 桌面端：可折叠的元数据区域 -->
        <el-collapse v-if="!isMobile" v-model="activeCollapse" class="desktop-meta-collapse">
          <el-collapse-item title="文章元数据" name="meta">
            <el-form-item label="文章标题" required>
              <el-input v-model="form.title" placeholder="请输入文章标题" />
            </el-form-item>

          <el-form-item label="保存位置">
            <DirectorySelector
              v-model="form.directoryPath"
              placeholder="选择文章保存目录"
              clearable
            />
            <div class="field-hint">选择文章保存的目录位置</div>
          </el-form-item>

          <el-form-item label="文件名">
            <el-input
              v-model="form.filename"
              placeholder="留空自动生成，支持前缀如: 1.kubernetes.md"
            />
            <div class="field-hint">文件名需要包含.md扩展名</div>
          </el-form-item>

          <el-form-item label="排序权重">
            <WeightEditor
              v-model="form.weight"
              type="weight"
              mode="dialog"
              :min="0"
              :max="9999"
              button-type="default"
              size="default"
            />
            <div class="field-hint">用于控制文章在列表中的显示顺序</div>
          </el-form-item>

          <el-form-item label="分类">
            <el-select
              v-model="form.categories"
              multiple
              filterable
              allow-create
              placeholder="选择或输入分类"
              style="width: 100%"
            >
              <el-option
                v-for="cat in categoryOptions"
                :key="cat"
                :label="cat"
                :value="cat"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="标签">
            <el-select
              v-model="form.tags"
              multiple
              filterable
              allow-create
              placeholder="选择或输入标签"
              style="width: 100%"
            >
              <el-option
                v-for="tag in tagOptions"
                :key="tag"
                :label="tag"
                :value="tag"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="发布日期">
            <el-date-picker
              v-model="form.date"
              type="datetime"
              placeholder="选择日期时间"
              value-format="YYYY-MM-DDTHH:mm:ssZ"
            />
          </el-form-item>

          <el-form-item label="是否草稿">
            <el-switch v-model="form.draft" />
          </el-form-item>

          <el-form-item label="描述">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="3"
              placeholder="文章描述"
            />
          </el-form-item>

          <el-form-item label="封面图">
            <el-input v-model="form.coverImg" placeholder="封面图 URL" />
            <div v-if="form.coverImg" class="cover-preview">
              <img :src="form.coverImg" alt="封面图预览" @error="handleImageError" />
            </div>
          </el-form-item>
          </el-collapse-item>
        </el-collapse>

        <!-- 文章内容折叠面板 -->
        <el-collapse v-model="activeCollapse" class="desktop-content-collapse">
          <el-collapse-item title="文章内容" name="content">
            <div class="editor-wrapper">
              <MarkdownEditor
                v-model="form.content"
                @fullscreen-change="handleFullscreenChange"
              />
            </div>
          </el-collapse-item>
        </el-collapse>
      </el-form>
    </el-card>

    <!-- 移动端全屏编辑模式 -->
    <div v-if="isMobile && isFullscreen" class="mobile-fullscreen-editor">
      <MarkdownEditor
        v-model="form.content"
        @fullscreen-change="handleFullscreenChange"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getPostDetail, createPost, updatePost } from '@/api/posts'
import { useTaxonomy } from '@/composables/useTaxonomy'
import MarkdownEditor from '@/components/Editor/MarkdownEditor.vue'
import DirectorySelector from '@/components/DirectorySelector.vue'
import WeightEditor from '@/components/WeightEditor.vue'

const router = useRouter()
const route = useRoute()

const loading = ref(false)
const saving = ref(false)
const isMobile = ref(false)
const isFullscreen = ref(false)
const activeCollapse = ref([]) // 默认折叠元数据区域

const form = reactive({
  title: '',
  directoryPath: '', // 新增：保存目录
  filename: '', // 新增：文件名
  weight: 0, // 新增：排序权重
  date: new Date().toISOString(),
  draft: false,
  categories: [],
  tags: [],
  description: '',
  coverImg: '',
  content: ''
})

// 使用全局分类标签管理
const { categories: categoryOptions, tags: tagOptions, addCategories, addTags } = useTaxonomy()

const isCreate = computed(() => route.name === 'PostCreate')
const postPath = ref('')
const originalHasWeight = ref(false) // 记录原文章是否有 weight 字段
const originalDirectoryPath = ref('') // 记录原始目录路径
const originalFilename = ref('') // 记录原始文件名

// 检测移动端
const checkMobile = () => {
  isMobile.value = window.innerWidth < 768
}

// 处理全屏变化
const handleFullscreenChange = (fullscreen) => {
  isFullscreen.value = fullscreen
}

const loadPost = async () => {
  if (isCreate.value) return

  const path = route.query.path
  if (!path) {
    ElMessage.error('缺少文章路径')
    goBack()
    return
  }

  loading.value = true
  try {
    const data = await getPostDetail(path)
    const post = data.data

    // 确保 frontMatter 存在
    if (!post || !post.frontMatter) {
      throw new Error('文章数据格式错误')
    }

    postPath.value = post.path
    form.title = post.frontMatter.title || ''
    form.date = post.frontMatter.date || new Date().toISOString()
    form.draft = post.frontMatter.draft || false

    // 记录原文章是否有 weight 字段
    originalHasWeight.value = post.frontMatter.hasOwnProperty('weight')
    form.weight = post.frontMatter.weight ?? 0 // 使用 ?? 而不是 ||,因为 0 是有效值

    form.categories = post.frontMatter.categories || []
    form.tags = post.frontMatter.tags || []
    form.description = post.frontMatter.description || ''
    form.coverImg = post.frontMatter.coverImg || ''
    form.content = post.content || ''

    // 从路径中提取目录和文件名
    // post.path 格式: "docs/40.专题/10.运维技术/test.md" 或 "hugo-teek-site/content/docs/40.专题/test.md"
    let pathStr = post.path

    // 去除可能的前缀
    pathStr = pathStr.replace(/^hugo-teek-site\/content\/docs\//, '')
    pathStr = pathStr.replace(/^content\/docs\//, '')
    pathStr = pathStr.replace(/^docs\//, '')

    const pathParts = pathStr.split('/')
    form.filename = pathParts.pop() || '' // 最后一部分是文件名
    form.directoryPath = pathParts.join('/') // 剩余部分是目录路径（相对于 content/docs/）

    // 保存原始值，用于判断是否修改
    originalDirectoryPath.value = form.directoryPath
    originalFilename.value = form.filename

    console.log('📄 加载文章:', {
      原始路径: post.path,
      处理后路径: pathStr,
      目录: form.directoryPath,
      文件名: form.filename
    })
  } catch (error) {
    ElMessage.error('加载文章失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

const savePost = async () => {
  if (!form.title) {
    ElMessage.warning('请输入文章标题')
    return
  }

  saving.value = true
  try {
    const data = {
      title: form.title,
      content: form.content,
      metadata: {
        date: form.date,
        draft: form.draft,
        categories: form.categories,
        tags: form.tags,
        description: form.description,
        coverImg: form.coverImg
      }
    }

    // 只在以下情况保存 weight:
    // 1. 新建文章且 weight 不为 0
    // 2. 编辑文章且原本就有 weight
    // 3. 编辑文章且用户修改了 weight(不为 0)
    if (isCreate.value) {
      // 新建文章:只在非 0 时保存 weight
      if (form.weight !== 0) {
        data.metadata.weight = form.weight
      }
    } else {
      // 编辑文章:原本有 weight 或者用户修改了(不为 0)
      if (originalHasWeight.value || form.weight !== 0) {
        data.metadata.weight = form.weight
      }
    }

    if (isCreate.value) {
      // 新建文章 - 包含新增字段
      data.directoryPath = form.directoryPath || '' // 新增
      data.filename = form.filename || '' // 新增
      data.category = form.categories[0] || '未分类' // 兼容旧版本
      await createPost(data)
      ElMessage.success('创建成功')
    } else {
      // 更新文章 - 只在用户修改了目录或文件名时才发送
      data.path = postPath.value

      // 检查目录是否修改
      if (form.directoryPath && form.directoryPath !== originalDirectoryPath.value) {
        data.directoryPath = form.directoryPath
        console.log('📂 目录已修改:', originalDirectoryPath.value, '->', form.directoryPath)
      }

      // 检查文件名是否修改
      if (form.filename && form.filename !== originalFilename.value) {
        data.filename = form.filename
        console.log('📄 文件名已修改:', originalFilename.value, '->', form.filename)
      }

      await updatePost(postPath.value, data)
      ElMessage.success('保存成功')
    }

    // 保存成功后，将新的分类和标签添加到缓存
    addCategories(form.categories)
    addTags(form.tags)

    goBack()
  } catch (error) {
    ElMessage.error(isCreate.value ? '创建失败' : '保存失败')
    console.error(error)
  } finally {
    saving.value = false
  }
}

const goBack = () => {
  router.push({ name: 'ContentPosts' })
}

const handleImageError = (e) => {
  // 图片加载失败时隐藏预览
  e.target.style.display = 'none'
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  loadPost()
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.post-edit {
  width: 100%;
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.field-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #8c8c8c;
  line-height: 1.5;
}

.cover-preview {
  margin-top: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  overflow: hidden;
  max-width: 400px;
}

.cover-preview img {
  width: 100%;
  height: auto;
  display: block;
  max-height: 300px;
  object-fit: cover;
}

/* 桌面端折叠样式 */
.desktop-meta-collapse {
  margin-bottom: 24px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #ffffff;
}

.desktop-meta-collapse :deep(.el-collapse-item__header) {
  padding: 0 20px;
  height: 48px;
  line-height: 48px;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  background: #fafafa;
  border-bottom: 1px solid #e4e7ed;
  transition: all 0.3s;
}

.desktop-meta-collapse :deep(.el-collapse-item__header:hover) {
  background: #f5f5f5;
}

.desktop-meta-collapse :deep(.el-collapse-item__content) {
  padding: 20px;
  background: white;
}

.desktop-meta-collapse :deep(.el-collapse-item__wrap) {
  border: none;
}

/* 文章内容折叠面板样式 */
.desktop-content-collapse {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #ffffff;
}

.desktop-content-collapse :deep(.el-collapse-item__header) {
  padding: 0 20px;
  height: 48px;
  line-height: 48px;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  background: #fafafa;
  border-bottom: 1px solid #e4e7ed;
  transition: all 0.3s;
}

.desktop-content-collapse :deep(.el-collapse-item__header:hover) {
  background: #f5f5f5;
}

.desktop-content-collapse :deep(.el-collapse-item__content) {
  padding: 20px;
  background: white;
}

.desktop-content-collapse :deep(.el-collapse-item__wrap) {
  border: none;
}

.editor-wrapper {
  width: 100%;
  min-width: 0;
}

/* 移动端顶部操作栏 */
.mobile-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 56px;
  background: white;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  z-index: 1000;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.mobile-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  flex: 1;
  text-align: center;
  margin: 0 8px;
}

.mobile-btn {
  padding: 8px 12px;
}

/* 移动端模式 */
.mobile-mode {
  padding-top: 56px;
}

.mobile-mode .el-card {
  margin: 0 !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
}

.mobile-mode .mobile-meta-collapse {
  margin-bottom: 16px;
  border: none;
  background: #f8f9fa;
}

.mobile-mode .mobile-meta-collapse :deep(.el-collapse-item__header) {
  background: white;
  padding: 0 16px;
  font-weight: 500;
  border-bottom: 1px solid #e4e7ed;
}

.mobile-mode .mobile-meta-collapse :deep(.el-collapse-item__content) {
  padding: 16px;
  background: white;
}

.mobile-mode .mobile-content-collapse {
  margin-top: 16px;
  border: none;
  background: #f8f9fa;
}

.mobile-mode .mobile-content-collapse :deep(.el-collapse-item__header) {
  background: white;
  padding: 0 16px;
  font-weight: 500;
  border-bottom: 1px solid #e4e7ed;
}

.mobile-mode .mobile-content-collapse :deep(.el-collapse-item__content) {
  padding: 16px;
  background: white;
}

/* 移动端全屏编辑模式 */
.fullscreen-mode {
  position: fixed;
  top: 56px;
  left: 0;
  right: 0;
  bottom: 0;
  background: white;
  z-index: 2000;
  overflow: hidden;
}

.mobile-fullscreen-editor {
  width: 100%;
  height: calc(100vh - 56px);
  padding: 0;
}

.mobile-fullscreen-editor :deep(.vditor) {
  height: 100% !important;
  border: none !important;
}

.mobile-fullscreen-editor :deep(.vditor-toolbar) {
  position: sticky;
  top: 0;
  z-index: 10;
  background: white;
}

/* 响应式优化 */
@media screen and (max-width: 768px) {
  .el-form-item {
    margin-bottom: 18px;
  }

  .el-form-item :deep(.el-form-item__label) {
    font-size: 14px;
  }

  .cover-preview {
    max-width: 100%;
  }
}

@media screen and (max-width: 480px) {
  .mobile-header {
    height: 50px;
  }

  .mobile-mode {
    padding-top: 50px;
  }

  .mobile-title {
    font-size: 15px;
  }

  .mobile-fullscreen-editor {
    height: calc(100vh - 50px);
  }
}
</style>
