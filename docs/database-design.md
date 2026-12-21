# Database design

Current runtime behavior is described in [Unified workspace cleanup](unified-workspace.md). Earlier demo-mode/reset descriptions below are historical and have been superseded.


PostgreSQL 17 with Prisma 7.10.1. Three checked-in SQL migrations create the schema. The ORM and PostgreSQL adapter use the same patched stable version; connection settings live in prisma.config.ts and server-only environment variables.

- `Listing`: integer reference ID; car/VIN/origin/destination/price/status columns; JSONB payload preserves the inspected Georgian record structure; timestamps; status/price and VIN indexes.
- `Driver`: stable demo ID and unique driver key; capacity/price; JSONB profile/reviews; timestamps.
- `Offer`: listing and driver foreign keys; integer GEL amount; unique listing/driver pair; cascading deletion; creation timestamp.
- `Authorization`: unique code, listing foreign key, expiry/revocation/use columns and JSONB payload; listing index and timestamps; cascading deletion.
- `WorkspaceState`: keyed JSONB aggregates for simulated services, document identities/requests and a revision counter. Payments, notices and booking records remain aggregate demo data, not a live financial ledger.
- `DemoSession`: opaque random ID in an HttpOnly, SameSite=Strict cookie; role/driver stored only server-side; 24-hour expiry; expiry index. Secure cookies in production.

Listing, offer, profile, authorization and service updates run in a PostgreSQL transaction. A locked revision row and version header reject stale clients. Active duplicate VIN and driver capacity checks run server-side. Seed is idempotent; a separately gated reset endpoint restores synthetic fixtures. Offers and authorizations have actual relational constraints; JSONB aggregates are a deliberate compatibility boundary rather than a fully normalized production domain model.

No real users, banking credentials, insurance contracts, notarial signatures or live GPS records are seeded. `DEMO_MODE=false` blocks the workspace APIs. A future real-account release needs a production authentication provider and tenant-level service authorization before exposing real data.
