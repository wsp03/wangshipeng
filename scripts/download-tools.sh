#!/bin/bash
# ====================================================
# Hugo Teek Tools - 自动下载必需工具
# ====================================================
# 下载 Hugo Extended 和 Pagefind 到 bin/linux/
# ====================================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 工具版本（可通过环境变量覆盖）
HUGO_VERSION=${HUGO_VERSION:-"0.151.0"}
PAGEFIND_VERSION=${PAGEFIND_VERSION:-"1.0.4"}

# 目标目录
BIN_DIR="bin/linux"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# 切换到项目根目录
cd "$PROJECT_ROOT"

# 创建目录
mkdir -p "$BIN_DIR"

echo -e "${BLUE}=====================================================${NC}"
echo -e "${BLUE}Hugo Teek Tools - 下载必需工具${NC}"
echo -e "${BLUE}=====================================================${NC}"
echo ""

# ====================================================
# 下载 Hugo Extended
# ====================================================

HUGO_BIN="$BIN_DIR/hugo"

if [ -f "$HUGO_BIN" ]; then
    echo -e "${GREEN}✅ Hugo 已存在${NC}"
    EXISTING_VERSION=$("$HUGO_BIN" version 2>/dev/null | grep -oP 'v[\d.]+' | head -1 || echo "unknown")
    echo -e "   当前版本: ${YELLOW}$EXISTING_VERSION${NC}"
    echo -e "   期望版本: ${YELLOW}v$HUGO_VERSION${NC}"

    if [[ "$EXISTING_VERSION" != "v$HUGO_VERSION" ]]; then
        echo -e "${YELLOW}⚠️  版本不匹配，将重新下载${NC}"
        rm -f "$HUGO_BIN"
    else
        echo ""
    fi
fi

if [ ! -f "$HUGO_BIN" ]; then
    echo -e "${BLUE}📥 下载 Hugo Extended v$HUGO_VERSION...${NC}"

    HUGO_URL="https://github.com/gohugoio/hugo/releases/download/v${HUGO_VERSION}/hugo_extended_${HUGO_VERSION}_linux-amd64.tar.gz"
    HUGO_TMP="/tmp/hugo_${HUGO_VERSION}.tar.gz"

    echo -e "   URL: ${YELLOW}$HUGO_URL${NC}"

    # 下载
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

    # 验证
    INSTALLED_VERSION=$("$HUGO_BIN" version 2>/dev/null | grep -oP 'v[\d.]+' | head -1 || echo "unknown")
    echo -e "${GREEN}✅ Hugo Extended 下载完成${NC}"
    echo -e "   版本: ${YELLOW}$INSTALLED_VERSION${NC}"
    echo -e "   位置: ${YELLOW}$HUGO_BIN${NC}"
    echo ""
fi

# ====================================================
# 下载 Pagefind
# ====================================================

PAGEFIND_BIN="$BIN_DIR/pagefind"

if [ -f "$PAGEFIND_BIN" ]; then
    echo -e "${GREEN}✅ Pagefind 已存在${NC}"
    EXISTING_VERSION=$("$PAGEFIND_BIN" --version 2>/dev/null | grep -oP '[\d.]+' | head -1 || echo "unknown")
    echo -e "   当前版本: ${YELLOW}$EXISTING_VERSION${NC}"
    echo -e "   期望版本: ${YELLOW}$PAGEFIND_VERSION${NC}"

    if [[ "$EXISTING_VERSION" != "$PAGEFIND_VERSION" ]]; then
        echo -e "${YELLOW}⚠️  版本不匹配，将重新下载${NC}"
        rm -f "$PAGEFIND_BIN"
    else
        echo ""
    fi
fi

if [ ! -f "$PAGEFIND_BIN" ]; then
    echo -e "${BLUE}📥 下载 Pagefind v$PAGEFIND_VERSION...${NC}"

    PAGEFIND_URL="https://github.com/CloudCannon/pagefind/releases/download/v${PAGEFIND_VERSION}/pagefind-v${PAGEFIND_VERSION}-x86_64-unknown-linux-musl.tar.gz"
    PAGEFIND_TMP="/tmp/pagefind_${PAGEFIND_VERSION}.tar.gz"

    echo -e "   URL: ${YELLOW}$PAGEFIND_URL${NC}"

    # 下载
    if command -v wget &> /dev/null; then
        wget -q --show-progress -O "$PAGEFIND_TMP" "$PAGEFIND_URL" || {
            echo -e "${RED}❌ 下载失败${NC}"
            exit 1
        }
    elif command -v curl &> /dev/null; then
        curl -L --progress-bar -o "$PAGEFIND_TMP" "$PAGEFIND_URL" || {
            echo -e "${RED}❌ 下载失败${NC}"
            exit 1
        }
    else
        echo -e "${RED}❌ 未找到 wget 或 curl${NC}"
        exit 1
    fi

    # 解压
    echo -e "${BLUE}📦 解压 Pagefind...${NC}"
    tar -xzf "$PAGEFIND_TMP" -C /tmp pagefind
    mv /tmp/pagefind "$PAGEFIND_BIN"
    chmod +x "$PAGEFIND_BIN"
    rm -f "$PAGEFIND_TMP"

    # 验证
    INSTALLED_VERSION=$("$PAGEFIND_BIN" --version 2>/dev/null | grep -oP '[\d.]+' | head -1 || echo "unknown")
    echo -e "${GREEN}✅ Pagefind 下载完成${NC}"
    echo -e "   版本: ${YELLOW}$INSTALLED_VERSION${NC}"
    echo -e "   位置: ${YELLOW}$PAGEFIND_BIN${NC}"
    echo ""
fi

# ====================================================
# 总结
# ====================================================

echo -e "${BLUE}=====================================================${NC}"
echo -e "${GREEN}✅ 所有工具准备完成！${NC}"
echo -e "${BLUE}=====================================================${NC}"
echo ""
echo -e "已安装工具:"
echo -e "  • Hugo:     ${YELLOW}$("$HUGO_BIN" version | head -1)${NC}"
echo -e "  • Pagefind: ${YELLOW}$("$PAGEFIND_BIN" --version)${NC}"
echo ""
echo -e "工具位置:"
echo -e "  • ${YELLOW}$HUGO_BIN${NC}"
echo -e "  • ${YELLOW}$PAGEFIND_BIN${NC}"
echo ""
