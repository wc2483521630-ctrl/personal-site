# Chen Wang · Personal website

Independent multilingual GitHub Pages site. The home page is `index.html`; other pages are named by language and section. All pages use the shared `site.css`. The Jekyll permalinks near the top of each file are the public URLs.

## Post an entry

Add a file called `_posts/YYYY-MM-DD-slug.md` (on GitHub, the path can be typed when creating a file). Use the following front matter and then write the body in Markdown:

```yaml
---
title: A note on a book
description: One or two lines for the index.
categories: [reading]
site_language: en
---
```

Use `reading`, `travel`, or `notes` and `en` or `zh`. Commit to `main`; GitHub Pages rebuilds automatically. Keep entries in different languages on distinct slugs.
