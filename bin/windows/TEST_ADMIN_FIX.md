# Windows Admin 启动修复 - 测试说明

## 修复内容

已修复 Windows Admin 启动脚本的两个关键问题：

### 1. 环境变量加载问题
**修改文件**：`bin/windows/init-env.bat` (第56-85行, 114行)

**问题**：`.env` 文件中的 shell 风格变量引用 `${VAR}` 无法正确展开，导致所有环境变量为空。

**解决**：
- 采用两次遍历法：先读取原始值，再展开变量引用
- 移除嵌套 `endlocal/setlocal`，避免变量丢失
- 自动转换路径分隔符（`/` → `\`）
- 补充 `HUGO_TEEK_SITE_DIR` 变量导出

### 2. Go 依赖问题（无需安装 Go）
**修改文件**：`bin/windows/start-admin.bat` (第41-59行, 110行)

**问题**：原脚本使用 `go run` 启动后端，要求用户安装 Go 开发环境。

**解决**：
- 移除 Go 安装检查
- 使用预编译的 `hugo-teek-tools.exe` 启动后端
- 自动检测工具是否存在
- 工具缺失时自动调用 `check-and-install.bat` 下载

## 修改的文件清单

1. **`bin/windows/init-env.bat`**
   - 第 56-85 行：重写变量加载逻辑
   - 第 114 行：添加 `HUGO_TEEK_SITE_DIR` 导出

2. **`bin/windows/start-admin.bat`**
   - 第 41-59 行：移除 Go 检查，添加工具自动下载
   - 第 110 行：使用 `hugo-teek-tools.exe` 而非 `go run`

## 测试步骤

### 前置条件

**必需**：
- ✅ Windows 10/11
- ✅ Node.js 16+ (从 https://nodejs.org/ 下载)
- ✅ 网络连接（首次运行需要下载工具和依赖）

**无需安装**：
- ❌ Go 开发环境（已移除此依赖）
- ❌ Git Bash / WSL（已移除此依赖）

### 完整测试流程

**步骤 1：清理环境**
```batch
cd D:\workspace\cnb\hugo-teeker-theme

REM 删除旧的 .env 文件
del .env

REM 可选：删除已下载的工具（测试自动下载功能）
del bin\windows\hugo-teek-tools.exe
```

**步骤 2：运行启动脚本**
```batch
bin\windows\start-admin.bat
```

**步骤 3：观察输出**

正确的输出应该类似：
```
====================================================
Hugo Teek - Admin Server
====================================================
Project directory: D:\workspace\cnb\hugo-teeker-theme

Initializing environment...
Project Root: D:\workspace\cnb\hugo-teeker-theme

Creating .env file...
[OK] .env file created and configured

Loading environment variables...

Key Configuration:
  BASE_DIR: D:\workspace\cnb\hugo-teeker-theme
  DATA_DIR: D:\workspace\cnb\hugo-teeker-theme\hugo-teek-site\data
  STATIC_DIR: D:\workspace\cnb\hugo-teeker-theme\hugo-teek-site\static
  GALLERY_DATA: D:\workspace\cnb\hugo-teeker-theme\hugo-teek-site\data\gallery.json
  ALBUMS_DATA: D:\workspace\cnb\hugo-teeker-theme\hugo-teek-site\data\albums.json
  PORT: 8888

Verifying directories...
[OK] Environment initialization complete

====================================================
Check Dependencies
====================================================

[WARNING] hugo-teek-tools.exe not found
[INFO] Auto-downloading required tools...

====================================================
Hugo Teek Tools - Checking for Updates
====================================================

[*] Fetching version info from server...
[OK] Remote version: 3.0
[*] hugo-teek-tools.exe not found
[*] Downloading hugo-teek-tools.exe...
[OK] hugo-teek-tools.exe downloaded successfully
[OK] hugo.exe exists
[OK] pagefind.exe exists

====================================================
[OK] All tools ready
====================================================

[OK] hugo-teek-tools.exe found

[OK] Node.js found:
v18.x.x

[OK] npm found:
9.x.x

====================================================
Install Frontend Dependencies
====================================================

[OK] Frontend dependencies already installed
(或) Installing frontend dependencies...
     [显示 npm install 输出]

====================================================
Starting Backend Server
====================================================

Starting backend on port 8888...
Waiting for backend to start...
[OK] Backend started: http://localhost:8888

====================================================
Starting Frontend Development Server
====================================================

Frontend URL: http://localhost:5173/admin
Backend API: http://localhost:8888

Press Ctrl+C to stop both servers

[显示 Vite 开发服务器输出]
```

**错误输出示例（修复前的问题）：**
```
系统找不到文件 。
Key Configuration:
  BASE_DIR:
  DATA_DIR:
  ...

