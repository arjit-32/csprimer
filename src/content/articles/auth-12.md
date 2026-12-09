---
title: Role-Based vs Attribute-Based Access Control
meta_title: Role-Based vs Attribute-Based Access Control | CS Primer
description: Compare RBAC and ABAC, implement both as Express middleware, and learn when roles are enough and when you need attribute and ownership checks.
series: auth
categories: ["Development"]
draft: false
year: 2025
---

After authentication, the next big question is:

> **"What is this user allowed to do?"**

This is the domain of **authorization**.  
Two common models dominate modern systems:

- **RBAC (Role-Based Access Control)**
- **ABAC (Attribute-Based Access Control)**

Both aim to restrict access, but they take very different approaches.

![Role-based access control diagram linking users, roles and permissions](https://upload.wikimedia.org/wikipedia/commons/c/c2/Role-based_access_control.svg)
*Users get permissions through roles in RBAC. Image: Babbage, CC0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Role-based_access_control.svg).*

---

## RBAC (Role-Based Access Control)

RBAC is the simpler and most widely used model.  
Users are assigned *roles*, and each role carries a set of permissions.


| Role   | Permissions       |
|--------|------------------|
| User   | Read posts       |
| Editor | Edit articles    |
| Admin  | Manage users     |

Instead of attaching permissions directly to every user:

```text id="r4v8pm"
User → Role → Permissions

Arjit → Admin
John → Editor
Sarah → User
```

The role determines what actions are allowed.


### Implementing RBAC in Express.js

- User logs in
- System loads their role
- Request checks required role
- Access granted or denied

```js
function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).send("Forbidden");
    }
    next();
  };
}

app.delete("/users/:id", auth, requireRole("admin"), async (req, res) => {
  res.send("User deleted");
});
```

Only admins can delete users.

The role must come from a trusted source: the server-side session, a verified token, or the database. Never read it from a request body, query string, or any header the client can set.

RBAC's weakness is **role explosion**: as rules get specific ("editor, but only for the marketing section, only on weekdays"), you end up inventing more and more roles.

---



## ABAC (Attribute-Based Access Control)

ABAC is more flexible. Instead of just roles, it evaluates attributes.
Attributes can belong to:
- User → department, country, clearance level
- Resource → owner, project ID, classification
- Request → method, IP address, endpoint
- Environment → time, device type, location


**How ABAC Works**
Instead of asking *“Is this user an admin?”*
ABAC asks *“Can this user perform this action on this resource under these conditions?”*


### Implementing ABAC in Express.js

```javascript
function canEditDocument(req, res, next) {
  const document = req.document;

  if (document.ownerId !== req.user.id) {
    return res.status(403).send("Forbidden");
  }

  next();
}
```

Here, access depends on user ID vs document owner ID, not role. (`req.document` is assumed to have been loaded by an earlier middleware, for example from the database using `req.params.id`.)

An ABAC rule can combine several attributes:

```javascript
function canEditDocument(user, document, context) {
  return (
    document.ownerId === user.id ||
    (user.department === document.department &&
      user.role === "editor" &&
      context.hour >= 9 && context.hour < 18)
  );
}
```

This kind of per-resource ownership check is also what prevents **IDOR / BOLA** bugs (Broken Object Level Authorization): a user changing `/documents/42` to `/documents/43` and reading someone else's data. Checking only "is the user logged in?" or "is the user an editor?" is not enough; the check must involve the specific resource.

---

## RBAC vs ABAC at a Glance

| | RBAC | ABAC |
| --- | --- | --- |
| Decision based on | The user's role | Attributes of user, resource, request, and environment |
| Simplicity | Simple to build and audit | More flexible, more complex to write and test |
| Weakness | Role explosion, cannot express ownership | Rules are harder to reason about and audit |
| Good fit | Admin / editor / viewer style apps | Ownership, multi-tenant data, time or location rules |

In practice most applications **combine them**: RBAC for broad capabilities ("editors may edit articles") plus an attribute or ownership check for the specific resource ("...but only their own"). Whichever you use, deny by default.


