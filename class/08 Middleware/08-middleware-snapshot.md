# 🛡️ NestJS — Middleware (`ApiKeyMiddleware` Snapshot)

> **Section:** 08 · Middleware  
> **Snapshot of:** [api-key.middleware.ts](../../src/middleware/api-key.middleware.ts) · [app.module.ts](../../src/app.module.ts)  
> **Topics:** `NestMiddleware`, `NestModule`, `MiddlewareConsumer`, `UnauthorizedException`, Express `Request`/`Response`/`NextFunction`, and Middleware vs Interceptor

---

## 📋 Key Building Blocks

| Piece | Source | What it does |
|---|---|---|
| `@Injectable()` | `@nestjs/common` | Marks the class as a NestJS provider/middleware |
| `NestMiddleware` | `@nestjs/common` | Interface requiring the `use(req, res, next)` method |
| `Request`, `Response`, `NextFunction` | `express` | Typed HTTP request/response objects and callback to pass control forward |
| `UnauthorizedException` | `@nestjs/common` | Throws a `401 Unauthorized` response when the API key is missing or invalid |
| `NestModule` | `@nestjs/common` | Interface implemented by `AppModule` to add a `configure(consumer)` method |
| `MiddlewareConsumer` | `@nestjs/common` | Fluent helper to apply middleware to specific routes or controllers (`.apply(...).forRoutes(...)`) |

> 💡 **Takeaway:** Middleware runs **early** at the HTTP layer—before guards, interceptors, pipes, and route handlers. Use it for logging, request transformation, and global checks (like verifying an `x-api-key` header).

---

## 🔄 Request Lifecycle Flow

```text
Client Request
      │
      ▼
┌─────────────────────────────────────────┐
│               Middleware                │  ◄── runs early (before guards)
│  1. Inspect Request (read x-api-key)    │
│  2. Modify Request  (if needed)         │
│  3. Verify Data     (throw 401 or next) │
└─────────────────────────────────────────┘
      │
      ▼
   Guard  ──►  Interceptor (Before)  ──►  Pipe  ──►  Controller / Service
                                                            │
                                                            ▼
                                                   Interceptor (After)
                                                            │
                                                            ▼
                                                        Response
```

---

## ⚖️ Middleware vs Interceptor

| Feature | Middleware | Interceptor |
|---|---|---|
| Runs before controller | Yes | Yes |
| Runs after controller | No | Yes |
| Access to HTTP `req`/`res` | Direct (`req, res, next`) | Via `ExecutionContext` |
| Access controller metadata (`@Get`, `@Roles`) | No | Yes |
| Transform controller's returned data | Possible (less straightforward) | Yes (built-in via RxJS `pipe`) |
| Can log incoming requests | Yes | Yes |
| Typical focus | Request preparation (API keys, logging, headers) | Route execution & response handling (format, timing, masking) |

### Common Use Cases

| Scenario | Best Fit |
|---|---|
| Validate API key / attach tenant ID | **Middleware** |
| Log incoming requests | **Middleware** |
| Check if user is authenticated | **Guard** |
| Validate payload (DTO rules) | **Pipe** |
| Standardize API response (`{ statusCode, message, data }`) | **Interceptor** |
| Measure processing time / mask sensitive data | **Interceptor** |

---

## 🧪 Postman Examples

### 1. Missing API Key (`POST http://localhost:3000/user`)

```json
// Request Body (no x-api-key header)
{
  "name": "James Doe",
  "email": "lasisi@gmail.com"
}

// ❌ 401 Unauthorized
{
  "message": "Missing API key",
  "error": "Unauthorized",
  "statusCode": 401
}
```

### 2. Valid API Key (`POST http://localhost:3000/user`)

- Header: `x-api-key: secret-key-123`

```json
// ✅ 201 Created (wrapped by TransformInterceptor)
{
  "statusCode": 201,
  "message": "Success",
  "data": {
    "user": {
      "name": "James Doe",
      "email": "lasisi@gmail.com"
    },
    "message": "User created successfully!"
  }
}
```

---

## 🧩 01. Generating Middleware with NestJS CLI

```bash
nest g middleware middleware/api-key --flat
```

- Creates `src/middleware/api-key.middleware.ts` without an extra nested folder (`--flat`).

## 🧩 02. Registering Middleware in `AppModule`

```ts
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // consumer.apply(ApiKeyMiddleware).forRoutes('*'); // all routes
    consumer.apply(ApiKeyMiddleware).forRoutes(UserController);
  }
}
```

- `forRoutes(UserController)` scopes the middleware to only `UserController` routes.
- `forRoutes('*')` applies it globally to every controller.

## 🧩 03. Fintech / Banking Example: `AuditLogMiddleware`

Beyond API key checks, banking APIs typically use middleware for **request correlation IDs** (for tracing transfers across services) and **audit logging** (recording who called what endpoint, when, and how long it took).

```ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { LoggerService } from '../user/logger.service.js';

@Injectable()
export class AuditLogMiddleware implements NestMiddleware {
  constructor(private readonly loggerService: LoggerService) {}

  use(req: Request, res: Response, next: NextFunction) {
    let requestId = req.headers['x-request-id'] as string | undefined;
    const startTime = Date.now();

    // 1. Only generate & attach a request ID if the client didn't send one
    if (!requestId) {
      requestId = randomUUID();
      req.headers['x-request-id'] = requestId;
    }

    // Echo the ID back on the response for support/tracing
    res.setHeader('x-request-id', requestId);

    // 2. Log once the response finishes (status code + latency)
    res.on('finish', () => {
      const durationMs = Date.now() - startTime;
      const tenantId = req.headers['x-tenant-id'] ?? 'unknown';

      this.loggerService.logMessage(
        `[BankingAudit] [${requestId}] tenant=${tenantId} ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`,
      );
    });

    next();
  }
}
```

Example log output for a transfer request:

```text
[LOG] [BankingAudit] [9f2c1a4e-8b3d-4c11-a2e0-5d91b7f3e210] tenant=retail-mobile POST /transfers -> 201 (42ms)
```

You can chain it with `ApiKeyMiddleware` in `AppModule`:

```ts
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuditLogMiddleware } from './middleware/audit-log.middleware.js';
import { ApiKeyMiddleware } from './middleware/api-key.middleware.js';
import { UserModule } from './user/user.module.js';

@Module({
  imports: [UserModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuditLogMiddleware, ApiKeyMiddleware)
      .forRoutes('*');
  }
}
```

---

## 📄 Full Snapshots

### `src/middleware/api-key.middleware.ts`

```ts
import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class ApiKeyMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const apiKey = req.headers['x-api-key'];
    if (!apiKey) {
      throw new UnauthorizedException("Missing API key");
    }
    if (apiKey !== 'secret-key-123') {
      throw new UnauthorizedException("Invalid API key");
    }
    next();
  }
}
```

### `src/app.module.ts`

```ts
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ApiKeyMiddleware } from './middleware/api-key.middleware.js';
import { UserModule } from './user/user.module.js';
import { UserController } from './user/user.controller.js';

@Module({
  imports: [UserModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  // configure middleware for user routes 
  configure(consumer: MiddlewareConsumer) {
    // consumer.apply(ApiKeyMiddleware).forRoutes('*'); - U will use the wildcard if U want it applied to all controllers
    consumer.apply(ApiKeyMiddleware).forRoutes(UserController);
  }
}
```
