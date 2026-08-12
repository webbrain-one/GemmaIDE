

# GemmaIDE

GemmaIDE is an open-source, offline-first desktop IDE built with Electron. It includes a local CodeMirror editor and a built-in AI assistant powered by Gemma 4 through a locally running Ollama instance.

## Features

- Electron desktop app with secure preload bridge and IPC
- CodeMirror 6 editor with language support for JavaScript, Python, HTML, CSS, and PHP
- VS Code/Cursor-inspired UI:
  - Activity bar
  - Explorer with collapsible folder tree
  - Editor tabs
  - Resizable panes
- Local AI chat sidebar with streaming responses from `gemma4`
- Optional "Include Editor Code" context injection for AI prompts
- Fully local/offline runtime after dependencies and model are installed

## Tech Stack

- Electron
- Node.js
- HTML, CSS, Vanilla JavaScript
- CodeMirror 6
- Ollama local REST API (`http://localhost:11434`)

## Requirements

- Node.js 18+ (recommended: latest LTS)
- npm
- Ollama installed locally
- Gemma 4 model downloaded in Ollama (`gemma4`)

## Quick Start

```bash
npm install
npm start
```

For debugging with inspect flags and DevTools:
```bash
npm run dev
```

## Ollama Local Setup (Offline)

```bash
ollama serve
ollama pull gemma4
ollama run gemma4
```

After the model is downloaded, GemmaIDE can run fully locally without cloud dependencies.

## Project Structure

```text
GemmaIDE/
├── main.js
├── preload.js
├── renderer/
│   ├── index.html
│   ├── style.css
│   ├── editor.js
│   ├── explorer.js
│   ├── chat.js
│   └── splitter.js
└── assets/
    └── icon.png
```

## Contributing

Contributions are welcome. Please read `CONTRIBUTING.md` before opening a pull request.

## License

This project is licensed under the MIT License. See `LICENSE`.
