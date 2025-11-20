.PHONY: help dev build clean check-bins fix-frontmatter gen-permalink gen-sidebar-order gen-index gen-doc-analysis gen-vp-convert start-config remove-coverimg rebuild-data stop-content-watcher cleanup-dev quick build-docker

# 默认目标
help:
	@echo "Hugo Teek 文档库构建工具"
	@echo ""
	@echo "主要命令:"
	@echo "  make dev            - 启动开发服务器（含搜索功能、配置中心、内容监听）"
	@echo "  make quick          - 快速启动（跳过预生成和搜索索引）"
	@echo "  make build          - 构建生产版本（本地环境）"
	@echo "  make build-docker   - 构建生产版本（Docker 容器环境）"
	@echo "  make clean          - 清理构建文件"
	@echo ""
	@echo "数据生成命令:"
	@echo "  make fix-frontmatter    - 修复缺失的 Front Matter"
	@echo "  make gen-permalink      - 生成 SEO 友好的 permalink"
	@echo "  make gen-sidebar-order  - 生成侧边栏排序数据"
	@echo "  make gen-index          - 生成索引页"
	@echo "  make gen-doc-analysis   - 生成文档分析数据（字数、阅读时间）"
	@echo "  make gen-vp-convert     - 转换 VitePress 语法为 Hugo 语法"
	@echo "  make rebuild-data       - 重新生成所有数据（开发时使用）"
	@echo ""
	@echo "工具命令:"
	@echo "  make check-bins          - 检查构建工具是否就绪"
	@echo "  make remove-coverimg     - 删除所有 MD 文件的 coverImg 字段"
	@echo "  make stop-content-watcher - 停止内容监听器"
	@echo ""
	@echo "📦 注意: 所有构建工具位于 bin/linux/ 目录"
	@echo "   工具列表: frontmatter-fixer, permalink-gen, sidebar-order,"
	@echo "            index-generator, doc-analysis, vp-syntax-converter,"
	@echo "            config-server, content-watcher, remove-coverimg"
	@echo ""

# 工具二进制目录
BIN_DIR = bin/linux

# 检查工具二进制是否存在
check-bins:
	@if [ ! -d "$(BIN_DIR)" ]; then \
		echo "❌ 错误: $(BIN_DIR) 目录不存在"; \
		echo "   请先下载或放置构建工具到 $(BIN_DIR)/ 目录"; \
		exit 1; \
	fi
	@if [ ! -f "$(BIN_DIR)/frontmatter-fixer" ]; then \
		echo "❌ 错误: 构建工具未找到"; \
		echo "   请确保以下工具位于 $(BIN_DIR)/ 目录:"; \
		echo "   - frontmatter-fixer, permalink-gen, sidebar-order"; \
		echo "   - index-generator, doc-analysis, vp-syntax-converter"; \
		echo "   - config-server, content-watcher, remove-coverimg"; \
		exit 1; \
	fi
	@echo "✅ 构建工具检查通过"

# 修复缺失的 Front Matter
fix-frontmatter:
	@echo "🔧 检查和修复 Front Matter..."
	@$(BIN_DIR)/frontmatter-fixer

# 生成 permalink
gen-permalink:
	@echo "🔗 生成 permalink..."
	@$(BIN_DIR)/permalink-gen

# 生成侧边栏排序数据
gen-sidebar-order:
	@echo "📊 生成侧边栏排序数据..."
	@$(BIN_DIR)/sidebar-order

# 生成索引页
gen-index:
	@echo "📄 生成索引页..."
	@$(BIN_DIR)/index-generator

# 生成文档分析数据
gen-doc-analysis:
	@echo "📊 生成文档分析数据..."
	@BUILD_TIME="$$(date -Iseconds)" && \
	BUILD_TIME="$$BUILD_TIME" $(BIN_DIR)/doc-analysis

# 转换 VitePress 语法为 HTML（使用临时目录，智能符号链接）
gen-vp-convert:
	@echo "🔄 准备VitePress容器语法转换环境..."
	@rm -rf hugo-teek-site/.content-vp-converted
	@$(BIN_DIR)/vp-syntax-converter \
		-output $(CURDIR)/hugo-teek-site/.content-vp-converted \
		-content $(CURDIR)/hugo-teek-site/content

