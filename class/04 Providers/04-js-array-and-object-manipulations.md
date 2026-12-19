# 🧰 JavaScript Array & Object Manipulations

> **Section:** 04 · Providers (In-Memory CRUD before Database)  
> **Source File:** [user.service.ts](../../src/user/user.service.ts)  
> **Topics:** `filter`, `find`, `findIndex`, object spread (`...`), `push`, `splice`, `map`, `some`, `every`, `reduce`, `sort` / `toSorted`, and `includes`

---

## 📋 Quick Cheat Sheet

| Method | What it does | Returns | Mutates original? |
|---|---|---|---|
| `filter()` | Keeps every item matching a condition | New array (or `[]`) | ❌ No |
| `find()` | Stops at the **first** matching item | The item (or `undefined`) | ❌ No |
| `findIndex()` | Stops at the **first** matching item's position | Index `number` (or `-1`) | ❌ No |
| `map()` | Transforms every item into a new shape | New array (same length) | ❌ No |
| `some()` | Checks if **at least one** item matches | `true` / `false` | ❌ No |
| `every()` | Checks if **all** items match | `true` / `false` | ❌ No |
| `includes()` | Checks if a value exists in an array/string | `true` / `false` | ❌ No |
| `reduce()` | Combines all items into one value/object | Any value | ❌ No |
| `push()` | Adds item(s) to the end | New length | ✅ Yes |
| `splice()` | Removes/replaces items at an index | Array of removed items | ✅ Yes |
| `sort()` | Sorts items in place | Same array (sorted) | ✅ Yes |
| `toSorted()` | Returns a sorted copy (ES2023+) | New sorted array | ❌ No |

> 💡 **Takeaway:** Memorize the **return value** and **whether it mutates**. That alone prevents 90% of bugs and interview mistakes.

---

## 🔍 01. `filter()` — Search & Filter (`findAllUsers`)

`filter()` loops through **every** item and keeps the ones where your callback returns `true`. It **always** returns a brand new array (`[]` if nothing matches) and never changes the original.

```ts
const users = [
    { id: '1', name: 'John Doe', email: 'john.doe@example.com' },
    { id: '2', name: 'Jane Doe', email: 'jane.doe@example.com' },
];

// Used in UserService.findAllUsers()
const name = 'john';
users.filter(user => user.name.toLowerCase().includes(name.toLowerCase()));
// -> [{ id: '1', name: 'John Doe', email: 'john.doe@example.com' }]

users.filter(user => user.name.toLowerCase().includes('zzz'));
// -> []  (empty array, never null or undefined)
```

### 🎯 Common interview scenario: Search input filtering a table
Match against multiple fields and trim extra spaces:

```ts
const query = searchInput.trim().toLowerCase();

const filteredRows = users.filter(
    user =>
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query),
);
```

### Removing an item without mutating (`deleteUser`)
```ts
// Keeps every user whose id is NOT the one we want to delete
this.users = this.users.filter(user => user.id !== id);
```

> 💡 **Takeaway:** Use `filter()` whenever you might get **0, 1, or many** results—search bars, active records, or removing items cleanly.

---

## 🎯 02. `find()` — Get One Item (`findOneUser`)

`find()` loops until it hits the **first** item that returns `true`, then **stops immediately**. It returns that item—or `undefined` if nothing matches.

```ts
// Used in UserService.findOneUser()
const user = this.users.find(user => user.id === '1');
// -> { id: '1', name: 'John Doe', email: 'john.doe@example.com' }

const missing = this.users.find(user => user.id === '99');
// -> undefined
```

| Need | Use |
|---|---|
| Just one object (e.g. `GET /user/:id`) | `find()` → object or `undefined` |
| A list of matches (e.g. `GET /user?name=doe`) | `filter()` → array or `[]` |

> 💡 **Takeaway:** Never forget `find()` can return `undefined`. Always guard with `if (user)` (or return a 404 / message) before reading `user.name`.

---

## 🛠️ 03. `findIndex()` + Object Spread — Update One Item (`updateUser`)

### Step 1: Locate the slot with `findIndex()`
`findIndex()` works like `find()`, except instead of returning the object, it returns its **position** (`0`, `1`, `2`...)—or **`-1`** if not found.

```ts
const index = this.users.findIndex(user => user.id === id);
if (index === -1) return null; // ALWAYS check for -1!
```

> ⚠️ **Gotcha:** `-1` is truthy in JavaScript (`if (-1)` runs!). Always compare explicitly with `index === -1`.

### Step 2: Merge with object spread (`...`)
Because `UpdateUserDto` uses `PartialType(CreateUserDto)`, `name` and `email` are optional (`string | undefined`). Assigning with `=` **replaces** the entire object at `this.users[index]`—it does **not** patch it.

