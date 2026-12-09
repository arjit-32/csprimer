---
title: JSON Web Tokens (JWT) Deep Dive
meta_title: JSON Web Tokens (JWT) Deep Dive | CS Primer
description: Understand the structure of a JWT, why signing is not encryption, how to verify tokens safely, and how short-lived access tokens with rotating refresh tokens work.
series: auth
categories: ["Development"]
draft: false
year: 2025
---
JWT (JSON Web Token) is one of the most common formats used for stateless authentication.

This article explains:

- what a JWT contains
- how it proves identity
- why signatures matter
- how JWT authentication works in practice

---
## What Is a JWT?

A JWT is a **digitally signed token** that contains JSON data.

The server generates the token after authentication and later verifies it to confirm identity.

A JWT has 3 parts:

```
header.payload.signature
```

Example (shortened):

```
eyJhbGciOi...eyJ1c2VySWQiOi...hSDGf7...
```
Each part is Base64URL encoded.

JWTs are:

- **Not encrypted** → anyone can read the payload
- **Digitally signed** → payload tampering can be detected

The important property is not secrecy. It is integrity.

---

## JWT Structure

A JWT contains three sections.

### 1. Header

The header describes:

- the token type
- the signing algorithm used

Example - 
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

Here `alg` is the signing algorithm (HMAC SHA-256) and `typ` is the token type.

### 2. Payload

The payload contains JSON data called claims.

Example:

```json
{
  "userId": "123",
  "role": "admin",
  "exp": 1710000000
}

```

Claims may include:

- custom data (userId, role)
- standard JWT fields (`exp` expiry, `iat` issued-at, `iss` issuer, `aud` audience, `sub` subject, i.e. the user ID)


### 3. Signature

The signature is generated using:

```
HMACSHA256(
  base64url(header) + "." + base64url(payload),
  secret
)
```

The signature allows the server to verify:

> "Was this token created by someone holding the key, and has it remained unchanged?"
>

If someone modifies the payload, the signature becomes invalid.

`HS256` is a **symmetric** algorithm: the same secret signs and verifies, so every service that can verify a token can also forge one. With **asymmetric** algorithms (`RS256`, `ES256`, `EdDSA`) a private key signs and a public key verifies, which is the better fit when many services (or third parties, as with OIDC ID tokens) only need to verify.
 

---

## JWT Integrity: Readable but Verifiable

### JWT Is NOT Encryption

Because the goal is **integrity**, not secrecy.

Anyone can see the payload, but that’s fine because:

- No sensitive data should be placed inside (passwords, etc.)
- What matters is that the Data **cannot be tampered with**

(If you genuinely need a confidential token, there is a separate standard, JWE, which encrypts the payload. Most apps simply keep secrets out of the token.)

**Why Signatures Matter?**

Suppose a token payload originally contains:

```json
{
  "role": "user"
}
```

An attacker modifies it to:

```json
{
  "role": "admin"
}
```

They can edit the payload because JWTs are readable. However, they cannot generate a valid signature without the signing key.

**Result:**

```
Modified payload + invalid signature → verification fails
```

The server rejects the token. This is the core security property of JWTs.



### Decode vs Verify

**Decode**

- Anyone can decode a JWT using online tools or base64 decode.
- Shows header + payload.
- Does not confirm authenticity.

Analogy: reading the text on an ID card.


**Verify**

- Server checks the signature using the key.
- Confirms:
    - Token hasn’t been altered
    - Token was signed with your key (so it came from your backend)
    - Token is not expired (and, if you check them, `iss` and `aud` match)

Analogy: checking the hologram + barcode on an ID card.

Verification is what makes JWT useful.

---

## JWT Implementation Example

```text
User logs in
  → Server verifies credentials
  → Server creates signed JWT
  → Client stores token
  → Client sends token in future requests
  → Server verifies JWT signature
```

**Generating a JWT (after login)**

```jsx
import jwt from "jsonwebtoken";

function generateToken(userId) {
  return jwt.sign(
    { userId },                // payload
    process.env.JWT_SECRET,    // secret key
    { expiresIn: "1h" }        // expiry
  );
}

```

**Verifying a JWT**

```jsx
function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).send("Missing token");

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"], // pin the algorithm, never trust the token's own header
    });
    req.user = decoded;  // { userId, iat, exp }
    next();
  } catch {
    res.status(401).send("Invalid or expired token");
  }
}

```

Use `auth` to protect routes:

```jsx
app.get("/profile", auth, (req, res) => {
  res.send("Welcome " + req.user.userId);
});
```

---

## Common JWT Pitfalls

