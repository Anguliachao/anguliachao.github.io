---
title: "Markdown and Math Showcase"
date: 2026-11-12
lastmod: 2026-12-03
draft: false
author: "Your Name"
tags: ["markdown", "math", "code"]
series: "Writing on this site"
summary: "A placeholder post that shows the elements a post can contain: headings, lists, tables, code, math, images, and footnotes."
ShowToc: true
TocOpen: false
comments: true
---

This placeholder post shows the elements that a blog post on this site can contain.
Copy the parts that you need into your own posts.

## Headings

Use `##` for the main sections of a post. The post title is the only first-level heading.
The table of contents at the top of the post lists all headings.

### Third-level heading

Use a third-level heading for a part of a section.

#### Fourth-level heading

Use a fourth-level heading only when a part needs its own subdivisions.

## Text

### Paragraphs and emphasis

A paragraph is one or more lines of text. A blank line starts a new paragraph.
Text can be *italic*, **bold**, or ~~struck through~~. A [link](https://gohugo.io/) points to another page.

### Blockquotes

A blockquote shows text from another source.

> Simplicity is prerequisite for reliability.
>
> — Edsger W. Dijkstra

A blockquote can contain **Markdown**, and a claim can carry a footnote.[^1]

## Lists

### Ordered list

1. Collect the data.
2. Train the model.
3. Evaluate the result.

### Unordered list

- Attention
- Convolution
- Recurrence

### Nested list

- Supervised learning
  - Classification
  - Regression
- Unsupervised learning
  - Clustering
    1. Choose the number of clusters.
    2. Assign each point to the nearest centre.
  - Dimensionality reduction

## Tables

A table can align the text in each column.

| Model  | Parameters | Accuracy |
| :----- | ---------: | :------: |
| Small  |       12 M |  91.2 %  |
| Base   |       86 M |  94.7 %  |
| Large  |      307 M |  95.9 %  |

## Code

### Inline code

Inline code looks like this: `pip install numpy`.

### Code blocks

A fenced code block with a language name gets syntax highlighting.

```python
import numpy as np


def softmax(x: np.ndarray) -> np.ndarray:
    """Return the softmax of each row of x."""
    z = x - x.max(axis=-1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=-1, keepdims=True)
```

A code block can show line numbers and highlight selected lines.

```go {linenos=true,hl_lines=[8,9]}
package main

import "fmt"

func main() {
	total := 0
	for i := 1; i <= 10; i++ {
		// The highlighted lines add the numbers from 1 to 10.
		total += i
	}
	fmt.Println(total)
}
```

A code block without a language name stays plain.

```
$ hugo server
Web Server is available at http://localhost:1313/
```

## Math

Hugo renders the math at build time with KaTeX. The browser needs no JavaScript for it.

### Inline math

Put inline math between single dollar signs. For example, the softmax of a vector $z \in \mathbb{R}^K$ has the components $\sigma(z)_i = e^{z_i} / \sum_{j=1}^{K} e^{z_j}$.

### Block math

Put block math between double dollar signs.

$$
\varphi = 1 + \frac{1}{1 + \frac{1}{1 + \frac{1}{1 + \cdots}}} = \frac{1 + \sqrt{5}}{2}
$$

### Aligned equations

Use the `aligned` environment for an equation that has more than one line.

$$
\begin{aligned}
\mathrm{KL}(p \,\|\, q) &= \sum_{x} p(x) \log \frac{p(x)}{q(x)} \\
&= \sum_{x} p(x) \log p(x) - \sum_{x} p(x) \log q(x) \\
&= H(p, q) - H(p)
\end{aligned}
$$

## Images

An image has an alternative text and an optional caption.

![Line chart with two placeholder curves](/images/blog/placeholder-figure.svg "Figure 1. A placeholder chart with two curves.")

## Diagrams

A code block with the language `mermaid` becomes a diagram. The browser draws it with the Mermaid library.

```mermaid
flowchart LR
    A[Low-resolution views] --> B[Feature extraction]
    B --> C[Angular and spatial fusion]
    C --> D[Upsampling]
    D --> E[High-resolution views]
```

## Footnotes

The footnote text can be anywhere in the file. Hugo collects all footnotes at the end of the post.

[^1]: This is the footnote text. It can contain `code` and [links](https://www.markdownguide.org/).

---

Adapted from the PaperMod example site (MIT License).
