---
title: Session-Based Authentication (Server Stateful)
meta_title: Session-Based Authentication in Express | CS Primer
description: Implement stateful session authentication with express-session, including secure cookie flags, login, session regeneration, protected routes, logout, and production considerations.
series: auth
categories: ["Development"]
draft: false
year: 2025
---


In session-based authentication:

- The **server stores authentication state**
- The **client stores only a session identifier**

This is why it is called a **stateful** authentication system. The server maintains session data internally and uses it to recognize authenticated users.

Usually:

- The server stores session data in memory, Redis, or a database
- The browser stores a session ID inside a cookie

---

## Basic Flow

```text 
User logs in
  → Server verifies credentials
  → Server creates session
  → Session ID is stored in browser cookie
  → Browser sends cookie on future requests
  → Server looks up session using session ID
```

The important detail is that the browser does not store the actual authentication state. It only stores a reference to it.

---

## Setting Up Sessions in Express


```jsx
import session from "express-session";

app.use(session({
  secret: process.env.SESSION_SECRET, // Used to sign the session ID cookie (long, random, never hard-coded)
  resave: false, // Prevents unnecessary session saves
  saveUninitialized: false, // Avoids storing empty sessions
  cookie: {
    httpOnly: true, // Prevents JavaScript from reading the cookie
    secure: process.env.NODE_ENV === "production", // Send only over HTTPS
    sameSite: "lax", // Not sent on cross-site POSTs (CSRF defence in depth)
    maxAge: 1000 * 60 * 60 // 1 hour
  }
}));
```

The default store is `MemoryStore`, which is only for development (see the "What Happens in Real Life" section below). If the app runs behind a reverse proxy or load balancer that terminates HTTPS, also set `app.set("trust proxy", 1)`, otherwise `secure` cookies will not be set.

**What This Does ?**

express-session adds session support to the Express application.

When a request arrives:

- Express checks whether the browser already has a session cookie
- If the session exists, Express loads the session data
- If not, a new session can be created


---

## Login Example

```jsx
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

  // issue a brand-new session ID to prevent session fixation
  req.session.regenerate((err) => {
    if (err) return res.status(500).send("Login failed");

    // store identity in server-side session
    req.session.userId = user._id;

    req.session.save((err) => {
      if (err) return res.status(500).send("Login failed");
      res.send("Logged in");
    });
  });
});
```

After successful login:

- The server creates a **new** session (the old session ID is discarded)
- userId is stored inside the session data
- The browser receives a session ID cookie

Regenerating the session ID at login matters because of **session fixation**: an attacker who can plant a known session ID in a victim's browser before login would otherwise share the victim's authenticated session afterwards. Always regenerate the ID whenever privilege changes (login, and also password change or role change).

### Protecting Routes

```javascript
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res
      .status(401)
      .send("Not authenticated");
  }

  next();
}
```

This middleware checks whether the session contains an authenticated user. If the session is missing or expired, the request is rejected.
Example usage:

```javascript
app.get("/dashboard", requireAuth, (req, res) => {
  res.send("Protected route");
});
```

### Logging Out

```jsx
app.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid"); // default cookie name of express-session
    res.send("Logged out");
  });
});
```

Logout is a `POST` (not a `GET`) so that another site cannot log users out by embedding an image or link.

Logging out destroys the session on the server. After the session is removed:
- the session ID no longer maps to valid session data
- future requests are treated as unauthenticated

---

## What Happens in Real Life

- Small apps often keep sessions in memory. At scale, this doesn’t work because multiple servers need to share session data. Instead, sessions are stored in Redis, Memcached, or a database cluster so all servers can access them.

- Cookies are marked HttpOnly (JavaScript cannot read the session ID, so an XSS bug cannot simply steal it), Secure (HTTPS only), and SameSite=Lax or Strict (the browser does not attach the cookie to most cross-site requests, which blunts CSRF). SameSite is a strong layer but not a complete CSRF defence on its own; state-changing endpoints should also use CSRF tokens or origin checks for sensitive apps. Session IDs are long, random, and regenerated after login to prevent fixation attacks.

- With multiple servers, you need either sticky sessions (user always routed to the same server) or a shared session store (any server can look up the session).

- Millions of sessions can pile up. Systems implement TTL (time-to-live) and automatic cleanup to avoid memory bloat.

- Stateful systems require coordination between servers. This adds complexity compared to stateless JWT-based systems _(coming up soon)_, which don’t need a central store.
