# Hybrid Studio Pocket Edition 0.7.8

**Think. Create. Don't memorize. Anywhere.**

[Русская версия](README.ru.md) · [Android builds](https://github.com/Rolvod/hybrid-studio-mobile/actions/workflows/android.yml?query=branch%3Ahspe-0.7.8) · [Desktop edition](https://github.com/Rolvod/hybrid-studio)

Use the `hspe-0.7.8` branch. Select a successful Android APK workflow run for that branch and download the `HybridStudio-PE-0.7.8` artifact.

Hybrid Studio: Pocket Edition is a touch-first visual programming environment for Android. Build algorithms with blocks, generate real Python or JavaScript source code, and execute programs directly on your phone. You control the logic; the editor handles syntax.

## Features

- Touch-oriented Blockly workspace with zoom, undo and redo.
- Search for actions by intent, categorized blocks and contextual insertion.
- Python and JavaScript blocks for variables, functions, loops, collections and more.
- On-device execution with an interactive console and text input.
- Syntax-highlighted source preview and Python/JavaScript source export.
- Local autosave and JSON project import/export.
- Compatibility with supported desktop Hybrid Studio project blocks.

## Installation

Open [GitHub Actions](https://github.com/Rolvod/hybrid-studio-mobile/actions/workflows/android.yml?query=branch%3Ahspe-0.7.8), select a successful Android APK build, download its artifact, extract the ZIP and install the APK. Repository access and a GitHub login may be required. These are development builds, not a production-signed release. Different debug signing keys may require uninstalling the previous build; export projects first to avoid losing local data.

## Build from source

Requires Node.js 22, Java 21 and a configured Android SDK. Run these commands in a Linux-compatible shell:

```sh
git switch hspe-0.7.8
npm install
npm run build
npx cap add android
npx cap sync android
cd android
bash gradlew assembleDebug
```

Skip the add command if the Android platform already exists. The APK is generated at android/app/build/outputs/apk/debug/app-debug.apk relative to the repository root. GitHub Actions also builds the APK.

## Architecture and limitations

Blockly and Vite provide the editor; Capacitor packages it for Android. Python runs through bundled Pyodide, JavaScript in a Web Worker. Interactive input uses asynchronous runtime transformations without shared memory. The exported source remains normal Python or JavaScript.

This is not a complete desktop port. Native Python packages, Node.js APIs and some complex interactive-input patterns may not work in the mobile runtime. Desktop project compatibility depends on supported block types.

## Development history

| Version | Milestone |
| --- | --- |
| 0.1 | MOBILE EXPERIMENT |
| 0.2 | MOBILE REDESIGN |
| 0.3 | TOUCH FIRST |
| 0.4 | LIVE EXECUTION |
| 0.4.1 | PYTHON HOTFIX |
| 0.5 | UNIFICATION |
| 0.5.1 | INPUT FIX |
| 0.5.2 | INPUT REWORK |
| 0.5.3 | POLISH |
| 0.5.4 | VISUAL CATALOG |
| 0.5.5 | PREVIEW FIX |
| 0.7.0 | Pocket Context |
| 0.7.8 | English and Kazakh interface options |

## The Hybrid ecosystem

[Hybrid Code Helper](https://github.com/Rolvod/hybrid-code-helper) began as a VS Code extension for intent-based function discovery and custom JSON templates. Hybrid Studio extends that idea into visual programming. Pocket Edition brings it to Android.

Block help pairs a block example with its generated source. HBP extensions use their own translation JSON. The interface supports Russian, English and Kazakh.
