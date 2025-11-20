# 构建工具二进制文件目录

此目录用于存放 Hugo Teek 主题的构建工具二进制文件（Linux x86_64）。

## 所需工具列表

请将以下构建工具放置在此目录：

- `frontmatter-fixer` - Front Matter 修复工具
- `permalink-gen` - SEO 友好的 permalink 生成器
- `sidebar-order` - 侧边栏排序数据生成器
- `index-generator` - 索引页生成器
- `doc-analysis` - 文档分析工具（字数、阅读时间）
- `vp-syntax-converter` - VitePress 语法转换器
- `config-server` - 配置管理服务器（端口 3001）
- `content-watcher` - 内容监听器
- `remove-coverimg` - coverImg 字段清理工具

## 使用方法

1. **下载工具**: 将构建好的二进制文件下载到此目录
2. **检查工具**: 运行 `make check-bins` 检查工具是否就绪
3. **开始构建**: 运行 `make dev` 或 `make build`

## 权限设置

确保所有二进制文件具有执行权限：

```bash
chmod +x bin/linux/*
```

## CI/CD 环境

在 CI/CD 流水线中，这些工具已预装在 Docker 镜像中，会自动放置在此目录。

## 注意事项

- 所有工具均为 Linux x86_64 架构编译
- 本地开发需要下载对应平台的二进制文件
- 此目录中的二进制文件不应提交到 Git 仓库（已在 .gitignore 中排除）
