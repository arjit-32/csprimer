---
title: OAuth 2.0 & OpenID Connect
meta_title: OAuth 2.0 & OpenID Connect | CS Primer
description: Understand what OAuth 2.0 does (delegated authorization), what it does not do (authentication), and how OpenID Connect adds an ID token for "Login with Google" style sign-in.
series: auth
categories: ["Development"]
draft: false
year: 2025
---


OAuth is everywhere - “Login with Google”, “Login with GitHub”, mobile app permissions, third-party integrations.

But many developers misunderstand what OAuth actually does.

This article explains **exactly what OAuth does**, **what it does *not*** do, and **how OpenID Connect adds authentication**.

![OAuth logo](https://upload.wikimedia.org/wikipedia/commons/d/d2/Oauth_logo.svg)
*The OAuth logo. Image: Chris Messina, CC BY-SA 3.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Oauth_logo.svg).*

---

## Why OAuth Exists

OAuth was originally designed to solve one problem:

> Users should not have to share their credentials with third-party applications.

Example:

A calendar app wants to access your Google Calendar. Without OAuth, you'd have to give your Google password to the calendar app, which is dangerous because the calendar app can misuse your password (duhh..).

OAuth solves this using **delegated authorization**. 

The user authenticates directly with Google and grants limited permissions to the third-party app. The app never sees the user's password.

OAuth allows:
- delegated access
- limited permissions through scopes
- revocable access
- secure third-party integrations

_Note - OAuth is authorization, not authentication._

*OAuth 2.0 defines several "grant types" (flows). Today the Authorization Code flow (with PKCE) is the recommended one for browser, mobile and server apps; the older Implicit flow, which returned tokens directly in the redirect URL, is deprecated and removed in the upcoming OAuth 2.1, as is the Resource Owner Password flow. Other grants still in use are Client Credentials (machine-to-machine) and Device Code (TVs, CLIs).*

---

## The Four Roles in OAuth 2.0

Understanding these roles is important because most OAuth flows are built around them.

| Role | Meaning |
| --- | --- |
| **Resource Owner** | The user (the person with the data) |
| **Client** | The app requesting access (your app) |
| **Authorization Server** | Google/GitHub login system |
| **Resource Server** | API that holds user data (Calendar API, GitHub API) |


Example with Google Calendar:

| Role | Example |
|---|---|
| Resource Owner | User |
| Client | Calendar app |
| Authorization Server | Google Login |
| Resource Server | Google Calendar API |


---

## OAuth Is Authorization, Not Authentication

This is the most important concept in OAuth.  OAuth provides **access tokens**.

An access token only means:

> "The user granted permission to access certain resources."

It does not automatically mean:

- who the user is
- whether the user logged in successfully
- what identity the application should trust

OAuth is fundamentally about **permissions**, not identity. That is why OAuth alone is not a login system.

---

## OpenID Connect (OIDC)

OpenID Connect (OIDC) is an authentication layer built on top of OAuth 2.0. OIDC adds one important thing:

> An **ID Token**

The ID token is usually a JWT that contains identity information about the authenticated user.

Example payload:

```json
{
  "iss": "https://accounts.google.com",
  "sub": "109238409123840912384", // unique user ID
  "email": "user@gmail.com",
  "email_verified": true,
  "iat": 1680000000,
  "exp": 1680003600
}

```

The ID token acts as proof that:

- the user authenticated successfully
- the identity provider verified the user
- the token was issued by the provider

---

## OAuth vs OIDC

| Technology                | Purpose                              |
| ------------------------- | ------------------------------------ |
| **OAuth 2.0**             | Delegated authorization              |
| **OpenID Connect (OIDC)** | Authentication layer on top of OAuth |
| **Social Login**          | OAuth + OIDC packaged as login       |


---

**Authorization Code Flow (Used for Web Apps)**

This is the main flow used for Google login.

**Step-by-step flow diagram (described)**

![image.png](attachment:ec56ec06-0273-4dbd-a1ad-f7dccd97e659:image.png)

```
[Your App] → redirect user → [Google Login Page]
      The user logs in & consents

[Google] → returns Authorization Code → [Your Backend]
      Backend exchanges code for tokens

[Your Backend] ← Access Token + ID Token + (optional) Refresh Token
      Backend verifies ID Token (JWT)

Backend establishes session/JWT in your system

```

Let’s break it down:

---

**Step 1: Redirect User to Provider**

Your backend generates a URL like:

```
https://accounts.google.com/o/oauth2/v2/auth
?client_id=...
&redirect_uri=...
&response_type=code
&scope=openid email profile
&state=RANDOM_VALUE
&nonce=RANDOM_VALUE
&code_challenge=...
&code_challenge_method=S256
```

