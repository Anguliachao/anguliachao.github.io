---
title: "中文文章示例"
date: 2026-11-20
draft: false
author: "Your Name"
lang: zh
tags: ["中文", "meta"]
summary: "一篇用来检查中文排版的占位文章：字体、标点、中英文混排、公式和代码。"
ShowToc: true
TocOpen: false
comments: true
---

这是一篇占位文章，用来检查中文内容在本站的显示效果。正式发布前可以删除，或者改写成真正的文章。

## 段落与标点

中文段落使用全角标点：逗号、句号、顿号、冒号；还有“引号”和（括号）。一段较长的文字可以看出行距和两端对齐的效果，也能看出标点会不会出现在行首。排版的目标很简单：读起来舒服，不需要读者注意到排版本身。

## 中英文混排

在技术文章里，中文和 English 经常混在一起，例如 Transformer、diffusion model 和 `PyTorch`。数字也一样：这个模型有 12 层，训练了 300 个 epoch，学习率是 3e-4。

## 列表

- 第一项：短句。
- 第二项：带有 **加粗** 和 *强调* 的句子。
- 第三项：带有[链接](https://example.org/)的句子。

## 公式与代码

行内公式 $E = mc^2$ 可以和文字排在同一行。下面是一个块级公式：

$$
\mathcal{L}(\theta) = -\frac{1}{N} \sum_{i=1}^{N} \log p_\theta(x_i)
$$

代码块里的注释也可以是中文：

```python
def greet(name: str) -> str:
    # 返回一句问候语
    return f"你好，{name}！"
```

> 引用块：纸上得来终觉浅，绝知此事要躬行。
