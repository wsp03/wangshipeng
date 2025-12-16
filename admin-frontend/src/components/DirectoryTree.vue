<template>
  <div class="directory-tree">
    <el-tree
      ref="treeRef"
      :data="treeData"
      :props="treeProps"
      :current-node-key="currentPath"
      :highlight-current="true"
      :expand-on-click-node="false"
      :default-expand-all="false"
      node-key="path"
      @node-click="handleNodeClick"
    >
      <template #default="{ node, data }">
        <div class="tree-node">
          <span class="node-icon">
            <el-icon v-if="data.isFolder">
              <Folder />
            </el-icon>
            <el-icon v-else>
              <Document />
            </el-icon>
          </span>
          <span class="node-label">
            <span v-if="data.weight !== undefined && data.weight !== null" class="node-weight">
              {{ data.weight }}.
            </span>
            {{ data.title }}
          </span>
          <span v-if="data.fileCount !== undefined" class="node-count">
            ({{ data.fileCount }})
          </span>
        </div>
      </template>
    </el-tree>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Folder, Document } from '@element-plus/icons-vue'

interface TreeNode {
  title: string
  path: string
  fullPath: string
  isFolder: boolean
  level: number
  weight?: number
  fileCount?: number
  children?: TreeNode[]
}

interface Props {
  data: TreeNode[]
  currentPath?: string
  showFiles?: boolean
  selectable?: boolean
  draggable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  currentPath: '',
  showFiles: false,
  selectable: false,
  draggable: false
})

const emit = defineEmits<{
  select: [node: TreeNode]
  dragEnd: [dragNode: TreeNode, dropNode: TreeNode, position: string]
}>()

const treeRef = ref()

const treeProps = {
  children: 'children',
  label: 'title',
  isLeaf: (data: TreeNode) => {
    if (props.showFiles) {
      return !data.isFolder && (!data.children || data.children.length === 0)
    }
    return !data.isFolder
  }
}

// 过滤树数据（如果不显示文件，则只保留目录）
const treeData = computed(() => {
  if (props.showFiles) {
    return props.data
  }
  return filterFoldersOnly(props.data)
})

// 递归过滤，只保留目录节点
function filterFoldersOnly(nodes: TreeNode[]): TreeNode[] {
  return nodes
    .filter(node => node.isFolder)
    .map(node => ({
      ...node,
      children: node.children ? filterFoldersOnly(node.children) : undefined
    }))
}

// 节点点击事件
function handleNodeClick(data: TreeNode) {
  // 始终触发 select 事件，让父组件决定如何处理
  emit('select', data)
}

// 监听 currentPath 变化，更新选中状态
watch(() => props.currentPath, (newPath) => {
  if (newPath && treeRef.value) {
    treeRef.value.setCurrentKey(newPath)
  }
}, { immediate: true })

// 暴露方法给父组件
defineExpose({
  setCurrentKey: (key: string) => {
    treeRef.value?.setCurrentKey(key)
  },
  getCurrentKey: () => {
    return treeRef.value?.getCurrentKey()
  },
  getCurrentNode: () => {
    return treeRef.value?.getCurrentNode()
  }
})
</script>

<style scoped lang="scss">
.directory-tree {
  width: 100%;
  height: 100%;
  overflow-y: auto;

  :deep(.el-tree) {
    background-color: transparent;
    color: inherit;
  }

  :deep(.el-tree-node__content) {
    height: 36px;
    line-height: 36px;
    padding-right: 8px;

    &:hover {
      background-color: rgba(0, 0, 0, 0.04);
    }
  }

  :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background-color: #e6f7ff;
    color: #1890ff;
    font-weight: 500;
  }

  .tree-node {
    display: flex;
    align-items: center;
    width: 100%;
    font-size: 14px;

    .node-icon {
      display: flex;
      align-items: center;
      margin-right: 6px;
      font-size: 16px;
      color: #8c8c8c;
    }

    .node-label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;

      .node-weight {
        color: #1890ff;
        font-weight: 500;
        margin-right: 4px;
      }
    }

    .node-count {
      margin-left: 8px;
      font-size: 12px;
      color: #8c8c8c;
    }
  }

  // 暗色主题支持
  &.dark {
    :deep(.el-tree-node__content:hover) {
      background-color: rgba(255, 255, 255, 0.08);
    }

    :deep(.el-tree-node.is-current > .el-tree-node__content) {
      background-color: #111b26;
      color: #1890ff;
    }

    .tree-node {
      .node-icon {
        color: rgba(255, 255, 255, 0.45);
      }

      .node-count {
        color: rgba(255, 255, 255, 0.45);
      }
    }
  }
}
</style>
