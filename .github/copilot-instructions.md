# Flutterwave Test Project - AI Coding Guide

## Project Overview

This is a TypeScript testing environment for the Flutterwave payment API using their auto-generated SDK. The project uses ts-node for direct TypeScript execution without a build step.

## Architecture

- **SDK Source**: Auto-generated Flutterwave SDK located in `.api/apis/flutterwavedoc/`
- **Local Package Reference**: The SDK is installed as a local file dependency (`"@api/flutterwavedoc": "file:.api/apis/flutterwavedoc"`)
- **Entry Points**: Test scripts live in `src/` directory (currently `create-customer.ts`)

## Authentication & Environment

Authentication uses environment variables from `.env`:

```typescript
import flutterwave from '@api/flutterwavedoc';
import dotenv from 'dotenv';

dotenv.config();
flutterwave.auth(process.env.FLW_CLIENT_SECRET!);
```

**Required Variables**:
- `FLW_CLIENT_ID` - Client identifier
- `FLW_CLIENT_SECRET` - Secret key for bearer auth
- `FLW_ENCRYPTION_KEY` - Encryption key for sensitive operations

## SDK Usage Patterns

The Flutterwave SDK follows these conventions:

### Authentication
```typescript
flutterwave.auth(secretKey); // Sets bearer token
```

### API Method Naming
Methods use snake_case matching REST endpoints:
- `customers_create()` → POST /customers
- `customers_list()` → GET /customers
- `customers_get()` → GET /customers/{id}
- `transfers_recipients_create()` → POST /transfers/recipients

### Request Structure
```typescript
// With body parameters
flutterwave.customers_create(
  { email: "user@example.com", name: { first: "John", last: "Doe" } }, // body
  { "X-Trace-Id": "unique-trace-id" } // metadata (headers)
);

// Metadata-only requests
flutterwave.customers_list({ "X-Trace-Id": "trace-123" });
```

### Response Handling
All methods return `Promise<FetchResponse<statusCode, ResponseType>>`:
```typescript
const response = await flutterwave.customers_create(body);
// response.status contains HTTP status code
// response.data contains typed response payload
```

### Error Handling
SDK throws `FetchError` with typed error responses:
```typescript
try {
  await flutterwave.customers_create(body);
} catch (error) {
  // FetchError<400 | 401 | 403 | 409, ErrorResponseType>
}
```

## Running Tests

Execute test files directly with ts-node:
```bash
npx ts-node src/create-customer.ts
```

No build process is configured - development uses direct TypeScript execution.

## TypeScript Configuration

- **Module System**: CommonJS (`"type": "commonjs"` in package.json)
- **Target**: ES2016
- **Strict Mode**: Enabled
- **ES Module Interop**: Enabled for better CommonJS compatibility

## Key File Locations

- **SDK Index**: `.api/apis/flutterwavedoc/index.ts` - All API methods
- **Type Definitions**: `.api/apis/flutterwavedoc/types.ts` - Request/response types
- **OpenAPI Spec**: `.api/apis/flutterwavedoc/openapi.json` - Complete API definition
- **Schemas**: `.api/apis/flutterwavedoc/schemas.ts` - JSON schemas for validation

## Development Patterns

1. **Import SDK**: `import flutterwave from '@api/flutterwavedoc';`
2. **Load Environment**: `dotenv.config()` before any API calls
3. **Authenticate**: `flutterwave.auth(process.env.FLW_CLIENT_SECRET!)`
4. **Type Imports**: Import specific types from `'@api/flutterwavedoc/types'`

## Common API Entities

- **Customers**: Create, list, retrieve, update, search
- **Charges**: Create charges, list transactions
- **Transfers**: Initiate transfers, manage recipients
- **Payment Methods**: Store and manage payment instruments
- **Checkout Sessions**: Create hosted checkout experiences
- **Orders**: Manage order lifecycle

## Notes

- The SDK is read-only (generated code) - do not modify files in `.api/`
- Trace IDs (`X-Trace-Id` header) are optional but recommended for debugging
- Server URL is pre-configured to dev sandbox: `https://developersandbox-api.flutterwave.com`
