---
title: Modules and Dependencies in Node.js
meta_title: Node.js Modules and Dependencies | CS Primer
description: Learn Node.js's two module systems (CommonJS and ES Modules) and how to manage npm dependencies.
series: nodejs
categories: ["Development"]
draft: false
year: 2025
---

As Node.js applications grow, everything can’t live in a single file. You need *modular code*, *third-party libraries*, and *environment-based configuration* to scale your project effectively.

![npm logo](https://upload.wikimedia.org/wikipedia/commons/d/db/Npm-logo.svg)
*The npm package manager logo. Image: Boboss74, Public domain, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Npm-logo.svg).*

## Modules in Node.js

A module is a reusable block of code in a file that can export values (functions, objects, or variables) and be imported elsewhere. Node.js supports two distinct module systems:

### CommonJS (The Traditional Node.js Way)

CommonJS is the legacy module system built into Node.js, using require() and module.exports.

```javascript
// math.js (exporting)
function add(a, b){
  return a + b;
}

function subtract(a, b){
  return a - b;
}

module.exports = { add, subtract};
```


```javascript
// app.js (importing)
const { add, subtract } = require('./math');

console.log(add(5,3));// 8
console.log(subtract(10,4));// 6
```


### ES Modules / ESM (The Modern Standard Way)

Modern Node.js fully supports native ES Modules using import and export syntax. To use ESM in your project, ensure your package.json includes "type": "module", or use the .mjs file extension.

```json
{
"name":"my-app",
"type":"module"
}
```


```javascript
// math.js (Exporting)
export function add(a, b) { return a + b; }
export function subtract(a, b) { return a - b; }
export default function multiply(a, b) { return a * b; }
```

```javascript
// app.js (Importing)
import { add, subtract } from "./math.js";
import multiply from "./math.js";

console.log(add(5, 3));      // Output: 8
console.log(multiply(4, 5)); // Output: 20
```

*Note: `__dirname` and `__filename` do not exist in ES Modules; use `import.meta.dirname` and `import.meta.filename` (Node 20.11+) instead. Also, relative imports in ESM need the full file extension (`./math.js`).*

---

## Managing Dependencies with NPM

npm (Node Package Manager) is bundled with Node.js and acts as the registry and package management tool for installing third-party libraries.

### Installing a Package

To add an external package to your project, run:

```bash
npm install axios
```

### Using a Package

Once installed, you can import and use the package in your codebase:

```javascript
import axios from "axios";

axios.get("https://api.github.com")
  .then(res => console.log(res.data))
  .catch(err => console.error(err));
```

Use `npm install --save-dev <package>` for tools needed only during development (test runners, linters). npm also writes a `package-lock.json`, which pins exact versions, so commit it; do not commit `node_modules`.

**Local vs. Global Packages**

- Local Packages: Installed specifically for a single project and stored locally inside the project's node_modules directory (tracked in package.json).
- Global Packages: Installed system-wide, typically used for developer command-line tools (e.g., `npm install -g nodemon`). Prefer local installs (run via `npx` or npm scripts) so every developer uses the same version; for auto-restart on change, modern Node also has the built-in `node --watch index.js`.

---
