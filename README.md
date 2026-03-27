# VidMetrics

VidMetrics is a frontend-only React app for analyzing the public performance of any YouTube channel. A user pastes a channel URL, handle, or channel ID, and the app fetches live public data through the YouTube Data API to highlight which recent videos are performing best.

## What The App Does

- Accepts a YouTube channel URL, `@handle`, or channel ID
- Fetches live public channel and video data directly from the browser
- Ranks recent videos using views/day, engagement, recency, and total views
- Shows channel summary, KPI cards, charts, and a sortable/filterable video list
- Supports recent searches, watchlist channels, dark mode, CSV export, and shareable URL state
- Stores user-specific preferences only in `localStorage`

## Why It Is Frontend-Only

This project intentionally avoids backend infrastructure.

- No backend
- No database
- No auth
- No server-side API proxy

The YouTube Data API key is entered by the user in the UI and stored only in browser `localStorage`. All requests are made client-side.

## Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS v4
- Recharts
- Lucide React

## Features

- Clean first-load experience with a focused hero and input
- Optional YouTube API key management in-app
- Live channel analysis with responsive loading and error states
- Channel overview with subscribers, lifetime views, and video count
- KPI cards for recent performance
- Responsive charts for views and engagement momentum
- Filter and sort controls for recent videos
- Desktop table view and mobile card view
- CSV export for the current filtered dataset
- Recent searches and watchlist
- Dark mode toggle
- Help dialog for metrics and product guidance
- Shareable URL state for channel, filters, sort, and view mode

## How Analysis Works

VidMetrics uses a simple weighted performance score to surface strong recent videos:

- `40%` views per day
- `25%` engagement rate
- `20%` recency
- `15%` total views

Metric definitions:

- Views/day = total views divided by days since publish
- Engagement rate = `(likes + comments) / views`

Trend badges are derived from score, recency, and relative velocity:

- `Breakout`
- `Rising`
- `Strong`
- `Evergreen`
- `Slow`

## Public Data Notes

- The app uses the YouTube Data API directly from the browser
- Public metric availability can vary by channel or video
- Some videos may hide likes or comments
- API quota limits and key issues can block requests

## LocalStorage

VidMetrics persists the following locally in the browser:

- YouTube API key
- Recent searched channels
- Favorite/watchlist channels
- Last selected sort option
- Last selected filters
- Dark mode preference
- Last selected view mode
- Last opened analysis

## Local Development

### Requirements

- Node.js 20+ recommended

### Run locally

```bash
npm install
npm run dev
```

### Production build

```bash
npm run build
```

## Deployment

This project builds to static assets and can be deployed on any hosting setup that serves the `dist` directory.

Recommended production settings:

- Build command: `npm run build`
- Output directory: `dist`

Generic deployment flow:

1. Install dependencies with `npm install`
2. Build the app with `npm run build`
3. Serve the contents of `dist` from your preferred hosting environment

No environment variables are required for the app itself. Users provide their own API key in the UI.

## Architecture Notes

The codebase stays intentionally lightweight:

- App-level React state for page flow and persistence
- Small utility modules for formatting, scoring, storage, and YouTube API access
- Reusable UI components for charts, KPI cards, video results, help dialog, and channel avatars
- Lazy-loaded charts to keep the initial bundle smaller

## Tradeoffs

- API keys are client-side only because the app is intentionally frontend-only
- Channel resolution is best-effort for multiple YouTube URL formats
- Live API availability depends on public data and quota
- The app favors a clean single-page workflow over deeper routing or multi-screen flows

## Future Improvements

- Richer comparison views across multiple channels
- Smarter saved views and sharable presets
- Better channel URL resolution for edge-case custom URLs
- Cached live results with expiration metadata
- More benchmarking and competitive trend overlays
