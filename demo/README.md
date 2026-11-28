# Demo screenshots

Live UI captures for Project 23 (Mesh · SFU · Results Dashboard).

## Folder

All images: `demo/screenshots/`

## Cases covered (28)

### Mesh Call (`http://127.0.0.1:5173`)

| File | Case |
|------|------|
| `01-mesh-splash.png` | Splash / loading |
| `02-mesh-idle-join-form-obsidian.png` | Idle join form · Obsidian Glass |
| `03-mesh-idle-join-form-blue-steel.png` | Idle join form · Blue Steel |
| `04-mesh-connected-solo-audio.png` | Connected · 1 peer · audio |
| `05/06-mesh-connected-2peers-audio-*.png` | Connected · 2 peers · audio (both sides) |
| `07-mesh-connected-3peers-audio.png` | Connected · 3 peers · audio |
| `08-mesh-connected-2peers-video.png` | Connected · 2 peers · video |
| `09-mesh-connected-2peers-video-blue-steel.png` | Same · Blue Steel theme |
| `10-mesh-form-filled-before-join.png` | Manual form filled |
| `11-mesh-after-manual-join.png` | After Join |
| `12-mesh-after-leave-idle.png` | After Leave → idle |

### SFU Call (`http://127.0.0.1:5174`)

| File | Case |
|------|------|
| `13-sfu-splash.png` | Splash |
| `14/15-sfu-idle-join-form-*.png` | Idle · both themes |
| `16-sfu-connected-solo-audio.png` | Solo connected |
| `17/18-sfu-connected-2peers-audio*.png` | 2 peers · audio |
| `19-sfu-connected-3peers-audio.png` | 3 peers · audio |
| `20-sfu-connected-2peers-video.png` | 2 peers · video |
| `21–23-sfu-*-join/leave*.png` | Manual join + leave |

### Results Dashboard (`http://127.0.0.1:5181`)

| File | Case |
|------|------|
| `24-dashboard-overview.png` | Overview tab |
| `25-dashboard-compare.png` | Compare N |
| `26-dashboard-run-detail.png` | Run detail |
| `27-dashboard-overview-filter-mesh.png` | Filter mode=mesh |
| `28-dashboard-overview-filter-sfu.png` | Filter mode=sfu |

## Re-capture

```bash
# terminals: mesh, mesh:client, sfu, sfu:client, livekit, dashboard, dashboard:client
npm run mesh & npm run mesh:client &
npm run sfu & npm run sfu:client &
npm run livekit &
npm run dashboard & npm run dashboard:client &

node demo/capture-demo-screenshots.mjs
```
