---
title: "{{ replace .File.ContentBaseName "-" " " | title }}"
date: {{ .Date }}
draft: true
author: "{{ site.Params.author }}"
tags: []
summary: ""
ShowToc: true
TocOpen: false
comments: true
cite: true
# For a post in Chinese, set `lang: zh` and add the tag "中文".
lang: ""
---

