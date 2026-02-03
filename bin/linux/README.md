# Hugo Teek Linux 启动脚本

## 快速开始

### 1. 标准启动（完整功能）

```bash
bash bin/linux/start.sh
```

**特点**：
- **自动下载缺失工具**（首次运行会自动从服务器下载 hugo 和 hugo-teek-tools）
- 完整的数据生成流程
- 包含搜索索引（约 60-70 秒）
- 访问地址：http://localhost:8090

**首次运行**：
- 脚本会自动检测缺失的二进制文件
- 从 `https://download.xxdevops.cn/list` 获取最新版本
- 自动下载 `hugo` (~52MB) 和 `hugo-teek-tools` (~24MB)
- 无需手动下载或编译

### 2. 快速启动（跳过搜索）

```bash
bash bin/linux/start-quick.sh
```

**特点**：
- 跳过搜索索引生成
- 启动时间约 10-15 秒
- ⚠️ 网站搜索功能将不可用

### 3. 启动管理后台

```bash
bash bin/linux/start-admin.sh
```

**特点**：
- 后端 API：http://localhost:8888
- 前端 UI：http://localhost:5173

---

## 环境变量

### 主启动脚本 (start.sh)

```bash
# 自定义主题
THEME=hugo-simple bash bin/linux/start.sh

# 自定义端口
PORT=8080 bash bin/linux/start.sh

# 跳过版本检查
SKIP_VERSION_CHECK=true bash bin/linux/start.sh

# 快速启动（跳过搜索）
SKIP_SEARCH_INDEX=true bash bin/linux/start.sh

# 组合使用
THEME=hugo-simple PORT=8080 SKIP_SEARCH_INDEX=true bash bin/linux/start.sh
```

### 管理后台 (start-admin.sh)

```bash
# 自定义后端端口
BACKEND_PORT=9999 bash bin/linux/start-admin.sh

# 自定义前端端口
FRONTEND_PORT=3000 bash bin/linux/start-admin.sh
```

---

## 自动下载与版本管理

### 自动下载机制

启动脚本会自动检测并下载缺失的工具：

1. **检测阶段**：检查 `bin/linux/` 目录中是否存在 `hugo` 和 `hugo-teek-tools`
2. **获取信息**：从 API (`https://download.xxdevops.cn/list`) 获取最新版本和下载链接
3. **下载文件**：使用 `curl` 自动下载缺失的工具
4. **验证安装**：检查文件大小和可执行权限

### 手动检查更新

```bash
# 检查并更新到最新版本
bash bin/linux/check-and-install.sh

# 强制重新下载（即使已是最新）
bash bin/linux/check-and-install.sh --force
```

### 版本对比

脚本会自动对比本地和远程版本：
- 如果本地版本较旧，自动下载更新
- 如果已是最新版本，跳过下载
- 使用 `--force` 强制重新下载

### 依赖工具

- **必需**: `curl` (用于下载文件)
- **可选**: `jq` (用于 JSON 解析，提供更稳定的解析)

如果缺少 `jq`，脚本会使用 `grep/sed` 作为备选方案。

**安装 jq**：
```bash
# Ubuntu/Debian
sudo apt-get install jq

# CentOS/RHEL
sudo yum install jq

# macOS
brew install jq
```

---

## 故障排查

### 问题 1：提示"Permission denied"

**解决方法**：
```bash
chmod +x bin/linux/start.sh
chmod +x bin/linux/hugo-teek-tools
chmod +x bin/linux/hugo
```

### 问题 2：端口被占用

**解决方法**：
```bash
# 查看占用端口的进程
lsof -i:8090

# 杀死进程
kill -9 <PID>

# 或使用自定义端口
PORT=8091 bash bin/linux/start.sh
```

### 问题 3：自动下载失败

**可能原因**：
- 网络连接问题
- API 服务器不可用
- curl 未安装

**解决方法**：
```bash
# 1. 检查网络连接
curl -I https://download.xxdevops.cn/list

# 2. 检查 curl 是否安装
curl --version

# 3. 安装 curl (如果缺失)
# Ubuntu/Debian
sudo apt-get install curl

# CentOS/RHEL
sudo yum install curl

# 4. 手动下载（如果自动下载持续失败）
# 从项目发布页面下载以下文件：
# - bin/linux/hugo-teek-tools (24MB)
# - bin/linux/hugo (52MB)
# 然后设置可执行权限：
chmod +x bin/linux/hugo-teek-tools bin/linux/hugo
```

### 问题 4：未找到二进制文件

**解决方法**：
确保以下文件存在：
- `bin/linux/hugo-teek-tools`（24MB）
- `bin/linux/hugo`（52MB）

如果缺失，请从项目发布页面下载。

### 问题 5：Node.js 未安装（管理后台）

