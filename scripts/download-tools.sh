#!/bin/bash
# ====================================================
# Hugo Teek Tools - 自动下载必需工具
# ====================================================
# 下载 Hugo Extended 和 hugo-teek-tools 到 bin/linux/
# ====================================================

set -e

# ====================================================
# 配置区域 - 根据需要修改以下配置
# ====================================================

# 工具版本（可通过环境变量覆盖）
HUGO_VERSION=${HUGO_VERSION:-"0.151.0"}

# 下载源配置
# DOWNLOAD_SOURCE: 下载源选择
#   - github: 从 GitHub 官方下载（默认）
#   - custom: 从自定义 CDN 下载
DOWNLOAD_SOURCE=${DOWNLOAD_SOURCE:-"github"}

# 自定义 CDN 下载地址（DOWNLOAD_SOURCE=custom 时生效）
CUSTOM_CDN_BASE=${CUSTOM_CDN_BASE:-"https://cnb.cool/yuwen-gueen/hugo-teek-binary/-/git/raw/dist/dist"}
HUGO_DOWNLOAD_URL=${HUGO_DOWNLOAD_URL:-"${CUSTOM_CDN_BASE}/hugo-teek-tools/linux/hugo?download=true"}
HUGO_TEEK_TOOLS_DOWNLOAD_URL=${HUGO_TEEK_TOOLS_DOWNLOAD_URL:-"${CUSTOM_CDN_BASE}/hugo-teek-tools/linux/hugo-teek-tools?download=true"}

# ====================================================
# 以下为脚本内部逻辑，一般无需修改
# ====================================================

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 目标目录
BIN_DIR="bin/linux"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# 切换到项目根目录
cd "$PROJECT_ROOT"

# 创建目录
mkdir -p "$BIN_DIR"

echo -e "${BLUE}=====================================================${NC}"
echo -e "${BLUE}Hugo Teek Tools - 下载必需工具 (Linux)${NC}"
echo -e "${BLUE}=====================================================${NC}"
echo -e "下载源: ${YELLOW}$DOWNLOAD_SOURCE${NC}"
echo ""

# ====================================================
# 下载 Hugo Extended
# ====================================================

HUGO_BIN="$BIN_DIR/hugo"

if [ -f "$HUGO_BIN" ]; then
    echo -e "${GREEN}✅ Hugo 已存在${NC}"
    EXISTING_VERSION=$("$HUGO_BIN" version 2>/dev/null | grep -oP 'v[\d.]+' | head -1 || echo "unknown")
    echo -e "   当前版本: ${YELLOW}$EXISTING_VERSION${NC}"

    if [ "$DOWNLOAD_SOURCE" = "github" ]; then
        echo -e "   期望版本: ${YELLOW}v$HUGO_VERSION${NC}"
        if [[ "$EXISTING_VERSION" != "v$HUGO_VERSION" ]]; then
            echo -e "${YELLOW}⚠️  版本不匹配，将重新下载${NC}"
            rm -f "$HUGO_BIN"
        else
            echo ""
        fi
    else
        echo ""
    fi
fi

if [ ! -f "$HUGO_BIN" ]; then
    echo -e "${BLUE}📥 下载 Hugo Extended...${NC}"

    # 根据下载源选择 URL
    if [ "$DOWNLOAD_SOURCE" = "custom" ]; then
        HUGO_URL="$HUGO_DOWNLOAD_URL"
        echo -e "   来源: ${YELLOW}自定义 CDN${NC}"
    else
        HUGO_URL="https://github.com/gohugoio/hugo/releases/download/v${HUGO_VERSION}/hugo_extended_${HUGO_VERSION}_linux-amd64.tar.gz"
        echo -e "   版本: ${YELLOW}v$HUGO_VERSION${NC}"
    fi

    echo -e "   URL: ${YELLOW}$HUGO_URL${NC}"

    # 下载
    if [ "$DOWNLOAD_SOURCE" = "custom" ]; then
        # 自定义 CDN：直接下载二进制
        if command -v curl &> /dev/null; then
            curl -L -o "$HUGO_BIN" "$HUGO_URL" || {
                echo -e "${RED}❌ 下载失败${NC}"
                exit 1
            }
        elif command -v wget &> /dev/null; then
            wget -q --show-progress -O "$HUGO_BIN" "$HUGO_URL" || {
                echo -e "${RED}❌ 下载失败${NC}"
                exit 1
            }
        else
            echo -e "${RED}❌ 未找到 wget 或 curl${NC}"
            exit 1
        fi
        chmod +x "$HUGO_BIN"
    else
        # GitHub：下载压缩包并解压
        HUGO_TMP="/tmp/hugo_${HUGO_VERSION}.tar.gz"
        if command -v wget &> /dev/null; then
            wget -q --show-progress -O "$HUGO_TMP" "$HUGO_URL" || {
                echo -e "${RED}❌ 下载失败${NC}"
                exit 1
            }
        elif command -v curl &> /dev/null; then
            curl -L --progress-bar -o "$HUGO_TMP" "$HUGO_URL" || {
                echo -e "${RED}❌ 下载失败${NC}"
                exit 1
            }
        else
            echo -e "${RED}❌ 未找到 wget 或 curl${NC}"
            exit 1
        fi

        # 解压
        echo -e "${BLUE}📦 解压 Hugo...${NC}"
        tar -xzf "$HUGO_TMP" -C /tmp hugo
        mv /tmp/hugo "$HUGO_BIN"
        chmod +x "$HUGO_BIN"
        rm -f "$HUGO_TMP"
    fi

    # 验证
    INSTALLED_VERSION=$("$HUGO_BIN" version 2>/dev/null | grep -oP 'v[\d.]+' | head -1 || echo "unknown")
    echo -e "${GREEN}✅ Hugo Extended 下载完成${NC}"
    echo -e "   版本: ${YELLOW}$INSTALLED_VERSION${NC}"
    echo -e "   位置: ${YELLOW}$HUGO_BIN${NC}"
    echo ""
