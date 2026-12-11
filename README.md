# Streak 1.0.0

A local-first productivity tracker built with React, TypeScript, and Vite. Version 1.0 gives you a focus timer, daily tasks, progress tracking, and a seven-day analytics view. It runs without an account, API key, or internet connection for app features.

## Features

- Focus timer that keeps accurate time through a refresh or browser restart.
- Add, complete, and remove daily tasks.
- Set a daily focus target and track progress.
- Review a seven-day focus chart and recent saved sessions.
- Download a JSON backup or clear local app data.
- Responsive layout for desktop and mobile.
- Local browser storage; no account or cloud sync.

The Streak AI panel is a preview for a future version. It does not send data to an AI service in v1.0.

## Run locally

Requirements: Node.js 20.19+ or 22.12+, and npm.

1. Open this project folder in a terminal.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the app:

   ```bash
   npm run dev
   ```

4. Open the local address Vite prints, usually `http://localhost:5173`.

To make a production build, run `npm run build`. The output is written to `dist/`.

## Data and privacy

Tasks, focus sessions, and settings are stored in your browser on this device. Clearing the browser's site data removes them. Use Settings → Download backup to save a copy.

## Project files

- `src/main.tsx` starts the React app.
- `src/App.tsx` contains the screens, timer, and app behavior.
- `src/styles.css` contains the visual design and responsive layout.
- `package.json` lists the dependencies and commands.

## Roadmap

- Add the AI coach through a protected backend in a later release.
- Add optional accounts and cloud sync.
