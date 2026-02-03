#!/bin/bash
# ====================================================
# Hugo Teek - 配置中心（生产模式）
# ====================================================
# 使用 hugo-teek-tools server 命令启动配置中心
# 如果前端已打包（admin-dist 存在），则提供完整的 Web 界面
# 否则仅提供 API 服务
# ====================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/../.."

ROOT_DIR="$(pwd)"

echo "===================================================="
echo "Hugo Teek - 配置中心（生产模式）"
echo "===================================================="
echo "Project directory: $ROOT_DIR"
echo ""

# Check if frontend is built
if [ ! -d "admin-dist" ]; then
    echo ""
    echo "[警告] admin-dist 不存在，仅启动后端 API"
    echo "       如需 Web 界面，请先运行: cd admin-frontend && npm run build"
    echo ""
else
    echo "[OK] 前端已打包: admin-dist/"
fi

echo ""
echo "===================================================="
echo "Starting Configuration Center"
echo "===================================================="
echo ""
echo "服务地址: http://localhost:8888/admin"
echo "API 地址: http://localhost:8888/api/v1"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start server using hugo-teek-tools
"$SCRIPT_DIR/hugo-teek-tools" server --port 8888 --mode release

echo ""
echo "[OK] Server stopped"
