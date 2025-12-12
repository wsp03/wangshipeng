# Windows Scripts - Hugo Teek Theme

本目录包含用于 Windows 环境的批处理脚本。所有脚本都支持从 `bin/windows` 目录直接运行。

## 环境配置系统

### 自动路径检测

所有脚本现在支持自动路径检测和环境变量配置：

- **首次运行**：自动从 `.env.example` 创建 `.env` 文件
- **自动检测**：自动检测项目根目录并设置绝对路径
- **环境变量**：所有工具通过环境变量获取正确的路径
- **无需手动配置**：即使从子目录运行也能正常工作

### 配置文件

- **`.env.example`**: 环境变量模板（位于项目根目录）
- **`.env`**: 实际使用的环境变量配置（自动生成，不提交到 Git）

## 可用脚本

### 1. start.bat - 启动开发服务器

启动 Hugo 开发服务器（内容站点）。

```batch
bin\windows\start.bat
```

**功能**：
- 自动检查和下载工具（Hugo, Pagefind, hugo-teek-tools）
- 初始化环境变量
- 清理旧文件
- 生成必要的数据文件
- 构建站点并生成搜索索引
- 启动 Hugo 开发服务器（http://localhost:8080）

**首次使用**：
```batch
# 强制重新下载所有工具
bin\windows\start.bat --force
```

### 2. start-admin.bat - 启动管理后台（新增）

启动管理后台开发环境（前端 + 后端）。

```batch
bin\windows\start-admin.bat
```

**功能**：
- 初始化环境变量（确保数据保存到正确位置）
- 检查 Go 和 Node.js 依赖
- 安装前端依赖（如果需要）
- 启动后端服务器（http://localhost:8888）
- 启动前端开发服务器（http://localhost:5173/admin）

**访问**：
- 管理后台前端：http://localhost:5173/admin
- 后端 API：http://localhost:8888

**停止服务**：
- 按 `Ctrl+C` 停止前端服务器
- 脚本会自动清理后端进程

### 3. build.bat - 生产构建

构建生产版本的站点。

```batch
bin\windows\build.bat
```

**功能**：
- 初始化环境变量
- 执行完整的构建流程
- 生成搜索索引
- 输出到 `hugo-teek-site\public`

### 4. init-env.bat - 环境初始化（内部使用）

初始化环境变量的工具脚本，通常由其他脚本自动调用。

```batch
bin\windows\init-env.bat
```

**功能**：
- 从 `.env.example` 创建 `.env`（如果不存在）
- 自动替换 `__PROJECT_ROOT__` 为实际路径
- 加载所有环境变量
- 验证和创建必要的目录

### 5. force-clean.bat - 强制清理缓存 🆕

强制清理所有缓存和构建文件（深度清理）。

```batch
bin\windows\force-clean.bat
```

**功能**：
- 删除 `public/` 目录（构建输出）
- 删除 `resources/` 目录（Hugo SCSS 缓存）⭐
- 删除 `.content-vp-converted/` 目录
- 删除 Hugo 构建锁文件
- 删除动态生成的配置文件

**使用场景**：
- CSS 样式更新后不生效
- TOC（目录）不显示
- 主题更新后样式未更新
- 出现奇怪的缓存问题

**操作步骤**：
```batch
# 1. 强制清理
bin\windows\force-clean.bat

# 2. 重新启动开发服务器
bin\windows\start.bat
```

### 6. check-and-install.bat - 工具检查和安装

检查并下载必要的工具（内部使用）。

**功能**：
- 自动版本检查
- 下载 Hugo, Pagefind, hugo-teek-tools
- 验证文件完整性

## 环境变量说明

环境变量配置在 `.env` 文件中（自动生成），包括：

### 项目路径
- `HUGO_TEEK_BASE_DIR` - 项目根目录
- `HUGO_TEEK_DATA_DIR` - 数据文件目录
- `HUGO_TEEK_STATIC_DIR` - 静态资源目录
- `HUGO_TEEK_CONTENT_DIR` - 内容目录

### 服务器配置
- `HUGO_TEEK_PORT` - 管理后台端口（默认: 8888）
- `HUGO_TEEK_HOST` - 服务监听地址
- `HUGO_TEEK_MODE` - 运行模式（debug/release）

