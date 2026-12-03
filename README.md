# SKYBREAK — The Last Island

A browser-based 3D floating-island exploration arena. The first playable prototype focuses on movement, traversal, collecting energy, and a small peer-to-peer room experiment.

## Play locally

The game uses browser ES modules and CDN-hosted Three.js / PeerJS. Serve the repository from a local web server (opening `index.html` directly may block modules):

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Controls

- **WASD / arrow keys:** move
- **Mouse drag:** rotate the camera
- **Space:** jump
- **Shift:** short dash
- **Touch controls:** shown on smaller screens

## Online room prototype

Select **Create a room** and share the displayed PeerJS room ID with a friend. They can enter it under **Join**. This is an experimental peer-to-peer demo, not a production multiplayer service: peers need compatible browser/network access, and there is no authoritative game server, matchmaking, persistence, or anti-cheat yet.

## First build: 10 upgrades

1. Three-dimensional third-person world and camera.
2. Procedurally assembled floating-island map.
3. Player character with a custom sci-fi look.
4. Keyboard movement and mouse camera controls.
5. Jump physics and a rechargeable dash.
6. Collectible energy shards and score HUD.
7. Shrinking safe-zone ring and countdown.
8. Portal gates for fast island traversal.
9. Peer-to-peer room creation, joining, and remote player sync.
10. Responsive touch controls plus automated logic tests and GitHub Actions checks.

## Development

```bash
npm test
npm run check
```

Three.js and PeerJS are loaded from public CDNs at runtime. The first version is a prototype; visual polish, a dedicated authoritative multiplayer server, matchmaking, persistent accounts, and production deployment are future milestones.