fi

# ====================================================
# 下载 hugo-teek-tools（仅在 custom 模式下）
# ====================================================

TOOLS_BIN="$BIN_DIR/hugo-teek-tools"

if [ "$DOWNLOAD_SOURCE" = "custom" ]; then
    if [ -f "$TOOLS_BIN" ]; then
        echo -e "${GREEN}✅ hugo-teek-tools 已存在${NC}"
        echo -e "   位置: ${YELLOW}$TOOLS_BIN${NC}"
        echo ""
    else
        echo -e "${BLUE}📥 下载 hugo-teek-tools...${NC}"
        echo -e "   来源: ${YELLOW}自定义 CDN${NC}"
        echo -e "   URL: ${YELLOW}$HUGO_TEEK_TOOLS_DOWNLOAD_URL${NC}"

        # 下载
        if command -v curl &> /dev/null; then
            curl -L -o "$TOOLS_BIN" "$HUGO_TEEK_TOOLS_DOWNLOAD_URL" || {
                echo -e "${RED}❌ 下载失败${NC}"
                exit 1
            }
        elif command -v wget &> /dev/null; then
            wget -q --show-progress -O "$TOOLS_BIN" "$HUGO_TEEK_TOOLS_DOWNLOAD_URL" || {
                echo -e "${RED}❌ 下载失败${NC}"
                exit 1
            }
        else
            echo -e "${RED}❌ 未找到 wget 或 curl${NC}"
            exit 1
        fi

        chmod +x "$TOOLS_BIN"

        echo -e "${GREEN}✅ hugo-teek-tools 下载完成${NC}"
        echo -e "   位置: ${YELLOW}$TOOLS_BIN${NC}"
        echo ""
    fi
else
    echo -e "${YELLOW}💡 hugo-teek-tools 需要本地编译${NC}"
    echo -e "   运行: ${YELLOW}make install-tools${NC}"
    echo ""
fi

# ====================================================
# 总结
# ====================================================

echo -e "${BLUE}=====================================================${NC}"
echo -e "${GREEN}✅ 工具准备完成！${NC}"
echo -e "${BLUE}=====================================================${NC}"
echo ""
echo -e "下载源: ${YELLOW}$DOWNLOAD_SOURCE${NC}"
echo ""
echo -e "已安装工具:"
if [ -f "$HUGO_BIN" ]; then
    echo -e "  • Hugo:     ${YELLOW}$("$HUGO_BIN" version | head -1)${NC}"
fi
if [ -f "$TOOLS_BIN" ]; then
    TOOLS_VERSION=$("$TOOLS_BIN" --version 2>/dev/null || echo "已安装")
    echo -e "  • hugo-teek-tools: ${YELLOW}$TOOLS_VERSION${NC}"
fi
echo ""
echo -e "工具位置:"
if [ -f "$HUGO_BIN" ]; then
    echo -e "  • ${YELLOW}$HUGO_BIN${NC}"
fi
if [ -f "$TOOLS_BIN" ]; then
    echo -e "  • ${YELLOW}$TOOLS_BIN${NC}"
fi
echo ""

# 使用说明
echo -e "${BLUE}=====================================================${NC}"
echo -e "${YELLOW}使用说明:${NC}"
echo -e "${BLUE}=====================================================${NC}"
echo ""
echo -e "1️⃣  使用默认 GitHub 源（默认）:"
echo -e "   ${YELLOW}make download-tools${NC}"
echo ""
echo -e "2️⃣  使用自定义 CDN 源:"
echo -e "   ${YELLOW}DOWNLOAD_SOURCE=custom make download-tools${NC}"
echo ""
echo -e "3️⃣  自定义下载地址:"
echo -e "   ${YELLOW}export HUGO_DOWNLOAD_URL=\"https://your-cdn.com/hugo\"${NC}"
echo -e "   ${YELLOW}export HUGO_TEEK_TOOLS_DOWNLOAD_URL=\"https://your-cdn.com/hugo-teek-tools\"${NC}"
echo -e "   ${YELLOW}DOWNLOAD_SOURCE=custom make download-tools${NC}"
echo ""
