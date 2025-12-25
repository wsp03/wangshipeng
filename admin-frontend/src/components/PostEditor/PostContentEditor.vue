<template>
  <el-collapse v-model="activeNames" :class="collapseClass">
    <el-collapse-item title="文章内容" name="content">
      <div class="editor-wrapper">
        <MarkdownEditor
          :model-value="modelValue"
          @update:model-value="$emit('update:modelValue', $event)"
          @fullscreen-change="handleFullscreenChange"
        />
      </div>
    </el-collapse-item>
  </el-collapse>
</template>

<script setup>
import { ref } from 'vue'
import MarkdownEditor from '@/components/Editor/MarkdownEditor.vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  isMobile: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'fullscreen-change'])

// 折叠面板控制
const activeNames = ref(['content']) // 默认展开内容编辑器

// 动态 class
const collapseClass = props.isMobile ? 'mobile-content-collapse' : 'desktop-content-collapse'

// 处理全屏变化
const handleFullscreenChange = (fullscreen) => {
  emit('fullscreen-change', fullscreen)
}
</script>

<style lang="scss" scoped>
@import './styles/PostContentEditor.scss';
</style>
