# 🎮 NestJS — Controllers (Before Moving Logic to Services)

> **Section:** 03 · Controller  
> **Snapshot of:** `class/03 Controller/user.controller.ts` (before refactoring logic into `UserService`)  
> **Topics:** `@Controller`, `@Get`, `@Post`, `@Put`, `@Query`, `@Param`, `@Body`, DTOs, and JSON serialization

---

## 📋 Route Overview

| Decorator | HTTP Route | Parameter Decorator | Purpose |
|---|---|---|---|
| `@Get()` | `GET /user?name=...` | `@Query('name')` | Return all users, optionally filtered by name |
| `@Get(':id')` | `GET /user/:id` | `@Param('id')` | Return a single user by route ID |
| `@Post()` | `POST /user` | `@Body()` | Create a new user from JSON payload |
| `@Put(':id')` | `PUT /user/:id` | `@Param('id')`, `@Body()` | Update an existing user by ID |

> 💡 **Takeaway:** A **Controller** is just the HTTP entry point—it receives requests and returns responses. Once you introduce **Providers / Services** (Section 04), business logic moves out of the controller into `UserService`.

---

## 🧭 01. `@Controller('user')` — Base Path

- Sets the base path, so every method inside is prefixed with `/user`.
- Method-level decorators (`@Get`, `@Post`, `@Put`...) define which HTTP method and sub-path each handler answers.
- NestJS discovers the controller automatically because `UserModule` lists it in its `controllers` array.
- Whatever a controller method returns is automatically serialized to JSON and sent as the HTTP response body.

---

## 🔍 02. `GET /user` — Query Parameters (`@Query`)

- `@Query('name')` pulls `?name=...` out of the URL query string.
  - For `GET /user?name=john`, `name` is `"john"`.
  - If omitted, `name` is `undefined`.
- In this early snapshot, placeholder data lived right inside the controller and filtered with `Array.prototype.filter()`.

---

## 🎯 03. `GET /user/:id` — Route Parameters (`@Param`)

- `:id` matches any single path segment (`/user/1`, `/user/42`, `/user/abc`).
- `@Param('id')` extracts that segment as a **`string`**, even when it looks like a number (like `"1"`).

---

## ➕ 04. `POST /user` — Request Body & DTOs (`@Body`)

- `@Body()` receives the whole JSON request body and parses it into `CreateUserDto`.
- A **DTO (Data Transfer Object)** defines the expected shape and, with `class-validator`, validates incoming data.

---

## 🛠️ 05. `PUT /user/:id` — Combining `@Param` & `@Body`

- `@Param('id')` grabs `:id` from the URL path.
- `@Body()` grabs the JSON payload into `UpdateUserDto`.
- The spread operator (`...updateUserDto`) copies the DTO's fields into the object alongside `id`.

---

## 📄 Full Snapshot (`user.controller.ts`)

```ts
import { Controller, Get, Query, Body, Param, Post, Put } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Controller('user')
export class UserController {
  @Get()
  getUsers(@Query('name') name: string) {
    // Placeholder data — moved to UserService in Section 04
    const users = [
      {
        id: 1,
        name: 'John Doe',
        email: 'john.doe@example.com',
      },
      {
        id: 2,
        name: 'Jane Doe',
        email: 'jane.doe@example.com',
      },
    ];

    if (name) {
      return users.filter((user) =>
        user.name.toLowerCase().includes(name.toLowerCase()),
      );
    }
    return users;
  }

  @Get(':id')
  getUserById(@Param('id') id: string) {
    return { id, name: 'Emeka' };
  }

  @Post()
  createUser(@Body() createUserDto: CreateUserDto) {
    return { createUserDto, message: 'User created successfully!' };
  }

  @Put(':id')
  updateUser(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return {
      data: { id, ...updateUserDto },
      message: 'User updated successfully!',
    };
  }
}
```
