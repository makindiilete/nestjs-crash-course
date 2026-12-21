# 🛑 NestJS — Guards (`RoleGuard` Snapshot)

> **Section:** 09 · Guards  
> **Snapshot of:** [role.guard.ts](../../src/guards/role.guard.ts) · [user.controller.ts](../../src/user/user.controller.ts)  
> **Topics:** `CanActivate`, `ExecutionContext`, `UnauthorizedException`, `@UseGuards()`, `app.useGlobalGuards()`, and Role-Based Access Control (RBAC)

---

## 📋 Key Building Blocks

| Piece | Source | What it does |
|---|---|---|
| `@Injectable()` | `@nestjs/common` | Marks the guard as a NestJS provider |
| `CanActivate` | `@nestjs/common` | Interface requiring `canActivate(context)` (returns `boolean`, `Promise<boolean>`, or `Observable<boolean>`) |
| `ExecutionContext` | `@nestjs/common` | Gives access to the underlying request (`context.switchToHttp().getRequest()`) |
| `UnauthorizedException` | `@nestjs/common` | Throws a `401 Unauthorized` response when access is denied |
| `@UseGuards(RoleGuard)` | `@nestjs/common` | Applies the guard to a single route handler or an entire controller |
| `app.useGlobalGuards(...)` | `main.ts` | Applies a guard globally to **every** route in the app |

> 💡 **Takeaway:** A Guard answers one question: **"Should this request proceed?"** It runs **after Middleware** and **before Pipes & the Controller**. Return `true` to allow the request, or `false` / throw an exception (`401 Unauthorized` / `403 Forbidden`) to deny it.

---

## 🔄 Request Lifecycle with Guards

```text
Client Request
      │
      ▼
  Middleware  (e.g. ApiKeyMiddleware)
      │
      ▼
┌─────────────────────────────────────────┐
│                  Guard                  │
│     "Should this request proceed?"      │
│   Checks role / auth / business rules   │
└─────────────────────────────────────────┘
      │                       │
 allow (true)            deny (false / throw)
      │                       │
      ▼                       ▼
    Pipes              401 Unauthorized
(validate input)       (or 403 Forbidden)
      │
      ▼
  Controller / Service
      │
      ▼
   Response
```

---

## 🎭 Roles & When to Use Guards

| Role | Access Level (Example) |
|---|---|
| **Admin** | Full access |
| **Editor** | Can manage content |
| **User** | Can view content |
| **Guest** | No special access |

| Use Case | Example |
|---|---|
| **Authentication** | Ensure the user is logged in (e.g. valid JWT token) |
| **Authorization (RBAC)** | Only an `admin` can delete a user, or only a `checker` can approve a transfer |
| **Business Access Rules** | Ensure the user belongs to the same organization/merchant |

---

## 🧪 Postman Examples

### 1. Missing `role` Header (`DELETE http://localhost:3000/user/1`)

- Header: `x-api-key: secret-key-123` (passes `ApiKeyMiddleware`, fails `RoleGuard`)

```json
// ❌ 401 Unauthorized
{
  "message": "You are not allowed to perform this action",
  "error": "Unauthorized",
  "statusCode": 401
}
```

### 2. Valid `role: admin` Header (`DELETE http://localhost:3000/user/1`)

- Headers:
  - `x-api-key: secret-key-123`
  - `role: admin`

```json
// ✅ 200 OK (wrapped by TransformInterceptor)
{
  "statusCode": 200,
  "message": "Success",
  "data": {
    "message": "User deleted successfully!"
  }
}
```

---

## 🧩 01. Generating a Guard with NestJS CLI

```bash
nest g guard guards/role --flat
```

- Creates `src/guards/role.guard.ts` and `src/guards/role.guard.spec.ts` directly inside `src/guards/` (`--flat` skips creating an extra subfolder).
- Generating a guard does **not** protect any routes automatically—you must attach it with `@UseGuards(...)` or `app.useGlobalGuards(...)`.

## 🧩 02. Three Ways to Apply a Guard

1. **Route-level** (used in this repo on `deleteUser`):
   ```ts
   @UseGuards(RoleGuard)
   @Delete(':id')
   deleteUser(@Param('id', ParseIntPipe) id: number) { ... }
   ```
2. **Controller-level** (protects every route in that controller):
   ```ts
   @UseGuards(JwtAuthGuard)
   @Controller('transfers')
   export class TransferController { ... }
   ```
3. **Global** (protects every route in the app):
   ```ts
   // src/main.ts
   app.useGlobalGuards(new JwtAuthGuard());
   ```

## 🧩 03. Fintech / Banking Example: Transfer Approval Guard (`checker`)

In a maker-checker banking workflow, only a user with the `'checker'` role should be allowed to approve an outgoing transfer:

```ts
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

@Injectable()
export class TransferCheckerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const user = req.user; // set earlier by an AuthGuard (JWT)
    return user?.role === 'checker';
  }
}
```

Applied to the transfer approval route:

```ts
@UseGuards(TransferCheckerGuard)
@Post(':id/approve')
approveTransfer(@Param('id') id: string) {
  return this.transferService.approve(id);
}
```

- Returning `false` denies the request with NestJS's default **`403 Forbidden`** response.

---

## 📄 Full Snapshots

### `src/guards/role.guard.ts`

```ts
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';

@Injectable()
export class RoleGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // get the http request from the user
    const request: Request = context.switchToHttp().getRequest();
    // check the role from the http header
    const role = request.headers['role'];
    if (role !== 'admin') {
      throw new UnauthorizedException('You are not allowed to perform this action')
    }
    return true;
  }
}
```

### `src/user/user.controller.ts`

```ts
import { Controller, Get, Query, Body, Param, Post, Put, Delete, ParseIntPipe, UseGuards } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserService } from './user.service.js';
import { RoleGuard } from '../guards/role.guard.js';

@Controller('user') // Every api request that starts with /user hits here
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  getUsers(@Query('name') name?: string){
    return this.userService.findAllUsers(name)
  }

  @Get(':id')
  getUser(@Param('id', ParseIntPipe) id: number): unknown{
    return this.userService.findOneUser(id)
  }

  @Post()
  createUser(@Body() createUserDto: CreateUserDto){
    return this.userService.createUser(createUserDto);
  }

  @Put(':id')
  updateUser(@Param('id', ParseIntPipe) id: number, @Body() updateUserDto: UpdateUserDto){
    return this.userService.updateUser(id, updateUserDto);
  }
  
  @UseGuards(RoleGuard)
  @Delete(':id')
  deleteUser(@Param('id', ParseIntPipe) id: number){
    return this.userService.deleteUser(id);
  }
}
```