# 开发模式（含搜索功能 + 配置中心服务）
dev: clean fix-frontmatter gen-permalink gen-sidebar-order gen-index gen-vp-convert gen-doc-analysis start-config start-content-watcher
	@echo "🏗️  快速构建站点（用于生成搜索索引）..."
	@hugo --source=hugo-teek-site --contentDir=.content-vp-converted --minify
	@echo "🔍 生成 Pagefind 搜索索引..."
	@pagefind --site hugo-teek-site/public --output-subdir _pagefind
	@echo "🚀 启动 Hugo 开发服务器..."
	@echo "   📂 监听目录: 根据 hugo.toml 的 params.development.watchDir 配置"
	@echo "   🔄 文件变化将自动触发 VitePress 语法转换"
	@hugo server --source=hugo-teek-site --contentDir=.content-vp-converted --bind=0.0.0.0 --port=8080 --buildDrafts || $(MAKE) cleanup-dev
	@$(MAKE) cleanup-dev

# 启动配置中心服务
start-config:
	@echo "🚀 启动配置中心服务（端口 3001）..."
	@$(BIN_DIR)/config-server > /dev/null 2>&1 &
	@sleep 1
	@echo "✅ 配置中心服务已启动: http://localhost:3001"
	@echo "🔧 配置管理页面: http://localhost:8080/settings/"



# 启动内容监听器（自动转换 VitePress 语法）
start-content-watcher:
	@echo "👁️  启动内容监听器..."
	@if [ -f .content-watcher.pid ]; then \
		echo "⚠️  监听器已在运行（PID: $$(cat .content-watcher.pid)）"; \
	else \
		nohup $(BIN_DIR)/content-watcher $(REPO_ROOT) > .content-watcher.log 2>&1 & echo $$! > .content-watcher.pid && \
		sleep 1 && \
		echo "✅ 内容监听器已启动（监听配置见 hugo.toml 的 params.development.watchDir）" && \
		echo "📋 日志文件: .content-watcher.log"; \
	fi

# 停止内容监听器
stop-content-watcher:
	@echo "🛑 停止内容监听器..."
	@if [ -f .content-watcher.pid ]; then \
		kill $$(cat .content-watcher.pid) 2>/dev/null || true; \
		rm .content-watcher.pid; \
		echo "✅ 内容监听器已停止"; \
	fi

# 清理开发资源
cleanup-dev:
	@$(MAKE) stop-content-watcher

# 本地生产构建(如果有hugo 和 pagefind 在当前代码目录下)
build: fix-frontmatter gen-permalink gen-sidebar-order gen-index gen-vp-convert gen-doc-analysis
	@echo "🏗️  构建生产版本..."
	@hugo --source=hugo-teek-site --contentDir=.content-vp-converted --minify
	@echo "🔍 生成 Pagefind 搜索索引..."
	@pagefind --site hugo-teek-site/public --output-subdir _pagefind
	@echo "✅ 构建完成！输出目录: hugo-teek-site/public"


# docker镜像生产构建(容器内置 hugo 和 pagefind)
build-docker: fix-frontmatter gen-permalink gen-sidebar-order gen-index gen-vp-convert gen-doc-analysis
	@echo "🏗️  构建生产版本..."
	@hugo --source=hugo-teek-site --contentDir=.content-vp-converted --minify
	@echo "🔍 生成 Pagefind 搜索索引..."
	@pagefind --site hugo-teek-site/public --output-subdir _pagefind
	@echo "✅ 构建完成！输出目录: hugo-teek-site/public"


# 清理构建文件
clean:
	@echo "🧹 清理构建文件..."
	@rm -rf hugo-teek-site/public
	@rm -rf hugo-teek-site/resources
	@rm -rf hugo-teek-site/.content-vp-converted
	@echo "✅ 清理完成"

# 快速预览（跳过数据生成和搜索索引）
quick:
	@echo "⚡ 快速启动（跳过数据生成和搜索索引）..."
	@hugo server --source=hugo-teek-site --bind=0.0.0.0 --port=8080 --buildDrafts

# 重新生成数据和索引（开发服务器运行时使用）
rebuild-data:
	@echo "🔄 重新生成数据和索引..."
	@echo "⚙️  [1/6] 修复 Front Matter..."
	@$(MAKE) fix-frontmatter
	@echo "⚙️  [2/6] 生成 Permalink..."
	@$(MAKE) gen-permalink
	@echo "⚙️  [3/6] 生成侧边栏排序..."
	@$(MAKE) gen-sidebar-order
	@echo "⚙️  [4/6] 生成索引页..."
	@$(MAKE) gen-index
	@echo "⚙️  [5/6] 转换 VitePress 语法..."
	@$(MAKE) gen-vp-convert
	@echo "⚙️  [6/6] 生成文档分析..."
	@$(MAKE) gen-doc-analysis
	@echo "✅ 数据重新生成完成！Hugo 将自动检测变化并重新加载"

# 删除所有 MD 文件的 coverImg 字段
remove-coverimg:
	@echo "🗑️  删除所有 MD 文件的 coverImg 字段..."
	@$(BIN_DIR)/remove-coverimg
