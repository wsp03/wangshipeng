# Hugo Teek Tools - Windows 批处理脚本

本目录包含 Windows 环境下使用的批处理脚本。

## 主要脚本

### 1. start.bat
启动 Hugo 开发服务器（完整流程）

**功能**：
- 自动检查并下载工具（hugo.exe, pagefind.exe, hugo-teek-tools.exe）
- 清理旧文件
- 合并配置
- 修复 Front Matter
- 生成 Permalink
- 生成侧边栏数据
- 生成索引页
- 转换 VitePress 语法
- 生成文档分析
- 构建站点
- 生成搜索索引
- 启动 Hugo 开发服务器

**使用方法**：
```batch
# 正常启动
bin\windows\start.bat

# 强制重新下载工具
bin\windows\start.bat --force
```

### 2. check-update.bat ⭐ 新增
仅检查是否有新版本可用（不自动下载）

**功能**：
- 检查本地工具版本
- 从服务器获取最新版本信息
- 对比并提示是否有更新

**使用方法**：
```batch
# 检查更新
bin\windows\check-update.bat
```

**输出示例**：
```
====================================================
🎉 NEW VERSION AVAILABLE!
====================================================

A new version of hugo-teek-tools is available.

Current version: 2.0
Latest version:  3.0

To update, run:
  bin\windows\start.bat --force
====================================================
```

### 3. check-and-install.bat
自动检查版本并下载/更新工具（由 start.bat 自动调用）

**功能**：
- 检测版本变化
- 自动下载缺失的工具
- 自动更新过期的工具

**版本检查机制**：
- 从远程服务器获取版本信息：`https://download.xxdevops.cn/dist/blog-map.json`
- 对比本地版本和远程版本
- 如果版本不匹配，自动下载更新

**使用方法**：
```batch
# 通常由 start.bat 自动调用，也可以手动运行：
bin\windows\check-and-install.bat

# 强制重新下载所有工具
bin\windows\check-and-install.bat --force
```

### 4. start-admin.bat
启动管理后台（前端 + 后端）

**功能**：
- 自动加载环境变量
- 启动后端服务器（Go）
- 启动前端开发服务器（Node.js）

**使用方法**：
```batch
bin\windows\start-admin.bat
```

**访问地址**：
- 后端: http://localhost:8888
- 前端: http://localhost:5173/admin

### 5. init-env.bat
初始化环境变量（自动配置数据保存路径）

**功能**：
- 首次运行：从 `.env.example` 创建 `.env` 文件
- 后续运行：合并 `.env.example` 中的新变量到 `.env`
- 保留现有 `.env` 中的用户自定义值
- 自动检测项目根目录并替换 `__PROJECT_ROOT__` 占位符

**环境变量**：
- `HUGO_TEEK_BASE_DIR` - 项目根目录
- `HUGO_TEEK_DATA_DIR` - 数据文件目录
- `HUGO_TEEK_STATIC_DIR` - 静态文件目录
- `GALLERY_UPLOAD_DIR` - 图片上传目录
- `GALLERY_DATA_FILE` - 图库数据文件路径
- `ALBUMS_DATA_FILE` - 相册数据文件路径

**使用方法**：
```batch
# 通常由其他脚本自动调用，也可以手动运行：
bin\windows\init-env.bat
```

**重要说明**：
- `.env` 中的现有变量值**不会被覆盖**
- `.env.example` 更新后，新变量会自动追加到 `.env` 末尾
- 每次运行前会自动备份 `.env` 为 `.env.backup`
- 如需修改已有变量，直接编辑 `.env` 文件
- 如需恢复默认值，删除 `.env` 并重新运行脚本

## 版本更新流程

### 自动更新（推荐）
```batch
# 启动开发服务器时会自动检查并更新
bin\windows\start.bat
```

如果检测到新版本，会显示：
```
====================================================
🎉 NEW VERSION AVAILABLE!
====================================================
Current version: 2.0
Latest version:  3.0

Auto-updating hugo-teek-tools.exe...
====================================================

[*] Downloading hugo-teek-tools.exe...

====================================================
✅ UPDATE SUCCESSFUL!
====================================================
hugo-teek-tools.exe updated to version 3.0
====================================================
```

### 手动检查更新
```batch
# 仅检查是否有更新（不自动下载）
bin\windows\check-update.bat
```

### 强制更新
```batch
# 强制重新下载最新版本
bin\windows\start.bat --force
```

## 常见问题

### 1. 如何知道当前版本？
```batch
bin\windows\hugo-teek-tools.exe --version
```

### 2. 工具下载失败怎么办？
- 检查网络连接
- 确认防火墙/杀毒软件没有拦截
- 尝试使用 `--force` 参数重新下载

### 3. 更新后出现问题怎么办？
可以手动删除工具并重新下载：
```batch
del bin\windows\hugo-teek-tools.exe
bin\windows\check-and-install.bat
```

### 4. 如何完全重置环境？
```batch
# 删除所有生成的文件
bin\windows\hugo-teek-tools.exe clean

# 删除环境配置
del .env

# 删除工具
del bin\windows\hugo-teek-tools.exe
del bin\windows\hugo.exe
del bin\windows\pagefind.exe

# 重新启动
bin\windows\start.bat
```

## 下载源

所有工具从以下地址下载：
- 基础 URL: `https://download.xxdevops.cn/dist/hugo-teek-tools/win`
- 版本信息: `https://download.xxdevops.cn/dist/blog-map.json`

## 技术说明

### 版本检查原理
1. 从服务器下载 `blog-map.json`
2. 解析 JSON 获取最新版本号
3. 执行本地工具 `--version` 获取当前版本
4. 字符串比较两个版本号
5. 如果不同则触发更新

### 文件完整性校验
- hugo-teek-tools.exe: 大小必须 > 10KB
- hugo.exe: 大小必须 > 1MB
- pagefind.exe: 大小必须 > 100KB

如果下载的文件小于这些阈值，会被视为下载失败并删除。

## 更多信息

- 项目文档: [CLAUDE.md](../../CLAUDE.md)
- Windows 使用指南: [WINDOWS_GUIDE.md](../../WINDOWS_GUIDE.md)
