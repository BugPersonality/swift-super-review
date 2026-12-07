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

install_into() {
  local label="$1"
  local target_dir="$2"
  local count=0
  mkdir -p "$target_dir"
  for skill_path in "$SKILLS_DIR"/*; do
    [ -d "$skill_path" ] || continue
    local name
    name="$(basename "$skill_path")"
    ln -sfn "$skill_path" "$target_dir/$name"
    count=$((count + 1))
  done
  echo "✓ Linked $count skill(s) into $target_dir ($label)"
}

uninstall_from() {
  local label="$1"
  local target_dir="$2"
  local count=0
  if [ ! -d "$target_dir" ]; then
    echo "- Skipped $target_dir ($label: directory does not exist)"
    return
  fi
  for skill_path in "$SKILLS_DIR"/*; do
    [ -d "$skill_path" ] || continue
    local name
    name="$(basename "$skill_path")"
    if [ -L "$target_dir/$name" ]; then
      rm -f "$target_dir/$name"
      count=$((count + 1))
    fi
  done
  echo "✓ Removed $count skill symlink(s) from $target_dir ($label)"
}

run_target() {
  local label="$1"
  local target_dir="$2"
  if [ "$ACTION" = "install" ]; then
    install_into "$label" "$target_dir"
  else
    uninstall_from "$label" "$target_dir"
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
  echo "Done. Open a new Codex (\$swift-craft / \$swift-review / \$swift-learn) or FreeHand (/swift-craft / /swift-review / /swift-learn) session."
fi