```ts
// Existing user at this.users[0]:
// { id: '1', name: 'John Doe', email: 'john.doe@example.com' }
// Incoming payload:
// updateUserDto = { name: 'John Smith' }

// ❌ Previous code — replaces whole object!
//    Wipes out `email` at runtime AND causes TS2322 at compile time
this.users[index] = { id: this.users[index].id, ...updateUserDto };
// -> { id: '1', name: 'John Smith' }

// ✅ Fixed code — spread existing user FIRST, then incoming changes
this.users[index] = { ...this.users[index], ...updateUserDto };
// -> { id: '1', name: 'John Smith', email: 'john.doe@example.com' }
```

### Why TypeScript complained before
```text
this.users type:    { id: string; name: string; email: string }[]   ← required strings
updateUserDto type: { name?: string | undefined; email?: string | undefined }

{ id: this.users[index].id, ...updateUserDto }
  └─ id:    string               ✅
  └─ name:  string | undefined   ❌ TS2322 (might be undefined)
  └─ email: string | undefined   ❌ TS2322 (might be undefined)

{ ...this.users[index], ...updateUserDto }
  └─ starts with guaranteed { id: string; name: string; email: string } ✅
  └─ overwrites only the properties present in updateUserDto            ✅
```

### Bonus: Immutable update with `map()` (no `findIndex` needed)
Very popular in React / Redux / functional code:

```ts
this.users = this.users.map(user =>
    user.id === id ? { ...user, ...updateUserDto } : user,
);
```

> 💡 **Takeaway:** Spread order matters! **Existing object first, updates second.** Later keys always overwrite earlier keys.

---

## ➕ 04. Adding Items (`createUser`)

```ts
// Mutable (what UserService currently does)
const newUser = { id: (this.users.length + 1).toString(), ...createUserDto };
this.users.push(newUser);

// Immutable (creates a brand new array — great for React state)
this.users = [...this.users, newUser];
```

> ⚠️ **Real-world note:** Using `this.users.length + 1` breaks after deletions (deleting ID `'2'` from 3 users makes the next user ID `'3'`—a duplicate!). Real apps use a UUID (`crypto.randomUUID()`) or let the database auto-increment.

---

## 🗑️ 05. Deleting Items: `filter()` vs `splice()`

```ts
// ✅ Clean & non-mutating — recommended
this.users = this.users.filter(user => user.id !== id);

// ⚙️ Mutating in place with findIndex() + splice()
const index = this.users.findIndex(user => user.id === id);
if (index !== -1) {
    this.users.splice(index, 1); // remove 1 item starting at `index`
}
```

---

## 🚀 06. Beyond `UserService` — 5 More Everyday Array Methods

### `map()` — Transform / reshape every item
Always returns a **new array of the exact same length**.

```ts
const emails = users.map(u => u.email);
// -> ['john.doe@example.com', 'jane.doe@example.com']

const labels = users.map(u => ({ value: u.id, label: u.name }));
// -> [{ value: '1', label: 'John Doe' }, { value: '2', label: 'Jane Doe' }]
```

### `some()` & `every()` — Boolean checks
- `some()` → `true` if **at least one** item matches.
- `every()` → `true` if **all** items match.

```ts
const emailTaken = users.some(u => u.email === 'john.doe@example.com'); // true
const allHaveEmail = users.every(u => Boolean(u.email));                // true
```

### `reduce()` — Roll an array into one value (sum, count, lookup map)
```ts
const prices = [100, 250, 50];
const total = prices.reduce((sum, price) => sum + price, 0);
// -> 400

// Convert array to lookup object by id (O(1) reads!)
const usersById = users.reduce<Record<string, User>>((acc, user) => {
    acc[user.id] = user;
    return acc;
}, {});
// -> { '1': { id: '1', ... }, '2': { id: '2', ... } }
```

### `sort()` / `toSorted()` — Ordering lists
`sort()` **mutates** the array in place. Prefer copying first (`[...users].sort(...)`) or using `toSorted()`.

```ts
// Sort alphabetically by name (non-mutating)
const byName = [...users].sort((a, b) => a.name.localeCompare(b.name));

// Sort numbers ascending (NOTE: default .sort() sorts as strings! [10, 2]!)
const nums = [10, 2, 30];
[...nums].sort((a, b) => a - b); // -> [2, 10, 30]
```

### `includes()` — Quick membership check
```ts
const allowedRoles = ['admin', 'editor'];
allowedRoles.includes('editor'); // true
allowedRoles.includes('guest');  // false
```

---

## 🧩 07. Full Pattern Flow Summary

```text
GET    /user?name=john  ──► filter()            ──► User[]   (0, 1, or many)
GET    /user/:id        ──► find()              ──► User | undefined
POST   /user            ──► { id, ...dto } + push() / [...arr, item]
PUT    /user/:id        ──► findIndex() + { ...arr[i], ...dto }
DELETE /user/:id        ──► filter(u => u.id !== id)
```

> 💡 **When we move to a database:** These methods map directly to SQL — `filter()` ≈ `WHERE`, `find()` ≈ `WHERE id = ? LIMIT 1`, `map()` ≈ `SELECT col`, `sort()` ≈ `ORDER BY`, `reduce()` ≈ `SUM/COUNT/GROUP BY`.
