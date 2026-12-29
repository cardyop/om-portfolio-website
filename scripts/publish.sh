#!/bin/bash
# Builds the site and puts it online: GitHub Pages serves whatever is in the gh-pages branch.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
touch dist/.nojekyll
tree=$(GIT_INDEX_FILE=$(mktemp -u) bash -c 'git --work-tree=dist add -A -f . && git write-tree')
parent=$(git rev-parse -q --verify refs/remotes/origin/gh-pages || true)
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Publish $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
echo "Online in a minute or two: https://cardyop.github.io/om-portfolio-website/"
