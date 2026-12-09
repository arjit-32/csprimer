---
title: Session Management
meta_title: Session Management | CS Primer
description: Understand why stateless HTTP needs a mechanism to remember logged-in users, and what "session" does and does not mean in web development.
series: auth
categories: ["Development"]
draft: false
year: 2025
---

The term "session" in web development is unfortunately overloaded and often causes confusion.

This article is **not** about:

- Browser tabs or windows  
  *(e.g. "Restore previous session" in Chrome)*
- `sessionStorage` or `localStorage` in JavaScript
- Cookies that disappear when the browser closes

Instead, this article is about how a server remembers that a user is authenticated (logged in) across multiple HTTP requests.

![Cookie illustration](https://upload.wikimedia.org/wikipedia/commons/3/33/Cookie.svg)
*Browser cookies carry session identifiers. Image: gnokii at openclipart.org, CC0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cookie.svg).*

---

## Why Do We Need Sessions?

HTTP is stateless by default.

Each request sent from the client to the server is independent and contains no memory of previous requests.

For example:

```text
Request 1 → POST /login
Request 2 → GET /dashboard
```

The second request does not automatically know that the user already logged in during the first request.
After a user successfully authenticates using credentials like email and password, the server needs a reliable way to recognize:
_"This request belongs to an already authenticated user."_

Without this mechanism, the user would need to log in again for every single request.

Session management solves this problem by maintaining authentication state across requests.

This allows users to remain logged in while navigating the application.

There are two broad ways to do it: the server remembers the user (**session-based authentication**, next article) or the client carries a signed proof of identity (**token-based authentication**, covered after that).
