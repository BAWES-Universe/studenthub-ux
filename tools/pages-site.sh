#!/usr/bin/env bash
# Updates the gh-pages branch, which holds the whole preview site:
#   /            latest build of main
#   /pr-<N>/     preview of open pull request N
#
#   tools/pages-site.sh main   <dist-dir>   replace the root with <dist-dir>, keep every pr-<N>/
#   tools/pages-site.sh pr     <N> <dist-dir>
#   tools/pages-site.sh remove <N>
#
# Runs in CI with a token that can push. Never runs pull request code: it only copies built files.
set -euo pipefail

mode="${1:?mode: main | pr | remove}"
work="$(mktemp -d)"
repo_url="${PAGES_REMOTE:-origin}"

if git ls-remote --exit-code --heads "$repo_url" gh-pages >/dev/null 2>&1; then
  git fetch --quiet "$repo_url" gh-pages
  git worktree add --quiet "$work" -B gh-pages FETCH_HEAD
else
  git worktree add --quiet --detach "$work"
  git -C "$work" checkout --quiet --orphan gh-pages
  git -C "$work" rm -rfq . || true
fi

case "$mode" in
  main)
    dist="${2:?dist dir}"
    # Remove everything at the root except the pull request previews and git's own folder.
    find "$work" -mindepth 1 -maxdepth 1 ! -name .git ! -name 'pr-*' -exec rm -rf {} +
    cp -R "$dist"/. "$work"/
    msg="Publish main to the preview site root"
    ;;
  pr)
    n="${2:?pr number}"; dist="${3:?dist dir}"
    [[ "$n" =~ ^[0-9]+$ ]] || { echo "bad pull request number"; exit 2; }
    rm -rf "$work/pr-$n"
    mkdir -p "$work/pr-$n"
    cp -R "$dist"/. "$work/pr-$n"/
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
  git -C "$work" push --quiet "$repo_url" gh-pages:gh-pages
fi

# Hand the assembled site to the caller (used when Pages is served by GitHub Actions).
if [ -n "${SITE_OUT:-}" ]; then
  rm -rf "$SITE_OUT"; mkdir -p "$SITE_OUT"
  (cd "$work" && find . -mindepth 1 -maxdepth 1 ! -name .git -exec cp -R {} "$SITE_OUT"/ \;)
fi
git worktree remove --force "$work"