**解决方法**：
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# CentOS/RHEL
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# 或使用 nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
```

---

## 对比 Makefile

| 功能 | Makefile | start.sh |
|------|----------|----------|
| 需要 Make | ✓ | ✗ |
| 需要 Go 源码 | 可选 | ✗ |
| 使用预编译二进制 | ✓ | ✓ |
| 独立运行 | ✗ | ✓ |
| Windows 可用 | ✗ | ✗ (用 start.bat) |
| 启动时间 | ~60s | ~60s |
| 快速模式 | `make quick` | `start-quick.sh` |

---

## 技术细节

### 脚本流程

1. **初始化**（3 秒）
   - 切换到项目根目录
   - 检查二进制文件
   - 设置权限

2. **清理**（2 秒）
   - 清理端口占用
   - 删除旧的生成文件

3. **数据生成**（50-60 秒）
   - 合并配置
   - 修复前言
   - 生成永久链接
   - 生成侧边栏
   - VitePress 转换
   - 文档分析
   - **搜索索引**（约 40 秒，可跳过）

4. **启动服务**（持续运行）
   - Hugo 开发服务器
   - 端口：8090

### 二进制文件说明

| 文件 | 大小 | 来源 | 用途 |
|------|------|------|------|
| `hugo-teek-tools` | 24MB | 项目编译 | 统一构建工具 |
| `hugo` | 52MB | 官方下载 | Hugo 静态生成器 |

### 日志级别

```bash
# 调试模式（详细日志）
bin/linux/hugo server --logLevel=debug ...

# 信息模式（默认）
bin/linux/hugo server --logLevel=info ...

# 警告模式（仅警告和错误）
bin/linux/hugo server --logLevel=warn ...
```

---

## 使用场景

### 场景 1：开发者（有源码）

推荐使用 Makefile：
```bash
make dev          # 完整启动
make quick        # 快速启动
```

### 场景 2：部署者（仅二进制）

使用本脚本：
```bash
bash bin/linux/start.sh        # 完整启动
bash bin/linux/start-quick.sh  # 快速启动
```

### 场景 3：内容管理员

使用管理后台：
```bash
bash bin/linux/start-admin.sh
```

---

## 与 Windows 对比

| 功能 | Windows | Linux |
|------|---------|-------|
| 标准启动 | `bin\windows\start.bat` | `bash bin/linux/start.sh` |
| 快速启动 | `bin\windows\start-quick.bat` | `bash bin/linux/start-quick.sh` |
| 管理后台 | `bin\windows\start-admin.bat` | `bash bin/linux/start-admin.sh` |
| 环境变量 | `set THEME=xxx` | `THEME=xxx bash ...` |
| 端口清理 | 自动 | 自动 |
| 依赖检查 | ✓ | ✓ |

---

## 高级用法

### 离线使用

如果需要在无网络环境下使用：

1. **提前下载工具**：
```bash
# 在有网络的环境下运行
bash bin/linux/check-and-install.sh
```

2. **打包整个 bin/linux/ 目录**：
```bash
tar -czf hugo-teek-linux-tools.tar.gz bin/linux/
```

3. **在离线环境解压并使用**：
```bash
tar -xzf hugo-teek-linux-tools.tar.gz
bash bin/linux/start.sh
```

### 自定义启动流程

编辑 `start.sh`，注释不需要的步骤：

```bash
# 跳过文档分析
# echo ""
# echo "▶ [6/8] 生成文档分析数据..."
# bin/linux/hugo-teek-tools analysis
```

### 创建别名（可选）

在 `~/.bashrc` 或 `~/.zshrc` 添加：

```bash
alias hugo-start='bash /path/to/bin/linux/start.sh'
alias hugo-quick='bash /path/to/bin/linux/start-quick.sh'
alias hugo-admin='bash /path/to/bin/linux/start-admin.sh'
```

然后直接运行：
```bash
hugo-start
hugo-quick
hugo-admin
```

### 后台运行

```bash
# 使用 nohup 后台运行
nohup bash bin/linux/start.sh > hugo.log 2>&1 &

# 查看日志
tail -f hugo.log

# 停止服务
lsof -ti:8090 | xargs kill
```

---

## 常见问题

**Q: 启动脚本和 Makefile 有什么区别？**

A: 功能完全相同。启动脚本适合没有 Make 工具或 Go 源码的用户，只需预编译二进制即可运行。

**Q: 可以同时运行多个主题吗？**

A: 可以，使用不同端口：
```bash
THEME=hugo-teek PORT=8090 bash bin/linux/start.sh &
THEME=hugo-simple PORT=8091 bash bin/linux/start.sh &
```

**Q: 如何更新二进制文件？**

A: 从项目发布页面下载最新版本，覆盖 `bin/linux/` 目录中的文件。

**Q: 快速启动模式下搜索功能不可用怎么办？**

A: 运行一次标准启动 `bash bin/linux/start.sh` 生成搜索索引，后续可继续使用快速模式。

---

**最后更新**: 2026-02-03
**版本**: 1.0.0
**兼容**: Hugo v0.150.0+, Linux (Ubuntu/Debian/CentOS/RHEL)
