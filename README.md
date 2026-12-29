# Last Letter

Two players can share a screen. Online games support two to eight players. The host keeps the game open for the duration of a match.

## Development

Use Node.js 24.24.0. There are no external npm dependencies. Run these commands from the project directory.

    npm ci
    npm run build
    npm test
    npm start

The local preview serves dist on port 8080 unless PORT is set. The health path is /api/health.

## Render Static Site

Use branch main, build command `npm ci && npm run build && npm test`, and publish directory `dist`. No production server or environment secrets are required. If the build environment restricts listening sockets, run tests locally and use `npm ci && npm run build` on Render.

Edit site/index.html, rebuild, test, commit and push to main. Check the Render dashboard for automatic deployment status.

## Data and networking

Room connections use the public PeerJS signaling service and WebRTC. Network restrictions may prevent a connection. Pictures are fetched from external providers, with illustrated cards as a fallback. Recent history and avatar choices are stored in the browser.

The game lists data sources by category. Third-party data and media remain subject to their respective terms. See the included PeerJS and Rubik license files.
