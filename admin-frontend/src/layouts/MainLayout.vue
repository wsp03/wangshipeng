<template>
  <el-container class="main-layout">
    <!-- 移动端遮罩 -->
    <div
      v-if="isMobile && !isCollapse"
      class="sidebar-mask"
      @click="toggleSidebar"
    ></div>

    <el-aside
      :width="isCollapse ? '64px' : '200px'"
      :class="['sidebar', { 'sidebar-mobile': isMobile, 'sidebar-hidden': isMobile && isCollapse }]"
    >
      <div class="logo">
        <h2 v-show="!isCollapse">Hugo Teek</h2>
        <span v-show="!isCollapse">Admin</span>
        <el-icon v-show="isCollapse" :size="24"><Reading /></el-icon>
      </div>
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        router
        class="el-menu-vertical"
      >
        <!-- 概览 -->
        <el-menu-item index="/dashboard">
          <el-icon><Odometer /></el-icon>
          <template #title>概览</template>
        </el-menu-item>

        <!-- 内容管理 -->
        <el-sub-menu index="content">
          <template #title>
            <el-icon><Document /></el-icon>
            <span>内容管理</span>
          </template>
          <el-menu-item index="/content/posts">文章</el-menu-item>
          <el-menu-item index="/content/comments">评论</el-menu-item>
          <el-menu-item index="/content/gallery">图库</el-menu-item>
          <el-menu-item index="/content/friendlinks">友链</el-menu-item>
          <el-menu-item index="/content/sponsors">赞助者</el-menu-item>
        </el-sub-menu>

        <!-- 外观管理 -->
        <el-sub-menu index="appearance">
          <template #title>
            <el-icon><Brush /></el-icon>
            <span>外观管理</span>
          </template>
          <el-menu-item index="/appearance/themes">主题</el-menu-item>
          <el-menu-item index="/appearance/menus">菜单</el-menu-item>
          <el-menu-item index="/appearance/sections">菜单映射</el-menu-item>
        </el-sub-menu>

        <!-- 系统 -->
        <el-sub-menu index="system">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统</span>
          </template>
          <el-menu-item index="/system/settings">站点配置</el-menu-item>
          <el-menu-item index="/system/plugins">插件</el-menu-item>
          <el-menu-item index="/system/backup">备份</el-menu-item>
          <el-menu-item index="/system/tools">工具</el-menu-item>
          <el-menu-item index="/system/marketplace">应用市场</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-button
            text
            @click="toggleSidebar"
            class="collapse-btn"
          >
            <el-icon :size="20">
              <Fold v-if="!isCollapse" />
              <Expand v-else />
            </el-icon>
          </el-button>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">
              {{ item.meta?.title || item.name }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-button text @click="openSite">
            <el-icon><View /></el-icon>
            <span class="btn-text">访问站点</span>
          </el-button>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const isCollapse = ref(false)
const isMobile = ref(false)

const activeMenu = computed(() => route.path)

const breadcrumbs = computed(() => {
  return route.matched.filter(r => r.meta?.title)
})

// 检测屏幕尺寸
const checkMobile = () => {
  isMobile.value = window.innerWidth < 768
  // 移动端默认收起侧边栏
  if (isMobile.value) {
    isCollapse.value = true
  }
}

// 切换侧边栏
const toggleSidebar = () => {
  isCollapse.value = !isCollapse.value
}

const openSite = () => {
  window.open('/', '_blank')
}

// 监听窗口大小变化
onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.main-layout {
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  background-color: #001529;
  color: white;
  overflow-y: auto;
  transition: width 0.3s;
  position: relative;
  z-index: 1001;
}

/* 移动端侧边栏 */
.sidebar-mobile {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  z-index: 1002;
}

.sidebar-hidden {
  transform: translateX(-100%);
}

/* 移动端遮罩 */
.sidebar-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  animation: fadeIn 0.3s;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.logo {
  height: 64px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s;
}

.logo h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}

.logo span {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
}

.el-menu-vertical {
  border: none;
  background-color: #001529;
}

.el-menu-vertical:not(.el-menu--collapse) {
  width: 200px;
}

:deep(.el-menu-item),
:deep(.el-sub-menu__title) {
  color: rgba(255, 255, 255, 0.65);
}

:deep(.el-menu-item:hover),
:deep(.el-sub-menu__title:hover) {
  background-color: rgba(255, 255, 255, 0.08) !important;
  color: white !important;
}

:deep(.el-menu-item.is-active) {
  background-color: #1890ff !important;
  color: white !important;
}

/* 子菜单样式 */
:deep(.el-sub-menu .el-menu) {
  background-color: #000c17 !important;
}

:deep(.el-sub-menu .el-menu-item) {
  background-color: #000c17 !important;
  color: rgba(255, 255, 255, 0.65) !important;
}

:deep(.el-sub-menu .el-menu-item:hover) {
  background-color: rgba(255, 255, 255, 0.08) !important;
  color: white !important;
}

:deep(.el-sub-menu .el-menu-item.is-active) {
  background-color: #1890ff !important;
  color: white !important;
}

.header {
  background: white;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}

.header-left {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 16px;
}

.collapse-btn {
  padding: 8px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.main-content {
  background: #f0f2f5;
  padding: 24px;
  overflow-y: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 响应式设计 */
@media screen and (max-width: 768px) {
  .header {
    padding: 0 16px;
  }

  .header-left {
    gap: 8px;
  }

  .btn-text {
    display: none;
  }

  .main-content {
    padding: 16px;
  }

  :deep(.el-breadcrumb) {
    font-size: 12px;
  }
}

@media screen and (max-width: 480px) {
  .main-content {
    padding: 12px;
  }
}
</style>
