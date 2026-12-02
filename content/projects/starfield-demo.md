---
title: "Starfield Demo"
date: 2026-11-01
summary: "A pure front-end demo that lives in this repository. It is one HTML file with a canvas animation."
image: /images/projects/starfield.svg
weight: 10
links:
  - label: "Live demo"
    url: /demos/starfield/
  - label: "Source"
    url: https://github.com/Anguliachao/anguliachao.github.io/tree/main/static/demos/starfield
draft: false
---

This demo is plain HTML and JavaScript in `static/demos/starfield/`.
Hugo copies the files in `static/` to the site as they are, so the demo needs no build step.
To add another demo, create `static/demos/<name>/index.html` and add a `links` entry that points to `/demos/<name>/`.
