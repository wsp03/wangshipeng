<template>
  <div class="posts-list">
    <!-- 移动端目录抽屉 -->
    <el-drawer
      v-model="showDirectoryDrawer"
      :size="'80%'"
      :direction="'ltr'"
      title="目录结构"
      class="mobile-directory-drawer"
    >
      <DirectoryTree
        :data="directoryTree"
        :current-path="currentDirectory"
        :draggable="true"
        @select="selectDirectory"
        @refresh="loadDirectories"
      />
    </el-drawer>

    <div class="posts-layout">
      <!-- 左侧目录树（桌面端） -->
      <div class="directory-sidebar desktop-only">
        <div class="sidebar-header">
          <h3>目录结构</h3>
        </div>
        <DirectoryTree
          :data="directoryTree"
          :current-path="currentDirectory"
          :draggable="true"
          @select="selectDirectory"
          @refresh="loadDirectories"
        />
      </div>

      <!-- 右侧内容区域 -->
      <div class="content-area">
        <el-card shadow="never">
          <template #header>
            <div class="list-header">
              <div class="header-left">
                <el-button
                  class="mobile-only mobile-directory-btn"
                  @click="showDirectoryDrawer = true"
                >
                  <el-icon><FolderOpened /></el-icon>
                </el-button>
                <span>文章列表</span>
              </div>
              <el-button type="primary" @click="createPost">
                <el-icon><Plus /></el-icon>
                <span class="btn-text">新建文章</span>
              </el-button>
            </div>
          </template>

          <!-- 面包屑导航 -->
          <div v-if="currentDirectory" class="breadcrumb-bar">
            <DirectoryBreadcrumb
              :path="currentDirectory"
              @navigate="navigateToDirectory"
            />
            <el-button
              text
              type="primary"
              size="small"
              @click="clearDirectoryFilter"
              class="clear-filter-btn"
            >
              <el-icon><Close /></el-icon>
              清除过滤
            </el-button>
          </div>

          <div class="filter-bar">
            <el-input
              v-model="searchQuery"
              placeholder="搜索文章标题"
              clearable
              style="width: 300px"
              @change="loadPosts"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>

            <el-select
              v-model="selectedCategory"
              placeholder="筛选分类"
              clearable
              style="width: 200px"
              @change="loadPosts"
            >
              <el-option
                v-for="cat in categories"
                :key="cat"
                :label="cat"
                :value="cat"
              />
            </el-select>

            <el-select
              v-model="selectedTag"
              placeholder="筛选标签"
              clearable
              style="width: 200px"
              @change="loadPosts"
            >
              <el-option
                v-for="tag in tags"
                :key="tag"
                :label="tag"
                :value="tag"
              />
            </el-select>
          </div>

          <!-- 批量操作工具栏 -->
          <div class="batch-toolbar" v-if="batchMode || selectedPosts.length > 0">
            <el-button
              v-if="!batchMode"
              type="primary"
              plain
              @click="toggleBatchMode"
            >
              <el-icon><Operation /></el-icon>
              批量操作
            </el-button>
            <template v-if="batchMode">
              <el-button plain @click="toggleBatchMode">
                <el-icon><Close /></el-icon>
                取消批量
              </el-button>
              <span class="batch-count" v-if="selectedPosts.length > 0">
                已选择 {{ selectedPosts.length }} 篇
              </span>
              <el-button
                v-if="selectedPosts.length > 0"
                type="primary"
                @click="showBatchMoveDialog"
              >
                <el-icon><FolderOpened /></el-icon>
                移动 ({{ selectedPosts.length }})
              </el-button>
              <el-button
                v-if="selectedPosts.length > 0"
                type="warning"
                @click="showBatchUpdateDialog"
              >
                <el-icon><Edit /></el-icon>
                批量编辑
              </el-button>
              <el-button
                v-if="selectedPosts.length > 0"
                type="danger"
                @click="confirmBatchDelete"
              >
                <el-icon><Delete /></el-icon>
                删除 ({{ selectedPosts.length }})
              </el-button>
            </template>
          </div>

      <!-- 桌面端：表格视图 -->
      <el-table
        ref="tableRef"
        :data="posts"
        style="width: 100%"
        v-loading="loading"
        class="desktop-table"
        @selection-change="handleSelectionChange"
      >
        <el-table-column
          v-if="batchMode"
          type="selection"
          width="55"
        />
        <el-table-column prop="title" label="标题" min-width="250">
          <template #default="{ row }">
            <a class="post-title-link" @click="editPost(row)">
              {{ row.title }}
            </a>
          </template>
        </el-table-column>
        <el-table-column prop="directory" label="所属目录" width="300">
          <template #default="{ row }">
            <el-tag v-if="row.directory" type="info" size="small">
              {{ row.directory }}
            </el-tag>
            <span v-else class="no-directory">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="categories" label="分类" width="150">
          <template #default="{ row }">
            <el-tag v-if="row.params?.categories && row.params.categories[0]" size="small">
              {{ row.params.categories[0] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="weight" label="权重" width="120" align="center">
          <template #default="{ row }">
            <WeightEditor
              v-model="row.params.weight"
              type="weight"
              mode="inline"
              @save="(value) => updateWeight(row, value)"
              v-if="typeof row.params?.weight === 'number'"
            />
            <span v-else class="no-weight" @click="row.params = row.params || {}; row.params.weight = 0">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="tags" label="标签" width="200">
          <template #default="{ row }">
            <el-tag
              v-for="tag in (row.params?.tags || []).slice(0, 3)"
              :key="tag"
              size="small"
              type="info"
              style="margin-right: 4px"
            >
              {{ tag }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="date" label="日期" width="180" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" @click="editPost(row)">
              编辑
            </el-button>
            <el-button text type="danger" @click="deletePost(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 移动端：卡片视图 -->
      <div class="mobile-card-list" v-loading="loading">
        <div
          v-for="post in posts"
          :key="post.path"
          class="post-card"
          @click="editPost(post)"
        >
          <div class="post-card-header">
            <h3 class="post-card-title">{{ post.title }}</h3>
            <el-icon class="post-card-arrow"><ArrowRight /></el-icon>
          </div>
          <div class="post-card-meta">
            <el-tag
              v-if="post.params?.categories && post.params.categories[0]"
              size="small"
              class="meta-tag"
            >
              {{ post.params.categories[0] }}
            </el-tag>
            <span class="post-card-date">{{ formatDate(post.date) }}</span>
          </div>
          <div v-if="post.params?.tags && post.params.tags.length" class="post-card-tags">
            <el-tag
              v-for="tag in post.params.tags.slice(0, 3)"
              :key="tag"
              size="small"
              type="info"
              class="tag-item"
            >
              {{ tag }}
            </el-tag>
          </div>
          <div class="post-card-actions" @click.stop>
            <el-button text type="danger" size="small" @click="deletePost(post)">
              删除
            </el-button>
          </div>
        </div>
      </div>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.size"
        :total="pagination.total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="loadPosts"
        @size-change="loadPosts"
        style="margin-top: 16px; justify-content: flex-end"
      />
        </el-card>
      </div>
    </div>

    <!-- 批量移动对话框 -->
    <el-dialog
      v-model="batchMoveDialogVisible"
      title="批量移动文章"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form label-width="100px">
        <el-form-item label="目标目录">
          <DirectorySelector v-model="targetDirectory" placeholder="选择目标目录" />
        </el-form-item>
        <el-form-item>
          <el-alert type="info" :closable="false">
            已选择 {{ selectedPosts.length }} 篇文章
          </el-alert>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="batchMoveDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmBatchMove" :loading="batchMoving">
          确定移动
        </el-button>
      </template>
    </el-dialog>

    <!-- 批量编辑对话框 -->
    <el-dialog
      v-model="batchUpdateDialogVisible"
      title="批量编辑元数据"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form :model="batchUpdateForm" label-width="120px">
        <el-form-item>
          <el-alert type="info" :closable="false">
            已选择 {{ selectedPosts.length }} 篇文章
          </el-alert>
        </el-form-item>

        <el-form-item label="更新模式">
          <el-radio-group v-model="batchUpdateForm.mode">
            <el-radio value="replace">替换</el-radio>
            <el-radio value="append">追加（仅分类/标签）</el-radio>
          </el-radio-group>
          <div class="form-hint">
            替换：覆盖原有值 | 追加：保留原有值并添加新值
          </div>
        </el-form-item>

        <el-form-item label="分类">
          <el-select
            v-model="batchUpdateForm.categories"
            multiple
            allow-create
            filterable
            placeholder="选择或输入分类"
            style="width: 100%"
          >
            <el-option
              v-for="cat in allCategories"
              :key="cat.name"
              :label="cat.name"
              :value="cat.name"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="标签">
          <el-select
            v-model="batchUpdateForm.tags"
            multiple
            allow-create
            filterable
            placeholder="选择或输入标签"
            style="width: 100%"
          >
            <el-option
              v-for="tag in allTags"
              :key="tag.name"
              :label="tag.name"
              :value="tag.name"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="权重">
          <el-input-number
            v-model="batchUpdateForm.weight"
            :min="0"
            :max="999"
            placeholder="不填则不修改"
            style="width: 100%"
          />
          <div class="form-hint">
            留空表示不修改权重
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="batchUpdateDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmBatchUpdate" :loading="batchUpdating">
          确定更新
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { FolderOpened, Close, Operation, Edit, Delete } from '@element-plus/icons-vue'
import { getPostsList, deletePostApi, updatePostWeight, getAllTags, getAllCategories, batchMovePosts, batchDeletePosts, batchUpdatePosts } from '@/api/posts'
import { getDirectories } from '@/api/directory'
import DirectoryTree from '@/components/DirectoryTree.vue'
import DirectoryBreadcrumb from '@/components/DirectoryBreadcrumb.vue'
import DirectorySelector from '@/components/DirectorySelector.vue'
import WeightEditor from '@/components/WeightEditor.vue'

const router = useRouter()
const loading = ref(false)
const searchQuery = ref('')
const selectedCategory = ref('')
const selectedTag = ref('')
const categories = ref([])
const tags = ref([])

// 目录相关状态
const showDirectoryDrawer = ref(false)
const directoryTree = ref([])
const currentDirectory = ref('')

const posts = ref([])
const pagination = ref({
  page: 1,
  size: 20,
  total: 0
})

// 批量操作状态
const batchMode = ref(false)
const selectedPosts = ref([])
const tableRef = ref()

// 批量移动
const batchMoveDialogVisible = ref(false)
const targetDirectory = ref('')
const batchMoving = ref(false)

// 批量编辑
const batchUpdateDialogVisible = ref(false)
const batchUpdating = ref(false)
const batchUpdateForm = ref({
  mode: 'replace',
  categories: [],
  tags: [],
  weight: null
})

// 所有分类和标签（用于批量编辑）
const allCategories = ref([])
const allTags = ref([])

const loadPosts = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      size: pagination.value.size,
      search: searchQuery.value,
      category: selectedCategory.value,
      tag: selectedTag.value,
      directory: currentDirectory.value // 新增：传递当前目录
    }
    console.log('📄 加载文章列表，参数:', params)

    const data = await getPostsList(params)

    posts.value = data.data.items || []
    pagination.value.total = data.data.total || 0

    console.log(`✅ 已加载 ${posts.value.length} 篇文章（共 ${pagination.value.total} 篇）`)

    // 提取分类
    const cats = new Set()
    posts.value.forEach(post => {
      if (post.params?.categories && post.params.categories.length > 0) {
        post.params.categories.forEach(cat => cats.add(cat))
      }
    })
    categories.value = Array.from(cats)

    // 提取标签
    const tagSet = new Set()
    posts.value.forEach(post => {
      if (post.params?.tags && post.params.tags.length > 0) {
        post.params.tags.forEach(tag => tagSet.add(tag))
      }
    })
    tags.value = Array.from(tagSet)
  } catch (error) {
    ElMessage.error('加载文章列表失败')
    console.error(error)
  } finally {
    loading.value = false
  }
}

