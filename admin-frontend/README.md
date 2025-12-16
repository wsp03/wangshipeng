# Hugo Teek Admin 前端

基于 Vue 3 + Element Plus 的 Hugo Teek 主题管理后台。

## 技术栈

- Vue 3 - 渐进式 JavaScript 框架
- Vite - 下一代前端构建工具
- Element Plus - Vue 3 UI 组件库
- Vditor - Markdown 编辑器
- Pinia - Vue 状态管理
- Vue Router - 路由管理
- Axios - HTTP 请求库
- ECharts - 数据可视化图表

## 功能特性

### 核心功能

- ✅ **仪表盘** - 站点统计、分类图表、最近文章
- ✅ **文章管理** - 列表、新建、编辑、删除
- ✅ **Markdown 编辑器** - Vditor + 自定义 VitePress 工具栏
- ✅ **媒体库** - 图片上传、浏览、删除
- ✅ **主题切换** - hugo-teek ↔ hugo-simple
- ✅ **基础设置** - 站点信息配置

### VitePress 语法支持

编辑器内置 VitePress 容器语法快捷按钮：

- `::: info` - 信息容器
- `::: tip` - 提示容器
- `::: warning` - 警告容器
- `::: danger` - 危险容器
- `::: details` - 折叠容器

## 快速开始

### 安装依赖

```bash
cd admin-frontend
npm install
```

### 开发模式

```bash
# 启动开发服务器（端口 5173）
npm run dev

# 后端 API 代理到 http://localhost:8888
# 确保后端服务已启动
```

### 构建生产版本

```bash
# 构建到 dist/ 目录
npm run build

# 预览构建结果
npm run preview
```

## 项目结构

```
admin-frontend/
├── src/
│   ├── api/                    # API 请求封装
│   │   ├── axios.js            # Axios 实例配置
│   │   ├── dashboard.js        # 仪表盘 API
│   │   ├── posts.js            # 文章 API
│   │   ├── media.js            # 媒体 API
│   │   ├── theme.js            # 主题 API
│   │   └── config.js           # 配置 API
│   ├── components/             # 公共组件
│   │   └── Editor/
│   │       └── MarkdownEditor.vue  # Markdown 编辑器
│   ├── layouts/                # 布局组件
│   │   └── MainLayout.vue      # 主布局
│   ├── views/                  # 页面组件
│   │   ├── Dashboard/          # 仪表盘
│   │   ├── Posts/              # 文章管理
│   │   ├── Media/              # 媒体库
│   │   ├── Appearance/         # 外观设置
│   │   └── Settings/           # 系统设置
│   ├── router/                 # 路由配置
│   │   └── index.js
│   ├── utils/                  # 工具函数
│   │   └── vitepress-syntax.js # VitePress 语法工具
│   ├── App.vue                 # 根组件
│   └── main.js                 # 应用入口
├── index.html                  # HTML 入口
├── vite.config.js              # Vite 配置
├── package.json                # 项目配置
└── README.md                   # 本文件
```

## 开发指南

### API 代理配置

开发模式下，所有 `/api` 请求会代理到后端服务：

```javascript
// vite.config.js
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:8888',
      changeOrigin: true
    }
  }
}
```

### 添加新页面

1. 在 `src/views/` 下创建页面组件
2. 在 `src/router/index.js` 注册路由
3. 在 `src/layouts/MainLayout.vue` 添加菜单项
4. 创建对应的 API 封装（`src/api/`）

### 自定义编辑器工具栏

修改 `src/utils/vitepress-syntax.js` 添加自定义按钮：

```javascript
export const vitePressToolbar = [
  {
    name: 'custom-button',
    tip: '按钮提示',
    icon: '<svg>...</svg>',
    click: (vditor) => {
      vditor.insertValue('\\n插入的内容\\n', true)
    }
  }
]
```

## 构建优化

### 代码分割

自动将大型依赖分离为独立 chunk：

- `element-plus.js` - Element Plus UI 库
- `vditor.js` - Markdown 编辑器
- `echarts.js` - 图表库

### 浏览器兼容性

支持现代浏览器：

- Chrome >= 87
- Firefox >= 78
- Safari >= 14
- Edge >= 88

## 注意事项

- 开发前确保后端服务（admin-server）已启动
- 图片上传大小限制为 5MB
- 编辑器不支持 IE 浏览器
- 生产构建不包含 sourcemap

## License

与 Hugo Teek Theme 保持一致
