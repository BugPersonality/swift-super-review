#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd -P)"
SKILLS_DIR="$REPO_ROOT/skills"

MODE="all"
ACTION="install"

usage() {
  cat <<'EOF'
Usage: scripts/install.sh [--all | --codex | --freehand] [--uninstall]

Symlinks all swift-super-review skills into user-level skill directories
(zero files written into any work repository):
  --codex      Install/uninstall into ~/.codex/skills/
  --freehand   Install/uninstall into ~/.freehand/skills/
  --all        Install/uninstall into both ~/.codex/skills/ and ~/.freehand/skills/ (default)
  --uninstall  Remove swift-super-review symlinks from selected target(s)
EOF
}

for arg in "$@"; do
  case "$arg" in
    --codex) MODE="codex" ;;
    --freehand) MODE="freehand" ;;
    --all) MODE="all" ;;
    --uninstall) ACTION="uninstall" ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown argument: $arg" >&2; usage >&2; exit 1 ;;
  esac
done

if [ ! -d "$SKILLS_DIR" ]; then
  echo "Error: skills directory not found at $SKILLS_DIR" >&2
  exit 1
fi

run_target() {
  local label="$1" target_dir="$2" count=0 skill_path link
  local parent
  for parent in "${target_dir%/*}" "$target_dir"; do
    if [ -L "$parent" ] || { [ -e "$parent" ] && [ ! -d "$parent" ]; }; then
      printf 'Пропущено (%s). Небезопасный путь установки — %s\n' "$label" "$parent" >&2
      return 0
    fi
  done
  if [ "$ACTION" = install ]; then
    mkdir -p "$target_dir"
  fi
  for skill_path in "$SKILLS_DIR"/*; do
    [ -d "$skill_path" ] || continue
    link="$target_dir/${skill_path##*/}"
    if [ -L "$link" ] && [ "$link" -ef "$skill_path" ] && [ "$(readlink "$link")" = "$skill_path" ]; then
      [ "$ACTION" = uninstall ] || continue
      unlink "$link"
    elif [ -e "$link" ] || [ -L "$link" ]; then
      printf 'Пропущено (%s). Чужой файл, каталог или ссылка — %s\n' "$label" "$link" >&2
      continue
    elif [ "$ACTION" = install ]; then
      ln -s "$skill_path" "$link"
    else
      continue
    fi
    count=$((count + 1))
  done
  if [ "$ACTION" = install ]; then
    echo "✓ Linked $count skill(s) into $target_dir ($label)"
  else
    echo "✓ Removed $count skill symlink(s) from $target_dir ($label)"
  fi
}

case "$MODE" in
  codex)
    run_target "Codex CLI / Codex App" "$HOME/.codex/skills"
    ;;
  freehand)
    run_target "Microsoft FreeHand" "$HOME/.freehand/skills"
    ;;
  all)
    run_target "Codex CLI / Codex App" "$HOME/.codex/skills"
    run_target "Microsoft FreeHand" "$HOME/.freehand/skills"
    ;;
esac

if [ "$ACTION" = "install" ]; then
  echo ""
  echo "Откройте новый чат в Codex (\$swift-super-review:swift-review) или FreeHand (/swift-craft / /swift-review / /swift-learn)."
fi
