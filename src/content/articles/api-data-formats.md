---
title: Common Data Formats for Web APIs
meta_title: API Data Formats - JSON, XML, Protobuf Compared | CS Primer
description: How API data is serialized - JSON, XML and CSV vs binary formats like Protobuf, Avro and BSON - with a size comparison and guidance on choosing a format.
series: api
categories: ["System-Design"]
draft: false
year: 2025
---

Before data can travel between systems over a network, it must be **serialized** *(converted into a format suitable for transmission)*. Choosing the right format impacts speed, readability, and interoperability.

What to Consider When Choosing a Data Format →

1. Low Latency - Smaller, faster-to-transfer payloads
2. Fast Processing - Easy for machines to parse
3. Human Readable - Helpful for debugging and documentation
4. Flexible - Ease to introduce changes over time
5. Interoperable - Works well across platforms and systems

![JSON logo](https://upload.wikimedia.org/wikipedia/commons/c/c9/JSON_vector_logo.svg)
*JSON is the most common API data format. Image: Douglas Crockford, Public domain, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:JSON_vector_logo.svg).*

---

## Text-Based Formats

Textual formats are human-readable, widely supported, and easy to debug making them ideal for public APIs. *JSON, XML, and CSV* are data representation formats that use Unicode characters (text) and support encoding in many languages. (*CSV* is flat rows and columns, handy for exports and bulk data, but can't express nested data.)

### JSON (JavaScript Object Notation)

The most common data format for web APIs. 

Advantages - 

- Lightweight and usually faster to parse than XML
- Native support in browsers (`JSON.parse`) and every major language
- Human-readable

Watch out for - 

- No comments, no date type (dates travel as strings, ISO 8601 like `2026-12-01T10:30:00Z` is the convention) and no binary type.
- Numbers are not typed: JavaScript reads them as 64-bit floats, so integers above 2^53 - 1 (9007199254740991) lose precision. Send big IDs as strings, and money as integer minor units (paise/cents) or strings, never floats.

```json
{
  "name": "Arjit",
  "age": 22,
  "city": "Bengaluru",
  "isStudent": false,
  "hobbies": ["anime", "music", "sports"]
}
```

### XML (eXtensible Markup Language)

More verbose than JSON, with support for namespaces, attributes and schemas (XSD), so it suits complex documents.

Advantages - 

- Strong tooling (XPath, XQuery, XSLT, XSD validation)
- Still used in SOAP, RSS/Atom feeds, and many enterprise and legacy integrations

```xml
<message>
  <status>success</status>
  <code>200</code>
  <text>Hello World</text>
</message>
```

---

## Binary Data Formats

This format is machine friendly and schema dependent: both sides must have the schema to read the data. It is best where performance matters *(and human readability doesn't).*

Advantages -

- Small size hence lower bandwidth usage
- Faster to parse by machines

Common Binary Formats - 

| Format | Use Case |
| --- | --- |
| **ProtoBuf** | Google’s gRPC, microservices |
| **Avro** | Big Data, Apache Kafka |
| **Thrift** | Facebook’s RPC framework |
| **BSON** | Binary JSON used in MongoDB |

 Example: ProtoBuf

```protobuf
syntax = "proto3";

message Node {
  int64 node_id = 1;
  optional string node_content = 2;
  repeated string node_links = 3;
}
```

*(The older proto2 syntax had `required`/`optional` on every field. proto3 removed `required`, because it makes schema evolution hard.)*

### How much smaller?

Take `{"id": 42, "name": "Arjit"}`. As compact JSON it is 24 bytes (`{"id":42,"name":"Arjit"}`), because field names are repeated in every message. As protobuf (`int32 id = 1; string name = 2;`) it is 9 bytes: `08 2A` (field 1, value 42), `12 05` (field 2, length 5) and the 5 bytes of `Arjit`. The savings come from field numbers replacing names and compact integer encoding, and add up at high volume. For most public APIs, JSON plus gzip/brotli compression is small enough and far easier to debug.

---

## Choosing a Format

- Public or browser-facing API - JSON, with `Content-Type: application/json`.
- Internal service-to-service calls where speed matters - Protobuf (with gRPC).
- Event streams and data pipelines - Avro or Protobuf, with a schema registry.
- Clients can state their preference with the `Accept` header and servers declare what they send with `Content-Type` (content negotiation).
