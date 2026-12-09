---
title: Single Sign-On (SSO)
meta_title: Single Sign-On (SSO) | CS Primer
description: Learn how Single Sign-On lets users log in once across many apps through a central identity provider, and how OIDC and SAML implement it.
series: auth
categories: ["Development"]
draft: false
year: 2025
---

Single Sign-On (SSO) lets users log in once and access multiple applications without re-authenticating.

Example: login once to Google → access Gmail, YouTube, Drive


![OpenID logo](https://upload.wikimedia.org/wikipedia/commons/c/c8/OpenID_logo.svg)
*OpenID, a decentralised single sign-on standard. Image: Randy Reddig (ydnar), converted to SVG by Dro Kulix, Public domain, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:OpenID_logo.svg).*

## Why SSO Matters

Without SSO:
- Users juggle many passwords
- Frustrating login experience
- Password reuse increases
- Harder identity management

SSO centralizes authentication, improving usability and security.


### Real World Example 

Imagine a company using Teams, Confluence, Jira etc.

*Without SSO:* Employees must log in separately to each service, juggling multiple usernames and passwords.

*With SSO (via Okta or Microsoft Entra ID):* Employee logs in once → all connected apps trust that login. The identity provider handles authentication, and each app creates its own session based on that trusted identity.


---

## Core Idea of SSO

SSO separates responsibilities:

- Authentication -> Identity Provider
- Application Logic -> Individual Apps

**How it Works ?**

- User visits App A → Redirect to IdP → Login → Return authenticated
- User visits App B → Redirect to IdP → Active session detected → Immediate login

Each app creates its own session but trusts the same IdP.

---

## SSO vs OAuth vs JWT

| Concept               | Purpose                         |
| --------------------- | ------------------------------- |
| SSO                   | Login once across apps          |
| OAuth 2.0             | Delegated authorization         |
| OpenID Connect (OIDC) | Authentication layer over OAuth |
| JWT                   | Token format                    |

In modern web apps: SSO is usually implemented using: OAuth 2.0 + OpenID Connect. Tokens are often JWT

---

## Typical SSO Flow (OIDC)

```text
1. User opens application
2. App redirects user to Identity Provider
3. User logs in at IdP
4. IdP verifies identity
5. IdP returns an authorization code; app exchanges it for an ID Token (and optionally an Access Token)
6. App validates the ID token
7. App creates local session
8. User is authenticated
```

**Important Components**

- Identity Provider: The central authentication server. Its responsibilities include login, MFA, User Management and Token Issuing. *Example - Google, Okta, Auth0, Microsoft Entra ID*
- Service Provider (SP) / Relying Party (RP): The application trusting the IdP. ("Service Provider" is the SAML term, "Relying Party" is the OIDC term.) Its responsibilities include redirecting user to IdP, verifying tokens, and maintaining app sessions. *Example - Your Express.js app*


---

## Two Major SSO Protocols

- SAML → XML-based, older enterprise standard, still common in large corporations. The IdP sends the app a signed XML *assertion* through the browser. It is mostly browser-redirect based, which makes it awkward for mobile apps and APIs, and XML signature handling has historically been a source of vulnerabilities, so use a well-maintained library.
- OpenID Connect (OIDC) → Modern, JSON/JWT-based (built on OAuth 2.0 Authorization Code + PKCE), widely used in web apps and works well for SPAs, mobile apps and APIs.

Rule of thumb: pick OIDC for new applications, and support SAML when an enterprise customer's IdP requires it.

---

## Example Setup

```text
                 ┌─────────────────┐
                 │ Identity Server │
                 │  (Auth Server)  │
                 └────────┬────────┘
                          │
           ┌──────────────┴──────────────┐
           │                             │
    ┌──────▼──────┐               ┌──────▼──────┐
    │    App 1    │               │    App 2    │
    │ localhost:  │               │ localhost:  │
    │    3001     │               │    3002     │
    └─────────────┘               └─────────────┘
```

- Each app has its own session, cookies, backend.
- All apps trust the same IdP.


### Flow

- User opens App1 (localhost:3001) , it says No session found → redirect to Identity Server 
- User logs into IdP, IdP creates auth_session cookie and stores in browser. 
- IdP redirects back to App1, App1 creates its own local session.


- User later opens App2 (localhost:3002) , App2 redirects to Identity Server again.
- IdP sees auth_session already exists so No login screen showed. User is instantly authenticated. 

---

## Things to Keep in Mind

- **Logging out:** logging out of one app does not automatically log you out of the IdP or the other apps. "Single Logout" exists in both SAML and OIDC but is hard to get right, so decide deliberately how long local sessions should live.
- **Session lifetimes:** each app keeps its own session (cookie), so a user removed at the IdP keeps access to an app until that app's session ends, unless you shorten session lifetimes or revalidate with the IdP.
- **Trust:** every app trusts the IdP completely, so the IdP is a high-value target. Enforce MFA there.
- **Provisioning:** SSO handles *login*. Creating and removing users across apps is usually handled separately (for example with SCIM).
