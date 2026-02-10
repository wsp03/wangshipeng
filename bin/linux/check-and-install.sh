#!/bin/bash
# ====================================================
# Hugo Teek Tools - Auto Download with Version Check
# ====================================================

set -e

API_URL="https://download.xxdevops.cn/list"
BIN_DIR="bin/linux"
FORCE_UPDATE=""

# Check for --force flag
if [ "$1" = "--force" ]; then
    FORCE_UPDATE="1"
fi

# Navigate to project root
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$PROJECT_ROOT"

# Create bin directory if not exists
mkdir -p "$BIN_DIR"

echo "===================================================="
echo "Hugo Teek Tools - Checking for Updates"
echo "===================================================="
echo ""

# ====================================================
# Fetch download URLs and version from API
# ====================================================

TEMP_JSON=$(mktemp)
REMOTE_VERSION=""
HUGO_DOWNLOAD_URL=""
TOOLS_DOWNLOAD_URL=""
WATCHER_DOWNLOAD_URL=""

echo "[*] Fetching latest download URLs from API..."
if curl -sL -o "$TEMP_JSON" "$API_URL" 2>/dev/null; then
    # Check if jq is available for JSON parsing
    if command -v jq >/dev/null 2>&1; then
        HUGO_DOWNLOAD_URL=$(jq -r '."hugo-teek-tools".linux."hugo"' "$TEMP_JSON" 2>/dev/null || echo "")
        TOOLS_DOWNLOAD_URL=$(jq -r '."hugo-teek-tools".linux."hugo-teek-tools"' "$TEMP_JSON" 2>/dev/null || echo "")
        WATCHER_DOWNLOAD_URL=$(jq -r '."hugo-teek-tools".linux."content-watcher"' "$TEMP_JSON" 2>/dev/null || echo "")
        VERSION_STRING=$(jq -r '."hugo-teek-tools".version' "$TEMP_JSON" 2>/dev/null || echo "")
    else
        # Fallback: use grep/sed for JSON parsing (less reliable but works without jq)
        HUGO_DOWNLOAD_URL=$(grep -o '"linux"[[:space:]]*:[[:space:]]*{[^}]*"hugo"[[:space:]]*:[[:space:]]*"[^"]*"' "$TEMP_JSON" | grep -o '"hugo"[[:space:]]*:[[:space:]]*"[^"]*"' | sed 's/.*"\([^"]*\)".*/\1/')
        TOOLS_DOWNLOAD_URL=$(grep -o '"linux"[[:space:]]*:[[:space:]]*{[^}]*"hugo-teek-tools"[[:space:]]*:[[:space:]]*"[^"]*"' "$TEMP_JSON" | grep -o '"hugo-teek-tools"[[:space:]]*:[[:space:]]*"[^"]*"' | sed 's/.*"\([^"]*\)".*/\1/')
        WATCHER_DOWNLOAD_URL=$(grep -o '"linux"[[:space:]]*:[[:space:]]*{[^}]*"content-watcher"[[:space:]]*:[[:space:]]*"[^"]*"' "$TEMP_JSON" | grep -o '"content-watcher"[[:space:]]*:[[:space:]]*"[^"]*"' | sed 's/.*"\([^"]*\)".*/\1/')
        VERSION_STRING=$(grep -o '"version"[[:space:]]*:[[:space:]]*"[^"]*"' "$TEMP_JSON" | head -1 | sed 's/.*"\([^"]*\)".*/\1/')
    fi

    # Extract version number from "hugo-teek-tools version 1.59 (commit: ...)"
    if [ -n "$VERSION_STRING" ]; then
        REMOTE_VERSION=$(echo "$VERSION_STRING" | awk '{print $3}')
    fi

    rm -f "$TEMP_JSON"
fi

if [ -n "$REMOTE_VERSION" ]; then
    echo "[OK] Remote version: $REMOTE_VERSION"
else
    echo "[ERROR] Could not fetch download URLs from API"
    echo "[HINT] Please check your network connection or download manually"
    exit 1
fi

if [ -z "$HUGO_DOWNLOAD_URL" ]; then
    echo "[ERROR] Could not get Hugo download URL"
    exit 1
fi

