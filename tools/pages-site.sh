#!/usr/bin/env bash
# Updates the gh-pages branch, which holds the whole preview site.
# Each published slot is replaced as one folder: the flows app and its nested storybook/.
#   /                 latest main app, with /storybook/ from the same revision
#   /pr-<N>/          pull request N app, with /pr-<N>/storybook/ from the same revision
#
#   tools/pages-site.sh main   <flows-dist> <storybook-dist>
#   tools/pages-site.sh pr     <N> <flows-dist> <storybook-dist>
#   tools/pages-site.sh remove <N>
#
# PREVIEW_SHA, when set, is written into the slot and into storybook/ so both halves
# name the same revision. PAGES_SKIP_PUSH=1 assembles the branch and skips the push.
# Runs in CI with a token that can push. Never runs pull request code: it only copies built files.
set -euo pipefail

mode="${1:?mode: main | pr | remove}"
work="$(mktemp -d)"
repo_url="${PAGES_REMOTE:-origin}"
revision="${PREVIEW_SHA:-}"

cleanup() {
  if [ -n "${work:-}" ] && [ -d "$work" ]; then
    git worktree remove --force "$work" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

if git ls-remote --exit-code --heads "$repo_url" gh-pages >/dev/null 2>&1; then
  git fetch --quiet "$repo_url" gh-pages
  git worktree add --quiet "$work" -B gh-pages FETCH_HEAD
else
  git worktree add --quiet --detach "$work"
  git -C "$work" checkout --quiet --orphan gh-pages
  git -C "$work" rm -rfq . || true
fi

# Build one slot in a temporary directory, then swap that directory in.
# The app and storybook/ are copied together, so one half cannot replace the other.
assemble_slot() {
  local stage="$1" dist="$2" storybook="$3"
  mkdir -p "$stage"
  cp -R "$dist"/. "$stage"/
  rm -rf "$stage/storybook"
  mkdir -p "$stage/storybook"
  cp -R "$storybook"/. "$stage/storybook"/
  if [ -f "$stage/preview-provenance.txt" ] && [ -f "$stage/storybook/preview-provenance.txt" ]; then
    cmp "$stage/preview-provenance.txt" "$stage/storybook/preview-provenance.txt"
  fi
  if [ -n "$revision" ]; then
    printf '%s\n' "$revision" > "$stage/preview-revision.txt"
    cp "$stage/preview-revision.txt" "$stage/storybook/preview-revision.txt"
    if [ -f "$stage/preview-provenance.txt" ]; then
      grep -qx "build=${revision}" "$stage/preview-provenance.txt"
      cp "$stage/preview-provenance.txt" "$stage/storybook/preview-provenance.txt"
    fi
  fi
}

replace_dir() {
  local dest="$1" stage="$2"
  rm -rf "$dest"
  mkdir -p "$(dirname "$dest")"
  mv "$stage" "$dest"
}

case "$mode" in
  main)
    dist="${2:?flows dist dir}"
    storybook="${3:?storybook dist dir}"
    stage="$(mktemp -d)"
    assemble_slot "$stage" "$dist" "$storybook"
    # Replace only the main slot. pr-* folders stay where they are.
    find "$work" -mindepth 1 -maxdepth 1 ! -name .git ! -name 'pr-*' -exec rm -rf {} +
    cp -R "$stage"/. "$work"/
    rm -rf "$stage"
    msg="Publish main to the preview site root and Storybook"
    ;;
  pr)
    n="${2:?pr number}"; dist="${3:?flows dist dir}"; storybook="${4:?storybook dist dir}"
    [[ "$n" =~ ^[0-9]+$ ]] || { echo "bad pull request number"; exit 2; }
    stage="$(mktemp -d)"
    assemble_slot "$stage" "$dist" "$storybook"
    replace_dir "$work/pr-$n" "$stage"
    msg="Publish preview for pull request #$n"
    ;;
  remove)
    n="${2:?pr number}"
    [[ "$n" =~ ^[0-9]+$ ]] || { echo "bad pull request number"; exit 2; }
    rm -rf "$work/pr-$n"
    msg="Remove preview for pull request #$n"
    ;;
  *) echo "unknown mode $mode"; exit 2 ;;
esac

touch "$work/.nojekyll"
git -C "$work" add -A
if git -C "$work" diff --cached --quiet; then
  echo "No change on gh-pages."
else
  git -C "$work" -c user.name="studenthub-ux previews" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit --quiet -m "$msg"
  if [ "${PAGES_SKIP_PUSH:-}" = "1" ]; then
    echo "Skipping push (PAGES_SKIP_PUSH=1)."
  else
    git -C "$work" push --quiet "$repo_url" gh-pages:gh-pages
  fi
fi

# Hand the assembled site to the caller (used when Pages is served by GitHub Actions).
if [ -n "${SITE_OUT:-}" ]; then
  rm -rf "$SITE_OUT"; mkdir -p "$SITE_OUT"
  (cd "$work" && find . -mindepth 1 -maxdepth 1 ! -name .git -exec cp -R {} "$SITE_OUT"/ \;)
fi
git worktree remove --force "$work"
work=""
