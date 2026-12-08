---
title: Abdul Basit Finder
emoji: 🎙️
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# Finder server

The app's own **Find a recitation**, running on a server, the way the Yanbou Majlis bot works: the clip is sent once,
the search runs on the server with the whole index already loaded, and the answer comes back (recording, start and end
time, ayahs, copies). Same code and same index as the app, so the answers are the same, only faster.

- `POST /find` with the clip as the body → the result cards as JSON.
- `GET /health` → whether it is ready and which index it has loaded.

It loads the live app (`SITE`), and reloads by itself when the recording index is rebuilt.

## Put it online (Hugging Face, free)
1. Make a free account at huggingface.co.
2. New → Space → name it (e.g. `abdulbasit-finder`), SDK **Docker**, hardware **CPU basic (free)**, Public.
3. Upload these four files to the Space: `Dockerfile`, `package.json`, `server.js`, `README.md`.
4. Wait for it to say **Running** (first start takes a few minutes), then open `https://<your-name>-abdulbasit-finder.hf.space/health`.
5. Put that address (without `/health`) in `js/finder.js` → `FINDER_SERVER`.

A free Space sleeps after 48 hours without use; the first search after that wakes it (about a minute), and the app
uses its own finder meanwhile.