if [ -z "$TOOLS_DOWNLOAD_URL" ]; then
    echo "[ERROR] Could not get hugo-teek-tools download URL"
    exit 1
fi

# content-watcher URL is optional (backward compatibility with old versions)
if [ -z "$WATCHER_DOWNLOAD_URL" ]; then
    echo "[WARN] Could not get content-watcher download URL (may be old version)"
    WATCHER_DOWNLOAD_URL=""
fi

echo ""

# ====================================================
# Check and update hugo-teek-tools
# ====================================================

TOOL_PATH="$BIN_DIR/hugo-teek-tools"
NEED_DOWNLOAD=""

if [ -f "$TOOL_PATH" ]; then
    if [ -n "$FORCE_UPDATE" ]; then
        echo "[*] Force update enabled, will re-download hugo-teek-tools"
        NEED_DOWNLOAD="1"
        rm -f "$TOOL_PATH"
    elif [ -n "$REMOTE_VERSION" ]; then
        # Get local version
        chmod +x "$TOOL_PATH" 2>/dev/null || true
        LOCAL_VERSION=$("$TOOL_PATH" --version 2>&1 | awk '{print $3; exit}')

        if [ -n "$LOCAL_VERSION" ]; then
            echo "[*] Local version: $LOCAL_VERSION"
            echo "[*] Remote version: $REMOTE_VERSION"

            # Compare versions
            if [ "$LOCAL_VERSION" != "$REMOTE_VERSION" ]; then
                echo ""
                echo "===================================================="
                echo "🎉 NEW VERSION AVAILABLE!"
                echo "===================================================="
                echo "Current version: $LOCAL_VERSION"
                echo "Latest version:  $REMOTE_VERSION"
                echo ""
                echo "Auto-updating hugo-teek-tools..."
                echo "===================================================="
                echo ""
                NEED_DOWNLOAD="1"
                rm -f "$TOOL_PATH"
            else
                echo "[OK] hugo-teek-tools is up to date"
            fi
        else
            echo "[WARN] Could not get local version, keeping existing file"
        fi
    else
        echo "[OK] hugo-teek-tools exists"
    fi
else
    echo "[*] hugo-teek-tools not found"
    NEED_DOWNLOAD="1"
fi

if [ -n "$NEED_DOWNLOAD" ]; then
    echo "[*] Downloading hugo-teek-tools..."
    echo ""
    echo "    +----------------------------------------------------------+"
    echo "    | URL: $TOOLS_DOWNLOAD_URL"
    echo "    +----------------------------------------------------------+"
    echo ""

    if curl -L --progress-bar -o "$TOOL_PATH" "$TOOLS_DOWNLOAD_URL" 2>/dev/null; then
        FILE_SIZE=$(stat -f%z "$TOOL_PATH" 2>/dev/null || stat -c%s "$TOOL_PATH" 2>/dev/null || echo "0")
        if [ "$FILE_SIZE" -gt 10240 ]; then
            chmod +x "$TOOL_PATH"
            echo ""
            echo "===================================================="
            echo "✅ UPDATE SUCCESSFUL"
            echo "===================================================="
            echo "hugo-teek-tools updated to version $REMOTE_VERSION"

            # Display file size
            SIZE_MB=$((FILE_SIZE / 1048576))
            echo "File size: ${SIZE_MB} MB"
            echo "===================================================="
            echo ""
        else
            echo "[ERROR] Download failed or file too small"
            rm -f "$TOOL_PATH"
            exit 1
        fi
    else
        echo "[ERROR] Download failed"
        rm -f "$TOOL_PATH"
        exit 1
    fi
fi

echo ""

# ====================================================
# Check and download hugo
# ====================================================

HUGO_PATH="$BIN_DIR/hugo"