const createPost = () => {
  router.push({ name: 'PostCreate' })
}

const editPost = (post) => {
  router.push({
    name: 'PostEdit',
    query: { path: post.path }
  })
}

const deletePost = async (post) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除文章"${post.title}"吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await deletePostApi(post.path)
    ElMessage.success('删除成功')
    loadPosts()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
      console.error(error)
    }
  }
}

// 格式化日期（移动端）
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')
  return `${month}-${day}`
}

// 格式化目录路径（去除数字前缀，如 "11.运维" -> "运维"）
const formatDirectory = (directory) => {
  if (!directory) return ''
  return directory
    .split('/')
    .map(part => part.replace(/^\d+\./, '').trim())
    .join(' / ')
}

// 加载目录树
const loadDirectories = async () => {
  try {
    const response = await getDirectories()
    console.log('📁 目录树 API 响应:', response)
    if (response.success && response.data?.tree) {
      directoryTree.value = response.data.tree
      console.log('✅ 目录树数据已加载，节点数:', response.data.tree.length)
    } else {
      console.warn('⚠️ 目录树数据格式错误或为空')
    }
  } catch (error) {
    console.error('❌ 加载目录树失败:', error)
  }
}

// 选择目录
const selectDirectory = (node) => {
  console.log('🎯 点击目录节点:', node)
  console.log('   - 目录路径:', node.path)
  console.log('   - 目录标题:', node.title)
  currentDirectory.value = node.path
  showDirectoryDrawer.value = false // 关闭移动端抽屉
  loadPosts() // 重新加载文章列表
}

