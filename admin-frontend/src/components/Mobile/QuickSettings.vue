<template>
  <el-drawer
    v-model="visible"
    direction="btt"
    size="auto"
    :show-close="false"
    class="quick-settings-drawer"
  >
    <template #header>
      <div class="drawer-header">
        <span>文章设置</span>
        <el-button text @click="$emit('close')">
          <el-icon><Close /></el-icon>
        </el-button>
      </div>
    </template>

    <div class="settings-content">
      <!-- 发布状态 -->
      <div class="setting-item">
        <div class="setting-label">发布状态</div>
        <el-switch
          v-model="localDraft"
          active-text="草稿"
          inactive-text="发布"
          inline-prompt
          @change="handleDraftChange"
        />
      </div>

      <!-- 分类选择 -->
      <div class="setting-item">
        <div class="setting-label">分类</div>
        <el-select
          v-model="localCategories"
          multiple
          filterable
          allow-create
          placeholder="选择或输入分类"
          style="width: 100%"
          @change="handleCategoriesChange"
        >
          <el-option
            v-for="cat in categoryOptions"
            :key="cat"
            :label="cat"
            :value="cat"
          />
        </el-select>
      </div>

      <!-- 标签输入 -->
      <div class="setting-item">
        <div class="setting-label">标签</div>
        <el-select
          v-model="localTags"
          multiple
          filterable
          allow-create
          placeholder="选择或输入标签"
          style="width: 100%"
          @change="handleTagsChange"
        >
          <el-option
            v-for="tag in tagOptions"
            :key="tag"
            :label="tag"
            :value="tag"
          />
        </el-select>
      </div>

      <!-- 摘要 -->
      <div class="setting-item">
        <div class="setting-label">摘要</div>
        <el-input
          v-model="localDescription"
          type="textarea"
          :rows="2"
          placeholder="文章摘要（可选）"
          @change="handleDescriptionChange"
        />
      </div>
    </div>

    <div class="drawer-footer">
      <el-button @click="$emit('close')">关闭</el-button>
    </div>
  </el-drawer>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  draft: {
    type: Boolean,
    default: false
  },
  categories: {
    type: Array,
    default: () => []
  },
  tags: {
    type: Array,
    default: () => []
  },
  description: {
    type: String,
    default: ''
  },
  categoryOptions: {
    type: Array,
    default: () => []
  },
  tagOptions: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:draft',
  'update:categories',
  'update:tags',
  'update:description',
  'close'
])

const visible = ref(props.modelValue)
const localDraft = ref(props.draft)
const localCategories = ref([...props.categories])
const localTags = ref([...props.tags])
const localDescription = ref(props.description)

// 同步外部值
watch(() => props.modelValue, (val) => {
  visible.value = val
})

watch(visible, (val) => {
  emit('update:modelValue', val)
})

watch(() => props.draft, (val) => {
  localDraft.value = val
})

watch(() => props.categories, (val) => {
  localCategories.value = [...val]
})

watch(() => props.tags, (val) => {
  localTags.value = [...val]
})

watch(() => props.description, (val) => {
  localDescription.value = val
})

// 事件处理
function handleDraftChange(val) {
  emit('update:draft', val)
}

function handleCategoriesChange(val) {
  emit('update:categories', val)
}

function handleTagsChange(val) {
  emit('update:tags', val)
}

function handleDescriptionChange(val) {
  emit('update:description', val)
}
</script>

<style scoped lang="scss">
@use '@/assets/styles/variables.scss' as *;

.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: $text-lg;
  font-weight: $font-semibold;
}

.settings-content {
  padding: $spacing-4;
}

.setting-item {
  margin-bottom: $spacing-5;

  &:last-child {
    margin-bottom: 0;
  }
}

.setting-label {
  font-size: $text-sm;
  font-weight: $font-medium;
  color: $text-secondary;
  margin-bottom: $spacing-2;
}

.drawer-footer {
  padding: $spacing-4;
  border-top: 1px solid $border-light;
  display: flex;
  justify-content: center;
}

:deep(.quick-settings-drawer) {
  .el-drawer__header {
    padding: $spacing-4;
    margin-bottom: 0;
    border-bottom: 1px solid $border-light;
  }

  .el-drawer__body {
    padding: 0;
  }
}
</style>
