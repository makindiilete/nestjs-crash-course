# 🔁 NestJS — Interceptors (`TransformInterceptor` Snapshot)

> **Section:** 06 · Interceptors  
> **Snapshot of:** [transform.interceptor.ts](../../src/utils/transform.interceptor.ts) · [main.ts](../../src/main.ts)  
> **Topics:** `NestInterceptor`, `ExecutionContext`, `CallHandler`, RxJS `Observable` / `pipe` / `map`, Express `Response`, and `app.useGlobalInterceptors()`

---

## 📋 Key Building Blocks

| Piece | Source | What it does |
|---|---|---|
| `@Injectable()` | `@nestjs/common` | Marks the class as a NestJS provider/interceptor |
| `NestInterceptor` | `@nestjs/common` | Interface requiring the `intercept(context, next)` method |
| `ExecutionContext` | `@nestjs/common` | Gives access to the underlying request/response (HTTP, WS, RPC) |
| `switchToHttp().getResponse<Response>()` | Express | Pulls the typed Express `Response` so we can read `statusCode` |
| `CallHandler` / `next.handle()` | `@nestjs/common` | Calls the route handler and returns its response as an RxJS `Observable` |
| `pipe(map(...))` | `rxjs` | Transforms the emitted value *after* the route handler finishes |
| `app.useGlobalInterceptors(...)` | `main.ts` | Registers the interceptor globally for **every** route in the app |

> 💡 **Takeaway:** Interceptors wrap around your route handlers. Here, `TransformInterceptor` guarantees every successful HTTP response shares one consistent envelope: `{ statusCode, message, data }`.

---

## 🔄 Request / Response Flow

```text
Incoming Request
      │
      ▼
TransformInterceptor.intercept(context, next)
      ├── Reads HTTP response.statusCode (falls back to 200)
      └── Calls next.handle() ──► Controller / Service runs
                                        │
                                  raw return value (data)
                                        │
                                        ▼
                            .pipe(map(data => ({
                              statusCode,
                              message: 'Success',
                              data,
                            })))
                                        │
                                        ▼
                            Consistent JSON Response
```

---

## 📦 Before vs. After Response Shape

```json
// ❌ Without TransformInterceptor (raw controller return)
{
  "id": "1",
  "name": "John Doe",
  "email": "john.doe@example.com"
}

// ✅ With TransformInterceptor (global envelope)
{
  "statusCode": 200,
  "message": "Success",
  "data": {
    "id": "1",
    "name": "John Doe",
    "email": "john.doe@example.com"
  }
}
```

---

## 🧩 01. Why `next.handle().pipe(map(...))`?

In NestJS, `next.handle()` does **not** return the raw data directly—it returns an **RxJS `Observable`**.
- `pipe()` lets you attach operators to that stream.
- `map()` (from `rxjs`, **not** `Array.prototype.map`) runs once the route handler emits its result and wraps it in `{ statusCode, message: 'Success', data }`.

## 🧩 02. Why `response.statusCode ?? 200`?

- The nullish coalescing operator (`??`) uses `200` only if `response.statusCode` is `null` or `undefined`.
- Otherwise it preserves whatever status code NestJS / Express set (for example, `201` on `POST` routes).

## 🧩 03. Global Registration in `main.ts`

```ts
app.useGlobalInterceptors(new TransformInterceptor());
```

- Applies `TransformInterceptor` to **every** controller and route in the app without needing `@UseInterceptors(...)` on each controller or method.
- Note: Using `new TransformInterceptor()` in `main.ts` works because it currently has **no constructor dependencies**. If it later needs injected services (e.g. `LoggerService`), register it via `APP_INTERCEPTOR` in `AppModule` instead.

---

## 📄 Full Snapshots

### `src/utils/transform.interceptor.ts`

```ts
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';
import {Response} from 'express'

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const response = context.switchToHttp().getResponse<Response>();
    const statusCode = response.statusCode ?? 200;
    return next.handle().pipe(
      map((data: T) => ({
        statusCode,
        message: 'Success',
        data
      }))
    )
  }
}
```

### `src/main.ts`

```ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { TransformInterceptor } from './utils/transform.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalInterceptors(new TransformInterceptor());
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
```