// 面包屑导航
const navigateToDirectory = (path) => {
  currentDirectory.value = path
  loadPosts()
}

// 清除目录过滤
const clearDirectoryFilter = () => {
  currentDirectory.value = ''
  loadPosts()
}

// 更新文章权重
const updateWeight = async (post, weight) => {
  try {
    await updatePostWeight(post.path, weight)
    ElMessage.success('权重更新成功')
    post.weight = weight // 更新本地数据
  } catch (error) {
    ElMessage.error('权重更新失败')
    console.error(error)
  }
}

// 批量操作方法
const toggleBatchMode = () => {
  batchMode.value = !batchMode.value
  if (!batchMode.value) {
    // 退出批量模式时清空选择
    selectedPosts.value = []
    tableRef.value?.clearSelection()
  }
}

const handleSelectionChange = (selection) => {
  selectedPosts.value = selection
}

const showBatchMoveDialog = () => {
  if (selectedPosts.value.length === 0) {
    ElMessage.warning('请先选择要移动的文章')
    return
  }
  targetDirectory.value = ''
  batchMoveDialogVisible.value = true
}

const confirmBatchMove = async () => {
  if (!targetDirectory.value) {
    ElMessage.warning('请选择目标目录')
    return
  }

  batchMoving.value = true
  try {
    const paths = selectedPosts.value.map(p => p.path)
    const res = await batchMovePosts(paths, targetDirectory.value)

    if (res.data && res.data.successCount > 0) {
      ElMessage.success(`成功移动 ${res.data.successCount} 篇文章`)
    }
    if (res.data && res.data.failedCount > 0) {
      ElMessage.warning(`${res.data.failedCount} 篇文章移动失败`)
      console.error('失败的文章:', res.data.failedItems, res.data.messages)
    }

    batchMoveDialogVisible.value = false
    selectedPosts.value = []
    batchMode.value = false
    await loadPosts()
  } catch (error) {
    ElMessage.error('批量移动失败：' + (error.message || '未知错误'))
    console.error(error)
  } finally {
    batchMoving.value = false
  }
}