[ERROR] Go is not installed or not in PATH
```

## 验证清单

启动成功的标志：

- [ ] `.env` 文件自动创建
- [ ] 环境变量正确加载（不为空）
- [ ] 路径使用反斜杠 `\`（Windows 风格）
- [ ] 必要的目录自动创建
- [ ] `hugo-teek-tools.exe` 自动下载（如果不存在）
- [ ] Node.js 检测通过
- [ ] 前端依赖安装完成
- [ ] 后端服务启动（http://localhost:8888）
- [ ] 前端开发服务器启动（http://localhost:5173/admin）

浏览器访问：
- [ ] 前端界面可访问：http://localhost:5173/admin
- [ ] 后端 API 可用：http://localhost:8888/api/health（可选）

## 常见问题排查

### 问题 1：仍然提示"系统找不到文件"
**原因**：`.env` 文件编码问题或格式错误
**解决**：
1. 删除 `.env` 文件
2. 确保 `.env.example` 存在
3. 重新运行脚本

### 问题 2：路径中包含斜杠 `/`
**原因**：变量展开后未转换分隔符
**解决**：检查 init-env.bat 第73行是否存在：
```batch
set "val=!val:/=\!"
```

### 问题 3：部分变量为空
**原因**：变量依赖关系未正确处理
**解决**：确保第一次遍历（第56-63行）和第二次遍历（第65-85行）都存在

## 回滚方法

如果修复后出现问题，可以恢复原始文件：

```batch
REM 如果之前创建了备份
copy bin\windows\init-env.bat.backup bin\windows\init-env.bat
```

## 技术说明

### 修复原理

#### 问题根源
原始代码在循环中嵌套使用 `endlocal/setlocal`，导致：
1. 变量在每次循环后丢失
2. 变量展开时机不对（基础变量未定义）
3. 只能展开部分变量引用

#### 解决方案
采用两次遍历策略：

**第一次遍历（第56-63行）**：
```batch
for /f "usebackq tokens=1,* delims==" %%a in ("%ENV_FILE%") do (
    set "line=%%a"
    if not "!line:~0,1!"=="#" if not "!line!"=="" (
        set "%%a=%%b"  # 直接赋值，不展开
    )
)
```

**第二次遍历（第65-85行）**：
```batch
for /f "usebackq tokens=1,* delims==" %%a in ("%ENV_FILE%") do (
    ...
    set "val=!val:/=\!"  # 路径分隔符转换
    call set "val=%%val:${VAR}=%VAR%%%"  # 延迟展开
    set "!var!=!val!"  # 更新变量
)
```

**变量导出（第112-128行）**：
```batch
endlocal & (
    set "HUGO_TEEK_BASE_DIR=%HUGO_TEEK_BASE_DIR%"
    set "HUGO_TEEK_SITE_DIR=%HUGO_TEEK_SITE_DIR%"  # 新增
    ...
)
```

### 关键技术点

1. **`call set "val=%%val:...%%%"`**：延迟展开，在运行时替换变量
2. **`enabledelayedexpansion`**：启用感叹号 `!VAR!` 语法
3. **`endlocal & (...)`**：原子操作，一次性导出所有变量
4. **两次遍历**：解决变量依赖顺序问题

## 后续改进（可选）

### 1. 添加调试模式
在脚本开头添加：
```batch
REM set DEBUG_ENV=1

if defined DEBUG_ENV (
    echo [DEBUG] ENV_FILE: %ENV_FILE%
    echo [DEBUG] First pass - reading raw values
)
```

### 2. 更详细的错误提示
```batch
if not exist "%ENV_FILE%" (
    echo [ERROR] .env file not found
    echo [INFO] Expected: %PROJECT_ROOT%\.env
    echo [INFO] Template: %PROJECT_ROOT%\.env.example
    exit /b 1
)
```

### 3. 变量验证
```batch
if "%HUGO_TEEK_BASE_DIR%"=="" (
    echo [ERROR] HUGO_TEEK_BASE_DIR is empty
    exit /b 1
)
```

## 相关文件

- `bin/windows/start-admin.bat` - 主启动脚本
- `bin/windows/init-env.bat` - 环境变量初始化（已修复）
- `.env.example` - 环境变量模板
- `.env` - 实际环境变量文件（自动生成）
- `admin-frontend/` - 前端源代码
- `tools/cmd/hugo-teek-tools/` - 后端源代码

## 联系与反馈

如果遇到问题，请检查：
1. Go 版本 >= 1.21
2. Node.js 版本 >= 16
3. `.env.example` 文件存在且格式正确
4. 项目路径中没有特殊字符或中文

修复完成日期：2025-12-19
