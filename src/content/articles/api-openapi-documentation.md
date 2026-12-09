---
title: API Documentation with OpenAPI
meta_title: API Documentation with OpenAPI | CS Primer
description: Describe your API in an OpenAPI 3.1 file, then generate docs, mocks, lint rules, tests and client SDKs from that single source.
series: api
categories: ["System-Design"]
draft: false
year: 2026
---

An API that cannot be understood will not be used correctly. OpenAPI gives you a machine-readable description of your API that doubles as documentation, a test target and a code generator input. Here we describe the coffee shop `/drinks` endpoints and look at the tooling around the file.

![Swagger logo](https://upload.wikimedia.org/wikipedia/commons/a/ab/Swagger-logo.png)
*Swagger tooling grew into the OpenAPI ecosystem. Image: Fehguy, CC BY-SA 4.0, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Swagger-logo.png).*

---

## What OpenAPI Is

- The **OpenAPI Specification (OAS)** is a vendor-neutral format, maintained under the OpenAPI Initiative, for describing HTTP APIs in YAML or JSON. It was originally called Swagger; "Swagger" now refers to the SmartBear tooling.
- **3.1** (2021) aligned schemas with full JSON Schema 2020-12, so `type: ["string", "null"]` replaces the old `nullable: true`.
- **3.2** was released in 2025 as an incremental update (for example better support for streaming and tags). Tool support varies, so check that your linter, docs renderer and generators support it before upgrading. This article uses 3.1, which has the widest support.

---

## A Small Example

```yaml
openapi: 3.1.0
info:
  title: Coffee Shop API
  version: 1.0.0
  description: Browse drinks and manage the menu.
servers:
  - url: https://api.coffee.example/v1
paths:
  /drinks:
    get:
      operationId: listDrinks
      summary: List drinks
      parameters:
        - name: limit
          in: query
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 20
      responses:
        "200":
          description: A page of drinks.
          content:
            application/json:
              schema:
                type: object
                required: [data]
                properties:
                  data:
                    type: array
                    items:
                      $ref: "#/components/schemas/Drink"
    post:
      operationId: createDrink
      summary: Add a drink to the menu
      security:
        - bearerAuth: [drinks:write]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/DrinkInput"
            example:
              name: Flat White
              price_cents: 450
      responses:
        "201":
          description: Created.
          headers:
            Location:
              schema:
                type: string
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Drink"
        "422":
          $ref: "#/components/responses/ValidationError"
  /drinks/{drinkId}:
    get:
      operationId: getDrink
      summary: Get one drink
      parameters:
        - name: drinkId
          in: path
          required: true
          schema:
            type: string
      responses:
        "200":
          description: The drink.
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Drink"
        "404":
          description: Drink not found.
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  responses:
    ValidationError:
      description: The request body failed validation.
      content:
        application/problem+json:
          schema:
            type: object
            properties:
              title:
                type: string
              status:
                type: integer
  schemas:
    DrinkInput:
      type: object
      required: [name, price_cents]
      properties:
        name:
          type: string
          maxLength: 80
        price_cents:
          type: integer
          minimum: 0
    Drink:
      allOf:
        - $ref: "#/components/schemas/DrinkInput"
        - type: object
          required: [id]
          properties:
            id:
              type: string
              readOnly: true
            size:
              type: ["string", "null"]
              enum: [small, medium, large, null]
```

Key ideas: reusable pieces live in `components` and are referenced with `$ref`; `operationId` gives generators stable method names; the global `security` field (or per-operation, as above) applies a scheme from `securitySchemes`. For OAuth 2.0 scopes you would use an `oauth2` scheme with `flows` instead.

---

## Design-First vs Code-First

| Approach | How | Good for | Risk |
| --- | --- | --- | --- |
| **Design-first** | Write the OpenAPI file, review it, then implement | Public APIs, parallel front/back-end work | Spec and code drift unless enforced |
| **Code-first** | Annotate code, generate the spec | Fast iteration, internal APIs | Spec reflects accidents, not intent |

Either way, treat the spec as an artifact in version control that is reviewed in pull requests.

---

## Tooling Around the Spec

- **Swagger UI / Redoc** - render interactive (Swagger UI, with "Try it out") or clean three-pane reference docs (Redoc) from the file.
- **Mock servers** - Prism (Stoplight) serves fake responses from the spec, so front-end teams can start before the backend exists: `prism mock openapi.yaml`.
- **Linting** - Spectral applies rules such as "every operation has an `operationId`", "no trailing slashes", "all responses have examples". Run it in CI.
- **Client/SDK and server stub generation** - OpenAPI Generator and similar tools produce typed clients. Generated code is only as good as the spec, so give names and examples.
- **Contract testing** - tools like Schemathesis, Dredd or Prism in proxy mode send requests and check real responses against the schema, catching drift. See [API Versioning and Deprecation](/articles/api-versioning-and-deprecation) for diffing the spec between releases.

---

## Keeping Docs in Sync

- Validate the spec in CI and fail the build on lint errors.
- Run contract tests against a staging deployment on every merge.
- Add a breaking-change diff check (for example oasdiff) to pull requests.
- Publish docs automatically from the main branch; never hand-edit generated pages.

---

## What Good API Docs Contain

- **Quickstart** - a working first request in under five minutes, with copy-paste `curl`.
- **Authentication** - how to get credentials, where they go, scopes; see [API Authentication and Authorization](/articles/api-authentication-authorization).
- **Reference** - every endpoint, parameter and field with types, constraints and defaults.
- **Examples** - realistic requests and responses, including failures.
- **Errors** - the error format, each code and how to recover; see [API Error Handling](/articles/api-error-handling).
- **Conventions** - pagination, rate limits, idempotency, versioning; see [Pagination, Filtering and Sorting](/articles/api-pagination-filtering-sorting).
- **Changelog** - dated, with breaking changes flagged.

Next steps: apply the same spec to the [Coffee Shop Blueprint](/articles/api-coffee-shop-blueprint).