- **Trusting the `alg` header.** The header is attacker-controlled. Old or misconfigured libraries accepted `"alg": "none"` (an unsigned token) as valid. Also, if a server expects RS256 but the library lets the token choose, an attacker can sign a token with `HS256` using the server's *public* key as the HMAC secret (algorithm confusion). Always pass an explicit allow-list, e.g. `algorithms: ["HS256"]` or `["RS256"]`, to `jwt.verify`.
- **Weak secrets.** An HS256 secret must be long and random (at least 32 random bytes). Short or guessable secrets can be brute-forced offline from any token.
- **Using `jwt.decode()` for authentication.** `decode` does not check the signature. Only `verify` does.
- **Not validating claims.** Check `exp`, and `iss` / `aud` when tokens come from or are meant for specific parties.
- **Stuffing too much into the token.** Roles and permissions in a token are frozen until it expires, so a demoted user keeps old powers for the token's lifetime.
- **Storing tokens where scripts can read them** (`localStorage`), which turns any XSS bug into account takeover. Prefer HttpOnly cookies for browser apps.

---

## Why Access Tokens Expire

Access tokens should usually be short-lived. Common expiry: *5 to 15 minutes* (up to an hour in low-risk systems)

**Why?**

- JWTs cannot be easily revoked once issued.
- Short lifetimes limit damage if a token is stolen.
- Expiry forces regular renewal, improving overall security.

---

## Refresh Tokens

A refresh token is a separate long-lived credential used to obtain new access tokens.

Typical properties:

| Token         | Purpose                          |
| ------------- | -------------------------------- |
| Access Token  | Sent on requests, short-lived    |
| Refresh Token | Used to obtain new access tokens |

Refresh tokens are usually:

- longer-lived
- stored more securely
- not sent with every API request

Often stored in:

- HttpOnly, Secure, SameSite cookies (browsers)
- platform secure storage (mobile apps)

Avoid `localStorage` for refresh tokens: a stolen refresh token is a long-lived session.

### Basic Refresh Flow

```text
User logs in
  → Server returns:
       accessToken (short expiry)
       refreshToken (long expiry)

Access token expires
  → Client sends refresh token
  → Server verifies refresh token
  → Server issues new access token AND a new refresh token
  → Old refresh token is invalidated (rotation)
```

This allows users to remain logged in without constantly re-entering credentials.


### Minimal Refresh Implementation

**Issue Tokens on Login**

```javascript
const accessToken = jwt.sign(
  { userId },
  ACCESS_SECRET,
  { expiresIn: "15m" }
);

const refreshToken = jwt.sign(
  { userId },
  REFRESH_SECRET,
  { expiresIn: "7d" }
);
```

**Refresh Endpoint**

```javascript
app.post("/refresh", async (req, res) => {
  // refresh token travels in an HttpOnly cookie (requires cookie-parser)
  const token = req.cookies.refreshToken;

  try {
    const data = jwt.verify(
      token,
      REFRESH_SECRET,
      { algorithms: ["HS256"] }
    );

    // The server must also remember refresh tokens (store a hash of each one,
    // with its user and a "used" flag) so they can be revoked and rotated.
    const ok = await refreshTokenStore.consume(token); // false if unknown or already used
    if (!ok) {
      // Reuse of an already-used token suggests theft: revoke the whole token family
      await refreshTokenStore.revokeAllForUser(data.userId);
      return res.status(401).send("Invalid refresh token");
    }

    const newAccess = jwt.sign(
      { userId: data.userId },
      ACCESS_SECRET,
      { expiresIn: "15m" }
    );
    const newRefresh = jwt.sign(
      { userId: data.userId },
      REFRESH_SECRET,
      { expiresIn: "7d" }
    );
    await refreshTokenStore.save(data.userId, newRefresh);

    res.cookie("refreshToken", newRefresh, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/refresh",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    res.json({ accessToken: newAccess });

  } catch {
    res
      .status(401)
      .send("Invalid refresh token");
  }
});
```

`refreshTokenStore` stands for a small table or Redis set that you maintain. A refresh endpoint that only checks the JWT signature, with no server-side record, cannot rotate or revoke anything: a stolen refresh token would stay valid for its full 7 days. Keeping a server-side record for refresh tokens (but not for every access token) is the usual compromise: you pay one lookup per refresh instead of one per request, and you regain the ability to log a user out.

---

## Pros & Cons of using JWT

| Aspect          | Advantages                                                                 | Trade-offs / Cons                                                                 |
|-----------------|----------------------------------------------------------------------------|-----------------------------------------------------------------------------------|
| Architecture    | Stateless authentication – no server-side session storage required         | Harder to revoke tokens once issued (server can’t easily “kill” them)             |
| Scalability     | Works well across APIs and microservices; ideal for distributed systems    | Requires careful design for token refresh and invalidation                        |
| Verification    | Can be verified with just a public key (asymmetric algorithms); no DB lookup needed | Payload is readable (unless encrypted), so sensitive data must never be stored    |
| Performance     | Reduces server overhead since no session store is needed                   | Large payloads increase token size, impacting performance over slow networks      |
| Flexibility     | Portable across domains, services, and platforms                           | Easy to misuse if stored insecurely (e.g., in localStorage vulnerable to XSS)     |

---

