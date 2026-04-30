# Contributing to GemmaIDE

Thanks for your interest in contributing.

## Development Setup

1. Fork the repository
2. Clone your fork
3. Install dependencies
   ```bash
   npm install
   ```
4. Start the app
   ```bash
   npm start
   ```

## Branching

- Create a feature branch from `main`
- Keep PRs focused and small when possible
- Use clear commit messages

## Pull Requests

- Describe what changed and why
- Include screenshots or short recordings for UI changes
- Mention how you tested the change locally
- Link related issues when applicable

## Coding Guidelines

- Keep code readable and consistent with existing style
- Avoid introducing network dependencies for core IDE workflows
- Preserve secure Electron defaults (`contextIsolation: true`, `nodeIntegration: false`)

## Reporting Bugs

Please open an issue and include:

- OS version
- Node/Electron version
- Steps to reproduce
- Expected vs actual behavior
- Logs/screenshots if available
