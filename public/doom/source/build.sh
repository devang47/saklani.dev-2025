#!/bin/bash
# Rebuilds engine.js and engine.wasm next to this folder. Needs Docker and git.
set -e
if [ -z "$IN_DOCKER" ]; then
  here=$(cd "$(dirname "$0")" && pwd); src=$(mktemp -d)
  git clone -q https://github.com/cloudflare/doom-wasm "$src"
  git -C "$src" checkout -q 65e0d3ae2ffa604155eebd96ed40da6567bd08f4
  git -C "$src" apply "$here/engine.patch"
  exec docker run --rm -e IN_DOCKER=1 -v "$src:/src:ro" -v "$here/..:/out" -v "$here:/t:ro" \
    emscripten/emsdk:3.1.64 bash /t/build.sh
fi
cd /src; mkdir -p /tmp/o
cat > /tmp/config.h <<'C'
#define PACKAGE_NAME "Chocolate Doom"
#define PACKAGE_STRING "Chocolate Doom (web)"
#define PACKAGE_TARNAME "chocolate-doom"
#define PACKAGE_VERSION "3.0"
#define PROGRAM_PREFIX "chocolate-"
#define HAVE_DECL_STRCASECMP 1
#define HAVE_DECL_STRNCASECMP 1
#define HAVE_DIRENT_H 1
C
P="-sUSE_SDL=2 -sUSE_SDL_MIXER=2 -sSDL2_MIXER_FORMATS=[] -sUSE_SDL_NET=2"
F="-O3 -w -I/tmp -Isrc -Isrc/doom -Itextscreen -Iopl -Ipcsound $P"
echo 'int main(){return 0;}' > /tmp/t.c; emcc /tmp/t.c $P -o /tmp/t.js # builds the SDL ports once
S=$(ls src/*.c src/doom/*.c opl/*.c pcsound/*.c textscreen/*.c | grep -vE 'src/(icon|z_native|i_videohr_)\.c|/net_sdl|/d_dedicated')
echo $S | tr ' ' '\n' | xargs -P 6 -I{} sh -c 'emcc '"$F"' -c {} -o /tmp/o/$(echo {} | tr / _).o'
emcc -O3 $P /tmp/o/*.o -o /out/engine.js -lwebsocket.js -lidbfs.js \
  -sINITIAL_MEMORY=96MB -sSTACK_SIZE=1MB -sEXIT_RUNTIME=1 -sFORCE_FILESYSTEM=1 -sENVIRONMENT=web \
  -sINVOKE_RUN=0 -sEXPORTED_RUNTIME_METHODS=FS,IDBFS,callMain -sINCOMING_MODULE_JS_API=canvas,print,printErr,onExit,onAbort,onRuntimeInitialized,locateFile,noInitialRun
