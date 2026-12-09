---
title: Token-Based Authentication (Stateless)
meta_title: Token-Based Authentication in Express | CS Primer
description: Learn how stateless token authentication works, how to issue and verify JWTs in Express, where to store tokens, and why logout and revocation are harder than with sessions.
series: auth
categories: ["Development"]
draft: false
year: 2025
---

In token-based authentication, the server does not store authentication state for each logged-in user.

Instead:

- The server generates a signed token
- The client stores the token
- Future requests include the token
- The server verifies the token on each request

This is why token-based authentication is commonly called **stateless authentication**.

A common token format is a **JWT (JSON Web Token)**.

---

## Basic Flow

```text
User logs in
  → Server verifies credentials
  → Server generates signed token
  → Client stores token
  → Client sends token in future requests
  → Server verifies token signature
```

Unlike session-based systems, the server usually does not need to look up session state from a database or memory store for every request. The token itself contains identity-related information.

---

## Implementing Token Based Session

### Install 

```bash
npm install jsonwebtoken
```

### Generating a Token After Login

```jsx
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

// Read from the environment (long, random, e.g. 32+ random bytes). Never hard-code or commit it.
const JWT_SECRET = process.env.JWT_SECRET;

app.post("/login", async (req, res) => {
  const user = await User.findOne({
    email: req.body.email
  });

  if (!user)
    return res.status(401).send("Invalid credentials");

  const isValid = await bcrypt.compare(
    req.body.password,
    user.password
  );

  if (!isValid)
    return res.status(401).send("Invalid credentials");

  const token = jwt.sign(
    { userId: user._id }, // payload
    JWT_SECRET,           // signing secret
    { expiresIn: "15m" }  // token expiration (keep access tokens short-lived)
  );

  res.json({ token });
});
```

**What Happens Here?**

jwt.sign() creates a digitally signed token.

The token usually contains:

- user identity
- expiration information
- optional roles or permissions

Example payload:
```text
{
  "userId": "42",
  "exp": 1715550000
}
```

The signing secret allows the server to detect whether the token was modified.


### Sending the Token

The client stores the token and sends it with future requests.

Commonly using the Authorization header:

```bash
Authorization: Bearer <token>
```

The Bearer format simply means: _"Whoever possesses this token is treated as authenticated."_

**Where should the client store the token?** This is a real trade-off:

- **`localStorage` / `sessionStorage`**: easy, but readable by any JavaScript on the page, so a single XSS bug lets an attacker steal the token.
- **HttpOnly, Secure, SameSite cookie**: JavaScript cannot read it, so it is safer against token theft. Because the browser then sends it automatically, you must also think about CSRF (SameSite and CSRF tokens).
- **In-memory only (a JS variable)**: safest against persistent theft, but lost on page refresh, so it is usually paired with a refresh token in an HttpOnly cookie (see the JWT Deep Dive).

For browser apps, an HttpOnly cookie is generally the better default. Mobile apps use the platform's secure storage (Keychain / Keystore).


### Verifying Tokens in the Backend

```javascript
function auth(req, res, next) {
  const token =
    req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res
      .status(401)
      .send("Missing token");
  }

  try {
    const data = jwt.verify(
      token,
      JWT_SECRET,
      { algorithms: ["HS256"] } // always pin the allowed algorithm(s)
    );

    req.userId = data.userId;

    next();
  } catch {
    res
      .status(401)
      .send("Invalid or expired token");
  }
}
```

**What jwt.verify() Does**

jwt.verify():

- checks whether the token signature is valid
- ensures the token was signed using the correct secret
- checks expiration time
- returns the decoded payload if valid

If verification fails, the request is rejected.

### Protecting Routes

```javascript
app.get("/dashboard", auth, (req, res) => {
  res.send("Protected route");
});
```

The middleware runs before the route handler and ensures the request is authenticated.


### Logout in Token Systems

Unlike session-based authentication, the server usually does not store tokens.

Because of this, logout works differently.

Typically:

- the client deletes the stored token
- OR the server maintains a token blocklist for revoked tokens

Example:

```javascript
app.post("/logout", (req, res) => {
  // client removes stored token
  res.send("Logged out");
});
```

Note that deleting the token on the client does **not** invalidate it: a copy that was already stolen keeps working until it expires. That is why access tokens must be short-lived, and why a blocklist (which brings back a server-side lookup) is needed when you require instant revocation.
