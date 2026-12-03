---
title: "{{ replace .File.ContentBaseName "-" " " | title }}"
date: {{ .Date }}
# After a later change of the post, set lastmod to the date of the change (YYYY-MM-DD). The post then shows "updated <date>".
lastmod: ""
draft: true
author: "{{ site.Params.author }}"
tags: []
# To put the post in a series, give the name of the series. Posts with the same name are one series.
series: ""
summary: ""
ShowToc: true
TocOpen: false
comments: true
cite: true
# For a post in Chinese, set `lang: zh` and add the tag "中文".
lang: ""
---

