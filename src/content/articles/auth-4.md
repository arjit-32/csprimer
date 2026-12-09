---
title: Password Handling
meta_title: Password Handling | CS Primer
description: Learn how to store passwords safely using slow, salted hashing (argon2id, scrypt, bcrypt), why encryption and fast hashes are wrong, and how to verify logins.
series: auth
categories: ["Development"]
draft: false
year: 2025
---

When a system collects a password, it must be able to verify it later without ever storing or exposing the real password.

Why shouldn’t systems store raw passwords?

Because anyone with database access could see users’ actual passwords. If the database is leaked, every password becomes compromised immediately. Many users also reuse passwords across multiple services, which makes the damage even worse.

To avoid this, systems store a **hashed version** of the password instead of the password itself.


![Diagram of a cryptographic hash function](https://upload.wikimedia.org/wikipedia/commons/2/2b/Cryptographic_Hash_Function.svg)
*Passwords are stored as one-way hashes. Image: User:Jorge Stolfi based on Image:Hash_function.svg by Helix84, Public domain, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cryptographic_Hash_Function.svg).*

## Hashing

A **hash function** takes an input like a password and produces a fixed irreversible string called a hash.

```bash
"mypassword" → "$2b$10$7XYZ..."
```

The important property is that hashing is designed to be one-way. You can generate a hash from a password, but you cannot realistically recover the original password from the hash.

During login ->
- The user submits a password.
- The system hashes the submitted password again.
- The newly generated hash is compared with the stored hash.
- If they match, the password is correct.

The system never needs to store or retrieve the original password.

*Note - Passwords are hashed, not encrypted. Encryption is reversible, while hashing is designed to be a one-way process.*

### Use a slow password hash, not a general-purpose one

Not every hash function is suitable. General-purpose hashes like MD5, SHA-1 and SHA-256 are designed to be **fast**, which is exactly what an attacker with a stolen database wants: modern GPUs can try billions of guesses per second. Passwords must be hashed with a purpose-built **slow, tunable** algorithm:

| Algorithm | Notes |
| --- | --- |
| **argon2id** | Current first choice (OWASP). Memory-hard, so GPUs and ASICs gain little. OWASP minimum: 19 MiB memory, 2 iterations, 1 degree of parallelism. |
| **scrypt** | Also memory-hard. Built into Node (`crypto.scrypt`). OWASP minimum: N=2^17, r=8, p=1. |
| **bcrypt** | Older but still acceptable for existing systems. Use a cost (work factor) of at least 10, and raise it as hardware gets faster. Only the first 72 bytes of the password are used. |

Tune the cost so that one hash takes a noticeable fraction of a second on your server, and re-check it every few years.

---

## Salting

A salt is random data added to a password before hashing. It prevents identical passwords from producing identical hashes.

*Example without salts:*

```bash
"mypassword" → abc123
"mypassword" → abc123
```
This makes password patterns easier to detect. Without salts, two users with the same password would produce the same hash.

*Example with salts:*

```bash
salt1 + "mypassword" → xyz456
salt2 + "mypassword" → pqr789
```

Salts also help protect against precomputed attacks like rainbow tables.

Modern hashing libraries like bcrypt, scrypt and argon2 automatically generate and manage salts internally. A salt is **not** a secret; it is stored right next to the hash.

Some systems also add a **pepper**: a secret value, kept outside the database (for example in a secrets manager or HSM), that is mixed into every hash (for example by HMAC-ing the password before hashing). If only the database leaks, the attacker is missing the pepper. It is an optional extra layer, not a replacement for salting or a slow hash.

---

## Example of Password Handling

### Hashing Password During Registration

```javascript
import bcrypt from "bcrypt";

async function registerUser(email, password) {
  const saltRounds = 10; // controls hashing cost

  const hashedPassword = await bcrypt.hash(password, saltRounds);

  // store hashed password instead of raw password
  await User.create({
    email,
    password: hashedPassword,
  });
}
```

bcrypt.hash() automatically:

- generates a salt
- combines it with the password
- produces the final secure hash


### Verifying Password during Login

```jsx
async function loginUser(email, password) {
  const user = await User.findOne({ email });

  if (!user) return "Invalid credentials";

  const isValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isValid) return "Invalid credentials";

  return "Login success";
}
```

bcrypt.compare() hashes the submitted password again using the original salt stored inside the hash and checks whether both hashes match. The raw password is never stored in the database at any point.

Notice that both failure cases return the **same** message. Saying "User not found" for one and "Invalid password" for the other tells an attacker which emails are registered (user enumeration). In production, also keep the response time similar in both cases, for example by comparing against a dummy hash when the user does not exist.

### The same idea with Node's built-in scrypt

If you prefer no dependency, Node ships scrypt in `node:crypto`:

```javascript
import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const OPTS = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64, OPTS);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  const [, saltHex, keyHex] = stored.split("$");
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length, OPTS);
  return timingSafeEqual(actual, expected); // constant-time comparison
}
```

For argon2id in Node, the `argon2` package is the usual choice.

---

## Password Policy

Following current NIST (SP 800-63B) guidance: allow long passwords and passphrases (accept at least 64 characters), do not force arbitrary composition rules or periodic changes, and reject passwords that appear in known breach lists. Offer MFA, and never email or log a password.

*Note - `User.create` / `User.findOne` in these examples are placeholders for whatever data layer you use (Mongoose, Prisma, SQL). Databases are covered later in the course.*
