set -eu
node --check firmware/control.js
build=$(mktemp -d)
trap 'rm -r "$build"' EXIT
for source in tests/*.cpp; do
  c++ -std=c++17 -Wall -Werror -fsanitize=undefined,address -fno-sanitize-recover=undefined -Itests/mock -Ifirmware "$source" -o "$build/test"
  "$build/test" > "$build/result"
  echo "Passed $source"
done
