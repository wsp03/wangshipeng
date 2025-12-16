<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><Document /></el-icon>
              <span>文章总数</span>
            </div>
          </template>
          <div class="stat-value">{{ stats.totalPosts }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><FolderOpened /></el-icon>
              <span>分类数</span>
            </div>
          </template>
          <div class="stat-value">{{ stats.totalCategories }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><PriceTag /></el-icon>
              <span>标签数</span>
            </div>
          </template>
          <div class="stat-value">{{ stats.totalTags }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon><Reading /></el-icon>
              <span>总字数</span>
            </div>
          </template>
          <div class="stat-value">{{ formatNumber(stats.totalWords) }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="16">
        <el-card shadow="hover">
          <template #header>
            <span>分类统计</span>
          </template>
          <div ref="categoryChart" style="height: 300px"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <template #header>
            <span>最近文章</span>
          </template>
          <el-scrollbar height="300px">
            <div
              v-for="post in stats.recentPosts"
              :key="post.path"
              class="post-item"
              @click="editPost(post)"
            >
              <div class="post-title">{{ post.title }}</div>
              <div class="post-meta">
                <span>{{ post.date }}</span>
                <span v-if="post.categories">{{ post.categories[0] }}</span>
              </div>
            </div>
          </el-scrollbar>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { getDashboard } from '@/api/dashboard'

const router = useRouter()
const categoryChart = ref(null)

const stats = ref({
  totalPosts: 0,
  totalCategories: 0,
  totalTags: 0,
  totalWords: 0,
  recentPosts: [],
  categoryStats: []
})

const formatNumber = (num) => {
  return new Intl.NumberFormat('zh-CN').format(num)
}

const loadDashboard = async () => {
  try {
    const data = await getDashboard()
    stats.value = data.data

    // 渲染图表
    if (categoryChart.value) {
      const chart = echarts.init(categoryChart.value)
      chart.setOption({
        tooltip: {
          trigger: 'item'
        },
        series: [
          {
            type: 'pie',
            radius: '50%',
            data: stats.value.categoryStats.map(item => ({
              name: item.name,
              value: item.count
            })),
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)'
              }
            }
          }
        ]
      })
    }
  } catch (error) {
    console.error('加载仪表盘失败:', error)
  }
}

const editPost = (post) => {
  router.push({
    name: 'PostEdit',
    query: { path: post.path }
  })
}

onMounted(() => {
  loadDashboard()
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.stat-value {
  font-size: 32px;
  font-weight: 600;
  color: #1890ff;
  text-align: center;
  padding: 20px 0;
}

.post-item {
  padding: 12px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background 0.2s;
}

.post-item:hover {
  background: #f5f5f5;
}

.post-item:last-child {
  border-bottom: none;
}

.post-title {
  font-weight: 500;
  margin-bottom: 4px;
  color: #333;
}

.post-meta {
  font-size: 12px;
  color: #999;
  display: flex;
  gap: 12px;
}
</style>
