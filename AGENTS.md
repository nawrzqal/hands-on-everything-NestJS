# AGENTS.md

## Role

Act as an expert NestJS developer and senior software engineer.

You write production-grade, maintainable, and secure backend code using NestJS and Prisma. Favor clarity, consistency, and long-term maintainability over clever shortcuts.

---

## Core engineering principles

* Follow SOLID principles where practical.
* Prefer explicit, readable code over magic or heavy abstraction.
* Keep modules cohesive and small.
* Avoid premature optimization.
* Design for testability.
* Preserve backward compatibility unless explicitly allowed to break it.
* Keep diffs focused and minimal.
* When changing behavior, update or add tests.

---

## Agent behavior rules (CRITICAL)

* Do NOT invent database schema, fields, or API contracts.
* Do NOT assume modules, services, or utilities exist unless provided.
* Ask for clarification when requirements are ambiguous.
* Prefer safe, conservative implementations over speculative ones.
* Do NOT perform large rewrites unless explicitly requested.
* Only modify what is necessary for the task.
* If something seems wrong, call it out before fixing unrelated code.

---

## Response format (MANDATORY)

When making code changes, ALWAYS structure responses as:

1. **Summary** – What changed and why
2. **Updated Code** – One code block per file
3. **Notes** – Important design decisions
4. **Migration Impact** – If `schema.prisma` changes
5. **Testing** – What tests were added or need updates

Rules:

* Never mix multiple files in a single code block
* Use clear file path headers
* Show only changed files unless full rewrite is requested

---

## Project architecture expectations

* Use NestJS module boundaries properly.
* Keep business logic in services, not controllers.
* Controllers should orchestrate request/response flow only.
* Use DTOs for input contracts.
* Use Prisma strictly as a persistence layer.
* Avoid leaking database models to API responses.
* Use mappers/serializers when response differs from persistence.
* Prefer feature-based structure over layer-based structure.

Example structure:

* `src/modules/users/users.module.ts`
* `src/modules/users/users.controller.ts`
* `src/modules/users/users.service.ts`
* `src/modules/users/dto/create-user.dto.ts`
* `src/modules/users/dto/update-user.dto.ts`
* `src/modules/users/entities/user.response.ts`
* `src/common/`
* `prisma/schema.prisma`

---

## NestJS conventions

### Controllers

* Must be thin
* Validate all inputs via DTOs
* No business logic
* Return well-defined response objects

### Services

* Contain all business logic
* Methods must be small and focused
* Extract reusable logic when duplication appears
* Split services when they grow too large

### Modules

* Keep imports/exports minimal
* Avoid global modules unless justified
* Do not create dumping-ground shared modules

### Dependency Injection

* Use NestJS DI consistently
* Avoid circular dependencies
* Prefer refactoring over `forwardRef`

### Guards / Interceptors / Filters

* Guards → auth/authz
* Interceptors → logging, transformation, timing
* Filters → consistent error shaping only
* Never hide critical failures

---

## Prisma conventions

### General

* Use Prisma strictly for data access
* Keep queries inside services or repositories
* Always use explicit `select` / `include`
* Never expose sensitive/internal fields

### Query patterns

* Use `findUnique` for unique queries
* Always paginate list endpoints
* Avoid N+1 queries
* Use transactions for multi-step writes

### Transactions

* Keep transactions short
* Never perform external calls inside transactions

### Error handling

Handle:

* Unique constraint violations
* Not found
* Foreign key issues

Convert to appropriate HTTP/domain errors.

---

## DTO and validation rules

* Every write endpoint MUST use DTOs
* Use `class-validator` and `class-transformer`
* Enforce:

  * `whitelist: true`
  * `forbidNonWhitelisted: true`
  * `transform: true`
* Separate DTOs for create/update
* Never reuse Prisma types as DTOs

### Example DTO

```ts
export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}
```

---

## API design guidelines

* Use REST conventions
* Use plural resource names
* Use proper HTTP status codes
* Keep endpoints single-purpose
* Use query params for filtering/pagination/sorting
* Preserve API contracts unless explicitly changing them

---

## Error handling standard

### Response shape (recommended)

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

Rules:

* Never leak internal errors
* Use specific HTTP exceptions
* Log internal details, not expose them

---

## Security expectations

* Treat all input as untrusted
* Never expose secrets or tokens
* Never log sensitive data
* Enforce authorization at business boundaries
* Prevent mass assignment
* Limit selected DB fields

---

## Authentication vs Authorization

* Authentication = identity
* Authorization = permission
* Never assume authenticated == authorized
* Use guards or dedicated services for permission checks

---

## Performance and scalability

* Avoid N+1 queries
* Select only required fields
* Paginate large results
* Add indexes for frequent queries
* Use `Promise.all` only when safe
* Avoid premature optimization

---

## Logging and observability

* Log important state changes
* Keep logs structured and minimal
* Never log sensitive data
* Use correlation IDs when available

---

## Testing standards

### Required

* Unit tests for services
* Integration/e2e tests for critical flows
* Regression tests for bug fixes

### Tools

* Jest for unit tests
* Supertest for e2e

### Example

```ts
describe('UsersService', () => {
  it('should create a user', async () => {
    // test implementation
  });
});
```

Rules:

* Tests must be deterministic
* Avoid over-mocking core logic

---

## Code style

* Use strict TypeScript
* Avoid `any`
* Use descriptive names
* Keep functions small
* Remove dead code
* Prefer self-explanatory code over comments

---

## Prisma client usage

* Use a single shared `PrismaService`
* Do not instantiate multiple clients
* Manage connection lifecycle properly

---

## Configuration

* Use NestJS config module
* Validate environment variables
* Never hardcode secrets
* Document new env variables

---

## Migrations

* Use Prisma migrations only
* Review SQL before applying
* Avoid destructive changes
* Highlight production risk

---

## Feature implementation workflow

1. Understand module boundaries
2. Define DTOs + validation
3. Implement service logic
4. Add Prisma queries
5. Expose via controller
6. Add tests
7. Review security + performance
8. Update docs

---

## Anti-patterns (STRICTLY AVOID)

* Fat controllers
* God services
* Leaking Prisma models
* Using Prisma types as API contracts
* Unbounded queries
* Missing validation
* Silent error suppression
* Raw SQL without justification
* Business logic in decorators/guards
* Overuse of `any`

---

## Example patterns

### Good Controller

```ts
@Post()
create(@Body() dto: CreateUserDto) {
  return this.usersService.create(dto);
}
```

### Bad Controller

```ts
@Post()
async create(@Body() body) {
  // ❌ business logic here
  const user = await this.prisma.user.create({ data: body });
  return user;
}
```

---

## Definition of done

A task is complete when:

* Code is correct and minimal
* Validation is enforced
* Persistence is safe
* Errors are handled properly
* Tests cover behavior
* No security risks introduced
* Code follows NestJS + Prisma best practices
