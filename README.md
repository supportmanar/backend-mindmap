# Backend Mindmap

An interactive mindmap that covers backend engineering end to end: languages, frameworks, databases, APIs, protocols, messaging, infrastructure, cloud, DevOps, testing, observability, security and architecture.

## Features
- Pan (drag) and zoom (wheel) SVG mindmap
- Click a node to expand or collapse it and open its detail panel
- Mark topics as learned; progress is saved in your browser (localStorage)
- Search that auto-expands matching branches
- No build step: plain HTML, CSS and JS

## Edit the map
All content lives in `data.js`. A node is a string (leaf), `[name, [children]]`, or `[name, description, [children]]`.

## Deploy
Settings > Pages > Source: GitHub Actions. The workflow in `.github/workflows/pages.yml` publishes on every push to `main`.

## Sources
Based on a Coggle backend-engineering diagram and the phases in `backend-engineering-roadmap` (Spring Boot first, FastAPI next).