const confirmBatchDelete = async () => {
  if (selectedPosts.value.length === 0) {
    ElMessage.warning('请先选择要删除的文章')
    return
  }

  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedPosts.value.length} 篇文章吗？此操作不可恢复！`,
      '批量删除确认',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    const paths = selectedPosts.value.map(p => p.path)
    const res = await batchDeletePosts(paths)

    if (res.data && res.data.successCount > 0) {
      ElMessage.success(`成功删除 ${res.data.successCount} 篇文章`)
    }
    if (res.data && res.data.failedCount > 0) {
      ElMessage.warning(`${res.data.failedCount} 篇文章删除失败`)
      console.error('失败的文章:', res.data.failedItems, res.data.messages)
    }

    selectedPosts.value = []
    batchMode.value = false
    await loadPosts()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('批量删除失败：' + (error.message || '未知错误'))
      console.error(error)
    }
  }
}

const showBatchUpdateDialog = async () => {
  if (selectedPosts.value.length === 0) {
    ElMessage.warning('请先选择要编辑的文章')
    return
  }

  // 加载所有分类和标签
  try {
    const [categoriesRes, tagsRes] = await Promise.all([
      getAllCategories(),
      getAllTags()
    ])

    if (categoriesRes.data) {
      allCategories.value = categoriesRes.data
    }
    if (tagsRes.data) {
      allTags.value = tagsRes.data
    }
  } catch (error) {
    console.error('加载分类标签失败:', error)
  }

  // 重置表单
  batchUpdateForm.value = {
    mode: 'replace',
    categories: [],
    tags: [],
    weight: null
  }

  batchUpdateDialogVisible.value = true
}

const confirmBatchUpdate = async () => {
  const metadata = {}
  let hasChanges = false

  // 构建要更新的元数据
  if (batchUpdateForm.value.categories && batchUpdateForm.value.categories.length > 0) {
    metadata.categories = batchUpdateForm.value.categories
    hasChanges = true
  }
  if (batchUpdateForm.value.tags && batchUpdateForm.value.tags.length > 0) {
    metadata.tags = batchUpdateForm.value.tags
    hasChanges = true
  }
  if (batchUpdateForm.value.weight !== null && batchUpdateForm.value.weight !== undefined) {
    metadata.weight = batchUpdateForm.value.weight
    hasChanges = true
  }

  if (!hasChanges) {
    ElMessage.warning('请至少选择一项要更新的内容')
    return
  }

  batchUpdating.value = true
  try {
    const paths = selectedPosts.value.map(p => p.path)
    const res = await batchUpdatePosts(paths, metadata, batchUpdateForm.value.mode)

    if (res.data && res.data.successCount > 0) {
      ElMessage.success(`成功更新 ${res.data.successCount} 篇文章`)
    }
    if (res.data && res.data.failedCount > 0) {
      ElMessage.warning(`${res.data.failedCount} 篇文章更新失败`)
      console.error('失败的文章:', res.data.failedItems, res.data.messages)
    }

    batchUpdateDialogVisible.value = false
    selectedPosts.value = []
    batchMode.value = false
    await loadPosts()
  } catch (error) {
    ElMessage.error('批量更新失败：' + (error.message || '未知错误'))
    console.error(error)
  } finally {
    batchUpdating.value = false
  }
}

onMounted(() => {
  loadDirectories()
  loadPosts()
})
</script>

<style scoped>
.posts-list {
  height: 100%;
  overflow: hidden;
}

.posts-layout {
  display: flex;
  height: 100%;
  gap: 16px;
}

/* 左侧目录树 */
.directory-sidebar {
  width: 250px;
  flex-shrink: 0;
  background: white;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 16px;
  border-bottom: 1px solid #e4e7ed;
  background: #fafafa;
}

.sidebar-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.directory-sidebar :deep(.directory-tree) {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

/* 右侧内容区域 */
.content-area {
  flex: 1;
  min-width: 0;
  overflow: auto;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.mobile-directory-btn {
  display: none;
}

.breadcrumb-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e4e7ed;
}

.clear-filter-btn {
  flex-shrink: 0;
  margin-left: 12px;
}

.filter-bar {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.no-weight {
  color: #8c8c8c;
  cursor: pointer;
  font-size: 14px;
}

.no-weight:hover {
  color: #1890ff;
}

.no-directory {
  color: #c0c4cc;
  font-size: 12px;
}

.post-title-link {
  color: #1890ff;
  cursor: pointer;
}

.post-title-link:hover {
  text-decoration: underline;
}

/* 默认隐藏移动端视图 */
.mobile-card-list {
  display: none;
}

/* 移动端卡片列表 */
.post-card {
  background: white;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.post-card:active {
  background: #f5f7fa;
  transform: scale(0.98);
}

.post-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 12px;
}

.post-card-title {
  flex: 1;
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  line-height: 1.5;
  word-break: break-word;
}

.post-card-arrow {
  flex-shrink: 0;
  margin-left: 8px;
  color: #909399;
  font-size: 16px;
}

.post-card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.meta-tag {
  flex-shrink: 0;
}

.post-card-date {
  font-size: 13px;
  color: #909399;
}

.post-card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}

.tag-item {
  font-size: 12px;
}

.post-card-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
}

/* 响应式设计 */
.desktop-only {
  display: block;
}

.mobile-only {
  display: none;
}

@media screen and (max-width: 768px) {
  .posts-layout {
    flex-direction: column;
  }

  /* 隐藏桌面目录树 */
  .desktop-only {
    display: none;
  }

  /* 显示移动端元素 */
  .mobile-only {
    display: block;
  }

  .mobile-directory-btn {
    display: inline-flex;
  }

  /* 隐藏桌面表格 */
  .desktop-table {
    display: none;
  }

  /* 显示移动端卡片 */
  .mobile-card-list {
    display: block;
  }

  .filter-bar {
    flex-direction: column;
  }

  .filter-bar .el-input,
  .filter-bar .el-select {
    width: 100% !important;
  }

  .btn-text {
    display: none;
  }

  .list-header span {
    font-size: 16px;
  }
}

@media screen and (max-width: 480px) {
  .post-card {
    padding: 14px;
    border-radius: 6px;
  }

  .post-card-title {
    font-size: 15px;
  }

  .post-card-date {
    font-size: 12px;
  }
}

/* 批量操作工具栏 */
.batch-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
}

.batch-count {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.form-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
</style>
