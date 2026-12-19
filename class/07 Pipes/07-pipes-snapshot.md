# 🔧 NestJS — Pipes (`ParseIntPipe` & `ValidationPipe` Snapshot)

> **Section:** 07 · Pipes  
> **Snapshot of:** [main.ts](../../src/main.ts) · [create-user.dto.ts](../../src/user/dto/create-user.dto.ts) · [user.controller.ts](../../src/user/user.controller.ts) · [user.service.ts](../../src/user/user.service.ts) · [tsconfig.json](../../tsconfig.json)  
> **Topics:** `PipeTransform`, `ParseIntPipe`, `ValidationPipe`, `class-validator`, `class-transformer`, DTO validation, and `app.useGlobalPipes()`

---

## 📋 Key Building Blocks

| Piece | Source | What it does |
|---|---|---|
| `PipeTransform` | `@nestjs/common` | Interface implemented by all pipes (`transform(value, metadata)`) |
| `ParseIntPipe` | `@nestjs/common` | Converts a route/query param string into a `number`, or throws `400 Bad Request` |
| `ValidationPipe` | `@nestjs/common` | Validates & transforms incoming payloads (DTOs) before the controller runs |
| `class-validator` | npm package | Provides validation decorators like `@IsString()`, `@MinLength()`, `@IsEmail()` |
| `class-transformer` | npm package | Converts plain incoming JSON objects into instances of your DTO class |
| `app.useGlobalPipes(...)` | `main.ts` | Registers a pipe globally for **every** route in the app |

> 💡 **Takeaway:** Route params are always strings, and users can send unexpected request bodies (e.g. `"age": "I am Twenty"`, `"email": "john.com"`). Pipes **transform** and **validate** incoming data *before* it ever reaches your controller.

---

## 🔄 Request Flow with Pipes

```text
Incoming Request
      │
      ▼
   NestJS (Routing)
      │
      ▼
┌─────────────────────────────────────────┐
│                 Pipes                   │
│                                         │
│   Transform ──────────► Validate        │
│   ("123" → 123,         (DTO rules,     │
│    JSON → DTO)           @IsEmail)      │
└─────────────────────────────────────────┘
      │                       │
   valid                   invalid
      │                       │
      ▼                       ▼
  Controller          400 Bad Request
 (your logic)        (with error details)
      │
      ▼
   Response
```

---

## 🧰 Common Built-in Pipes & Decorators

### Built-in Pipes (`@nestjs/common`)

| Pipe | What it does |
|---|---|
| `ValidationPipe` | Validates a DTO using `class-validator` (and transforms via `class-transformer`) |
| `ParseIntPipe` | Converts a string param to a `number` (e.g. `"123"` → `123`) |
| `ParseBoolPipe` | Converts a string to a `boolean` (`"true"` / `"false"`) |
| `ParseUUIDPipe` | Validates a UUID string |
| `ParseArrayPipe` | Ensures the value is an array (can validate items) |
| `DefaultValuePipe` | Provides a default value when input is missing |

### Common `class-validator` Decorators

| Decorator | Rule |
|---|---|
| `@IsString()` | Must be a string |
| `@IsEmail()` | Must be a valid email address |
| `@MinLength(n)` | Minimum string length |
| `@MaxLength(n)` | Maximum string length |
| `@IsNumber()` | Must be a number |
| `@IsBoolean()` | Must be a boolean |
| `@IsOptional()` | Field is optional |
| `@IsNotEmpty()` | Must not be empty |

---

## 🧪 Postman Examples

### 1. `ParseIntPipe` — Invalid Route Param (`GET http://localhost:3000/user/abc`)

```json
// ❌ 400 Bad Request
{
  "message": "Validation failed (numeric string is expected)",
  "error": "Bad Request",
  "statusCode": 400
}
```

### 2. `ValidationPipe` — Invalid Body (`POST http://localhost:3000/user`)

```json
// Request Body
{
  "name": 123,
  "email": 123
}

// ❌ 400 Bad Request
{
  "message": [
    "name must be longer than or equal to 3 characters",
    "name must be a string",
    "email must be an email"
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

### 3. `ValidationPipe` — Valid Body (`POST http://localhost:3000/user`)

```json
// Request Body
{
  "name": "James Doe",
  "email": "lasisi@gmail.com"
}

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

## 🧩 01. Setup: Install Dependencies

```bash
pnpm i class-validator class-transformer
```

- `class-validator` provides the decorators you attach to DTO properties.
- `class-transformer` lets NestJS turn raw JSON into actual DTO class instances.

## 🧩 02. `ParseIntPipe` on Route Params

Route parameters (`:id`) always arrive as strings. Applying `ParseIntPipe` in `UserController`:

```ts
@Get(':id')
getUser(@Param('id', ParseIntPipe) id: number): unknown {
  return this.userService.findOneUser(id);
}
```

- Valid (`GET /user/1`): converts `"1"` → `1` (number) and passes it to `findOneUser(id: number)`.
- Invalid (`GET /user/abc`): automatically returns `400 Bad Request`.
- Because `id` is now a `number`, `UserService` was updated so `User.id`, `users`, `findOneUser`, `createUser`, `updateUser`, and `deleteUser` all use `number` instead of `string`.

## 🧩 03. Global `ValidationPipe` in `main.ts`

```ts
app.useGlobalPipes(new ValidationPipe());
```

- Applies DTO validation across every route in the app.
- Optional config shown in the slides for stricter APIs:
  ```ts
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,            // strip unknown fields
    transform: true,            // use class-transformer
    forbidNonWhitelisted: true, // throw 400 on extra fields
  }));
  ```

---

## 📄 Full Snapshots

### `src/main.ts`

```ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { TransformInterceptor } from './utils/transform.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe());
  app.useGlobalInterceptors(new TransformInterceptor());
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
```

### `src/user/dto/create-user.dto.ts`

```ts
import { IsEmail, IsString, MinLength } from "class-validator";

export class CreateUserDto {
  @IsString()
  @MinLength(3)
  name: string;

  @IsEmail()
  email: string;
}
```

### `src/user/user.controller.ts`

```ts
import { Controller, Get, Query, Body, Param, Post, Put, Delete, ParseIntPipe } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserService } from './user.service.js';

@Controller('user')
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

  @Delete(':id')
  deleteUser(@Param('id', ParseIntPipe) id: number){
    return this.userService.deleteUser(id);
  }
}
```

### `tsconfig.json` (changes in this session)

```diff
-    "module": "nodenext",
-    "moduleResolution": "nodenext",
-    "resolvePackageJsonExports": true,
+    "module": "Node16",
+    "moduleResolution": "node16",
+    // "resolvePackageJsonExports": true,
     "esModuleInterop": true,
-    "isolatedModules": true,
+    // "isolatedModules": true,
```
