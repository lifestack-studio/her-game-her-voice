#!/bin/sh
# Apply patches/<pkg>@<version>.patch to node_modules after `npm ci`.
#
# Why: these patches are declared in package.json "patchedDependencies", which
# bun (Lovable's editor) applies but npm (the Docker build) ignores. Without
# this step the Docker image silently ships unpatched packages.
#
# Fails the build loudly if a patch targets a version that is not installed
# (e.g. Lovable bumped the package): regenerate the patch for the new version
# rather than letting the fix silently drop out. See DEPLOY.md.
set -eu

PATCH_DIR="${1:-patches}"
[ -d "$PATCH_DIR" ] || { echo "apply-patches: no $PATCH_DIR/, nothing to do"; exit 0; }

found=0
for file in "$PATCH_DIR"/*.patch; do
  [ -e "$file" ] || continue
  found=1
  # "@tanstack%2Frouter-generator@1.167.40.patch" -> pkg + version
  spec=$(basename "$file" .patch | sed 's/%2F/\//g')
  pkg=${spec%@*}
  want=${spec##*@}
  dir="node_modules/$pkg"

  if [ ! -f "$dir/package.json" ]; then
    echo "apply-patches: ERROR $pkg is not installed but $file exists" >&2
    exit 1
  fi
  have=$(node -p "require('./$dir/package.json').version")
  if [ "$have" != "$want" ]; then
    echo "apply-patches: ERROR $file targets $pkg@$want but $have is installed." >&2
    echo "  Regenerate the patch for $have and update package.json patchedDependencies." >&2
    exit 1
  fi

  patch -p1 --forward --batch -d "$dir" < "$file"
  echo "apply-patches: applied $file to $pkg@$have"
done

[ "$found" = 1 ] || echo "apply-patches: no patches found"