### 图库配置
- `GALLERY_DATA_FILE` - 图库数据文件路径
- `ALBUMS_DATA_FILE` - 相册数据文件路径
- `GALLERY_UPLOAD_DIR` - 图片上传目录
- `IMAGE_CONVERT_ENABLED` - 是否启用图片转换
- `IMAGE_CONVERT_QUALITY` - WebP 质量（0-100）

## 故障排除

### 问题：TOC（目录）不显示 🔥

**症状**：
- Linux 环境下可以看到右侧 TOC
- Windows 环境下 TOC 不显示

**原因**：
- Hugo 的 `resources/` 目录缓存了旧版本的 CSS
- 主题 CSS 文件已更新，但 Hugo 没有重新编译 SCSS

**解决方案**：
```batch
# 方法 1：使用强制清理脚本（推荐）
bin\windows\force-clean.bat
bin\windows\start.bat

# 方法 2：手动删除缓存
rd /s /q hugo-teek-site\resources
rd /s /q hugo-teek-site\public
bin\windows\start.bat
```

### 问题：CSS 样式更新不生效

**症状**：
- 修改了主题 CSS 文件
- 重新启动开发服务器后样式没有变化

**原因**：
- Hugo 缓存了编译后的 CSS
- `resources/` 目录中保存了旧的编译结果

**解决方案**：
```batch
# 使用强制清理
bin\windows\force-clean.bat
bin\windows\start.bat
```

### 问题：工具无法下载

**解决方案**：
```batch
# 强制重新下载工具
bin\windows\start.bat --force
```

### 问题：端口被占用

**解决方案**：
1. 修改 `.env` 文件中的端口号
2. 或者手动结束占用端口的进程

### 问题：数据保存位置错误

**解决方案**：
- 现在所有脚本都使用环境变量
- 数据会自动保存到正确位置（`hugo-teek-site/data/`）
- 如果仍有问题，删除 `.env` 文件后重新运行脚本

### 问题：环境变量未生效

**解决方案**：
```batch
# 手动运行环境初始化
bin\windows\init-env.bat

# 删除 .env 重新生成
del .env
bin\windows\init-env.bat
```

## 开发工作流

### 内容开发
```batch
# 1. 启动开发服务器
bin\windows\start.bat

# 2. 编辑内容（markdown 文件）

# 3. 浏览器访问 http://localhost:8080
```

### 管理后台开发
```batch
# 1. 启动管理后台
bin\windows\start-admin.bat

# 2. 浏览器访问 http://localhost:5173/admin

# 3. 修改前端代码（自动热重载）
# 4. 修改后端代码（需要重启）
```

### 生产构建
```batch
# 构建生产版本
bin\windows\build.bat

# 输出在 hugo-teek-site\public
```

## 系统要求

- **Windows 10** 或更高版本
- **PowerShell** 5.0+ 或 **Command Prompt**
- **Git** (可选，用于版本控制)
- **Go 1.21+** (仅管理后台需要)
- **Node.js 18+** (仅管理后台需要)

## 注意事项

1. **首次运行较慢**：需要下载工具和依赖，请耐心等待
2. **网络连接**：工具下载需要网络连接
3. **权限要求**：某些操作可能需要管理员权限
4. **路径空格**：支持包含空格的路径
5. **自动清理**：`start-admin.bat` 会在退出时自动停止后端服务

## 更新日志

### 2025-12-12
- ✨ 新增 `force-clean.bat` - 强制清理缓存脚本
- 🐛 修复 TOC（目录）不显示问题
- 📝 更新故障排除文档

### 2025-12-11
- ✨ 新增 `init-env.bat` - 环境变量自动配置
- ✨ 新增 `start-admin.bat` - 管理后台启动脚本
- 🔧 更新 `start.bat` - 集成环境变量支持
- 🔧 更新 `build.bat` - 集成环境变量支持
- 🐛 修复数据保存位置错误问题

## 技术支持

如有问题，请查看：
- 项目文档：`CLAUDE.md`
- 环境配置：`.env.example`
- GitHub Issues