if [ ! -f "$HUGO_PATH" ]; then
    echo "[*] Downloading hugo..."
    echo ""
    echo "    +----------------------------------------------------------+"
    echo "    | URL: $HUGO_DOWNLOAD_URL"
    echo "    +----------------------------------------------------------+"
    echo ""

    if curl -L --progress-bar -o "$HUGO_PATH" "$HUGO_DOWNLOAD_URL" 2>/dev/null; then
        FILE_SIZE=$(stat -f%z "$HUGO_PATH" 2>/dev/null || stat -c%s "$HUGO_PATH" 2>/dev/null || echo "0")
        if [ "$FILE_SIZE" -gt 1048576 ]; then
            chmod +x "$HUGO_PATH"
            echo ""
            echo "[OK] hugo downloaded"

            # Display file size
            SIZE_MB=$((FILE_SIZE / 1048576))
            echo "     File size: ${SIZE_MB} MB"
        else
            echo "[ERROR] Download failed or file too small"
            rm -f "$HUGO_PATH"
            exit 1
        fi
    else
        echo "[ERROR] Download failed"
        rm -f "$HUGO_PATH"
        exit 1
    fi
else
    echo "[OK] hugo exists"
fi

echo ""

# ====================================================
# Check and update content-watcher
# ====================================================

WATCHER_PATH="$BIN_DIR/content-watcher"
NEED_WATCHER_DOWNLOAD=""

if [ -f "$WATCHER_PATH" ]; then
    if [ -n "$FORCE_UPDATE" ]; then
        echo "[*] Force update enabled, will re-download content-watcher"
        NEED_WATCHER_DOWNLOAD="1"
        rm -f "$WATCHER_PATH"
    elif [ -n "$REMOTE_VERSION" ]; then
        # Get local version
        chmod +x "$WATCHER_PATH" 2>/dev/null || true
        LOCAL_WATCHER_VERSION=$("$WATCHER_PATH" --version 2>&1 | awk '{print $3; exit}')

        if [ -n "$LOCAL_WATCHER_VERSION" ]; then
            echo "[*] Local content-watcher version: $LOCAL_WATCHER_VERSION"
            echo "[*] Remote version: $REMOTE_VERSION"

            # Compare versions
            if [ "$LOCAL_WATCHER_VERSION" != "$REMOTE_VERSION" ]; then
                echo ""
                echo "===================================================="
                echo "    NEW VERSION AVAILABLE FOR CONTENT-WATCHER!"
                echo "===================================================="
                echo "    Local:  $LOCAL_WATCHER_VERSION"
                echo "    Remote: $REMOTE_VERSION"
                echo "===================================================="
                NEED_WATCHER_DOWNLOAD="1"
                rm -f "$WATCHER_PATH"
            else
                echo "[OK] content-watcher is up to date"
            fi
        else
            echo "[*] Could not determine local version, will re-download"
            NEED_WATCHER_DOWNLOAD="1"
            rm -f "$WATCHER_PATH"
        fi
    else
        echo "[*] Remote version not available, skipping version check"
        echo "[OK] Using existing content-watcher"
    fi
else
    echo "[*] content-watcher not found, will download"
    NEED_WATCHER_DOWNLOAD="1"
fi

# Download content-watcher if needed
if [ -n "$NEED_WATCHER_DOWNLOAD" ]; then
    if [ -n "$WATCHER_DOWNLOAD_URL" ]; then
        echo "[*] Downloading content-watcher from $WATCHER_DOWNLOAD_URL..."

        # Create temp file
        TEMP_FILE=$(mktemp /tmp/content-watcher.XXXXXX)

        # Download
        if curl --fail --silent --show-error --location --output "$TEMP_FILE" "$WATCHER_DOWNLOAD_URL" 2>/dev/null; then
            # Verify it's executable
            chmod +x "$TEMP_FILE" 2>/dev/null
            if "$TEMP_FILE" --version >/dev/null 2>&1; then
                mv -f "$TEMP_FILE" "$WATCHER_PATH"
                chmod +x "$WATCHER_PATH"
                echo "[OK] content-watcher downloaded successfully"
            else
                echo "[ERROR] Downloaded file is not a valid executable"
                rm -f "$TEMP_FILE"
            fi
        else
            echo "[ERROR] Failed to download content-watcher"
            rm -f "$TEMP_FILE"
        fi
    else
        echo "[INFO] content-watcher download URL not available"
    fi
fi

echo ""

echo ""
echo "===================================================="
echo "[OK] All tools ready"
echo "===================================================="

# Display final version
if [ -f "$TOOL_PATH" ]; then
    echo ""
    echo "Installed version:"
    "$TOOL_PATH" --version 2>/dev/null || true
fi

exit 0