Important:

- `response_type=code` → Authorization Code Flow
- Scope **must include `openid`** (that triggers OIDC)
- Add `email profile` to get user info
- `state` → random value you store (e.g. in the user's session) and check on the callback; it stops attackers from feeding your callback a code of their own (login CSRF)
- `nonce` → random value echoed inside the ID token, binds the token to this login attempt
- `code_challenge` (PKCE) → see the next article

---

**Step 2: User Logs In & Grants Consent**

Google shows:

- Login screen
- Permissions consent screen

Then Google redirects user back to:

```
redirect_uri?code=XYZ123
```

This `code` is a **temporary one-time authorization code**.

---

**Step 3: Backend Exchanges Code for Tokens**

Your backend sends the `code` to Google:

```
POST https://oauth2.googleapis.com/token
Content-Type: application/x-www-form-urlencoded

code=...&client_id=...&client_secret=...&redirect_uri=...&grant_type=authorization_code&code_verifier=...
```

Google returns:

```json
{
  "access_token": "...",
  "id_token": "...",
  "refresh_token": "...", // optional
  "expires_in": 3600
}
```

Important:

- **Access Token** → for APIs
- **ID Token** → for authentication
- **Refresh Token** → only if offline access is allowed

---

**Step 4: Backend Verifies ID Token**

Your backend must:

1. Decode ID token (it's a JWT)
2. Verify signature using Google public keys (published as a JWKS)
3. Check:
    - issuer (iss)
    - audience (aud), which must be **your** client ID
    - expiry (exp)
    - nonce, which must match the one you sent

If valid → user is authenticated.

---

**Step 5: Backend Creates a Session in Your System**

Google does **authentication**, not your app’s session management.

So your backend still needs to:

- Look up user (by `sub` or email)
- Create user if not exists
- Issue YOUR OWN JWT or session cookie

This is critical:

> OIDC (on top of OAuth) authenticates the user.
> 
> 
> Your app controls authorization and sessions.
> 

---

**Minimal Implementation Sketch (Backend)**

**Redirect Route**

```jsx
import crypto from "node:crypto";

app.get("/auth/google", (req, res) => {
  // remember these in the session so the callback can check them
  req.session.oauthState = crypto.randomBytes(16).toString("hex");
  req.session.oauthNonce = crypto.randomBytes(16).toString("hex");
  req.session.codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(req.session.codeVerifier)
    .digest("base64url");

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    state: req.session.oauthState,
    nonce: req.session.oauthNonce,
    code_challenge: codeChallenge,
    code_challenge_method: "S256"
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

```

---

**Callback Route**

```jsx
import { OAuth2Client } from "google-auth-library";

const client = new OAuth2Client(GOOGLE_CLIENT_ID);

app.get("/auth/google/callback", async (req, res) => {
  const { code, state } = req.query;

  // 1. check state to make sure this callback belongs to a login we started
  if (!state || state !== req.session.oauthState) {
    return res.status(400).send("Invalid state");
  }

  // 2. exchange the code for tokens (form-encoded body, as the spec requires)
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
      grant_type: "authorization_code",
      code_verifier: req.session.codeVerifier
    })
  });
  const tokens = await tokenRes.json();

  // 3. VERIFY the ID token: signature, iss, aud, exp
  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: GOOGLE_CLIENT_ID
  });
  const userInfo = ticket.getPayload();
  if (userInfo.nonce !== req.session.oauthNonce) {
    return res.status(400).send("Invalid nonce");
  }

  // use userInfo.sub as the unique Google user ID (not the email)
  const user = await findOrCreateUser(userInfo);

  // 4. start YOUR OWN session (regenerate the session ID to prevent fixation)
  req.session.regenerate(() => {
    req.session.userId = user.id;
    res.redirect("/");
  });
});

```

Never use `jwt.decode()` on an ID token and trust the result: decoding does not check the signature, issuer, audience or expiry. (The sketch uses Google's official library, which fetches Google's public keys and does these checks for you.)

This completes the login. The next article walks through each step of the flow in more detail.

---

 **OAuth vs OIDC vs "Login with Google" (Clear Distinction)**

| Technology | Purpose |
| --- | --- |
| **OAuth 2.0** | Delegated authorization (access APIs safely) |
| **OpenID Connect (OIDC)** | Authentication layer built on OAuth |
| **Social Login (Google, GitHub)** | OAuth + OIDC packaged as a login solution |

---

**When Should You Use OAuth/OIDC?**

| Use Case | Should You Use OAuth? |
| --- | --- |
| Standard email/password login | ❌ No |
| Login with Google/GitHub/etc | ✔ Yes |
| Access third-party APIs | ✔ Yes |
| Internal employee login | Optional |
