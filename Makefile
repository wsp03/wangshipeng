.PHONY: help dev build clean install-deps fix-frontmatter gen-permalink gen-sidebar-order gen-index gen-doc-analysis gen-vp-convert start-config build-windows remove-coverimg lighthouse

# 默认目标
help:
	@echo "Hugo Teek 文档库构建工具"
	@echo ""
	@echo "可用命令:"
	@echo "  make dev            - 启动开发服务器（含搜索功能）"
	@echo "  make quick          - 快速启动（跳过搜索索引生成）"
	@echo "  make build          - 构建生产版本"
	@echo "  make clean          - 清理构建文件"
	@echo "  make install-deps   - 安装 Go 依赖"
	@echo "  make fix-frontmatter - 修复缺失的 Front Matter"
	@echo "  make gen-permalink  - 生成 permalink"
	@echo "  make gen-sidebar-order - 生成侧边栏排序数据（从文件名序号）"
	@echo "  make gen-index      - 生成索引页"
	@echo "  make gen-doc-analysis - 生成文档分析数据"
	@echo "  make gen-vp-convert - 转换 VitePress 语法为 Hugo 语法"
	@echo "  make remove-coverimg - 删除所有 MD 文件的 coverImg 字段"
	@echo "  make build-windows  - 编译 Windows 二进制工具包"
	@echo "  make lighthouse     - 运行 Lighthouse 性能测评"
	@echo ""

# 安装 Go 工具依赖
install-deps:
	@echo "📦 安装 Go 依赖..."
	@cd tools/frontmatter-fixer && go mod tidy && go mod download
	@cd tools/permalink-gen && go mod tidy && go mod download
	@cd tools/sidebar-order && go mod tidy && go mod download
	@cd tools/index-generator && go mod tidy && go mod download
	@cd tools/doc-analysis && go mod tidy && go mod download
	@cd tools/vp-syntax-converter && go mod tidy && go mod download
	@echo "✅ 依赖安装完成"

# 修复缺失的 Front Matter
fix-frontmatter:
	@echo "🔧 检查和修复 Front Matter..."
	@cd tools/frontmatter-fixer && GOCACHE=$(CURDIR)/.gocache go run main.go

# 生成 permalink
gen-permalink:
	@echo "🔗 生成 permalink..."
	@cd tools/permalink-gen && GOCACHE=$(CURDIR)/.gocache go run main.go

# 生成侧边栏排序数据
gen-sidebar-order:
	@echo "📊 生成侧边栏排序数据..."
	@cd tools/sidebar-order && GOCACHE=$(CURDIR)/.gocache go run main.go

# 生成索引页
gen-index:
	@echo "📄 生成索引页..."
	@cd tools/index-generator && go run main.go

# 生成文档分析数据
gen-doc-analysis:
	@echo "📊 生成文档分析数据..."
	@BUILD_TIME="$$(date -Iseconds)" && \
	cd tools/doc-analysis && \
	GOCACHE=$(CURDIR)/.gocache BUILD_TIME="$$BUILD_TIME" go run main.go

# 转换 VitePress 语法为 HTML（使用临时目录，智能符号链接）
gen-vp-convert:
	@echo "🔄 准备VitePress容器语法转换环境..."
	@rm -rf hugo-teek-site/.content-vp-converted
	@cd tools/vp-syntax-converter && GOCACHE=$(CURDIR)/.gocache go run main.go \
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
	@cd tools/config-server && go run main.go > /dev/null 2>&1 & 
	@sleep 1
	@echo "✅ 配置中心服务已启动: http://localhost:3001"
	@echo "🔧 配置管理页面: http://localhost:8080/settings/"



# 启动内容监听器（自动转换 VitePress 语法）
start-content-watcher:
	@echo "👁️  启动内容监听器..."
	@if [ -f .content-watcher.pid ]; then \
		echo "⚠️  监听器已在运行（PID: $$(cat .content-watcher.pid)）"; \
	else \
		cd tools/content-watcher && go build -o content-watcher main.go && \
		nohup ./content-watcher $(REPO_ROOT) > ../../.content-watcher.log 2>&1 & echo $$! > ../../.content-watcher.pid && \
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
	@cd tools/remove-coverimg && GOCACHE=$(CURDIR)/.gocache go run main.go

# 编译 Windows 二进制工具包
build-windows:
	@echo "🪟 编译 Windows 64位二进制工具包..."
	@bash build-windows.sh

# 运行 Lighthouse 性能测评
lighthouse:
	@bash run-lighthouse.sh $(URL) $(STRATEGY)
