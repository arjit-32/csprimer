---
title: Cookie Security, CSRF and XSS
meta_title: Cookie Security, CSRF and XSS | CS Primer
description: Learn what HttpOnly, Secure and SameSite cookie flags protect against, how CSRF and XSS attacks work, and how to defend session and token authentication.
series: auth
categories: ["Development"]
draft: false
year: 2025
---

Sessions and tokens both end up as a credential that the browser holds. Two classic attacks target exactly that: **XSS** (stealing or abusing the credential through injected script) and **CSRF** (making the browser send the credential on a request the user never intended).

![Cookie illustration](https://upload.wikimedia.org/wikipedia/commons/3/33/Cookie.svg)
*Browser cookies carry session identifiers. Image: gnokii at openclipart.org, CC0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cookie.svg).*

---

## XSS (Cross-Site Scripting)

XSS happens when an attacker gets their JavaScript to run on **your** page, usually because user input was rendered without escaping.

Consequences for auth:

- If your token is in `localStorage`, the script can read it and send it to the attacker.
- If your session ID is in an `HttpOnly` cookie, the script **cannot read it**, but it can still make requests from the victim's browser, and the cookie is attached automatically.

So `HttpOnly` limits the damage, but it does not fix XSS. The real defences are escaping output (modern frameworks do this by default), a Content-Security-Policy (Helmet sets a baseline), and never injecting untrusted HTML.

---

## Cookie Flags

| Flag | What it does |
| --- | --- |
| `HttpOnly` | JavaScript (`document.cookie`) cannot read the cookie |
| `Secure` | Cookie is only sent over HTTPS |
| `SameSite=Lax` | Not sent on cross-site subrequests or cross-site POSTs; still sent when the user navigates to your site by clicking a link. Default in modern browsers. |
| `SameSite=Strict` | Never sent on cross-site requests, even link clicks (users arriving from another site appear logged out on the first load) |
| `SameSite=None; Secure` | Sent everywhere. Needed only for deliberate cross-site use, and it removes the CSRF protection |
| `Path`, `Domain`, `Max-Age` | Scope and lifetime; avoid broad `Domain` values, because every subdomain then receives the cookie |

```javascript
res.cookie("session", sessionId, {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  maxAge: 60 * 60 * 1000,
});
```

---

## CSRF (Cross-Site Request Forgery)

Browsers attach cookies automatically. If you are logged in to `bank.com` and visit `evil.com`, a hidden form on `evil.com` can submit a POST to `bank.com/transfer`, and your session cookie goes along for the ride.

```html
<!-- on evil.com -->
<form action="https://bank.com/transfer" method="POST">
  <input name="to" value="attacker" />
  <input name="amount" value="1000" />
</form>
<script>document.forms[0].submit()</script>
```

The server sees a valid session and cannot tell the request was not intended by the user.

### Defences

1. **`SameSite=Lax` or `Strict` cookies.** The browser will not attach the cookie to the forged cross-site POST. This is the strongest single layer, but it is not complete (it does not protect against requests from sibling subdomains, and older browsers may ignore it).
2. **CSRF tokens.** The server gives each session a random token and requires it in a header or hidden field on every state-changing request. An attacker's page cannot read it. (The old `csurf` package is deprecated; use a maintained alternative or your framework's built-in protection.)
3. **Check the `Origin` / `Referer` header** on state-changing requests and reject unexpected origins.
4. **Never change state on `GET`.** Links and images fire GET requests without any user intent.

### Do bearer tokens have CSRF problems?

If the token is sent manually in an `Authorization: Bearer ...` header (JavaScript reads it from memory or storage and attaches it), the browser does not add it automatically, so classic CSRF does not apply. The price is that the token has to live somewhere JavaScript can read, which brings XSS exposure back. A token stored in a cookie is just a cookie: it needs the same CSRF defences as a session.

---

## Summary: Where Should the Credential Live?

| Approach | XSS risk | CSRF risk |
| --- | --- | --- |
| Session ID in `HttpOnly; Secure; SameSite` cookie | Cannot be stolen, but can be abused during the attack | Mitigated by SameSite (plus CSRF tokens for sensitive apps) |
| JWT in `localStorage` | Can be stolen | None (not sent automatically) |
| Access token in memory + refresh token in `HttpOnly` cookie | Short-lived exposure only | Refresh endpoint needs SameSite/CSRF protection |

For browser apps, an `HttpOnly` cookie with `SameSite` is the most commonly recommended default.
