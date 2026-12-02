---
title: "Externally Hosted Demo"
date: 2026-10-01
summary: "A demo that runs on another server. The detail page shows it in an iframe and links to it."
image: /images/projects/external-demo.svg
weight: 20
links:
  - label: "Open demo"
    url: https://www.openstreetmap.org/#map=16/51.4779/-0.0015
  - label: "Paper"
    url: https://example.org/
embed: "https://www.openstreetmap.org/export/embed.html?bbox=-0.0125%2C51.4729%2C0.0095%2C51.4829&layer=mapnik"
draft: false
---

This placeholder embeds an OpenStreetMap view to show the layout.
To embed a demo that another server hosts, set `embed` in the front matter to its URL.
The other server must permit framing; if it does not, remove `embed` and add a `links` entry that points to the demo.
