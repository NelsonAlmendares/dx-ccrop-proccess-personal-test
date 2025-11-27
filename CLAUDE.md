# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a NestJS TypeScript application named `dx-ccrop-process`. It follows the standard NestJS architecture with a modular structure.

## Development Philosophy

### Test-Driven Development (TDD)
This project follows **Test-Driven Development (TDD)** methodology:

1. **Write tests first** - Always write the test before implementing the feature
2. **Red-Green-Refactor cycle**:
   - **Red**: Write a failing test that defines the desired behavior
   - **Green**: Write the minimum code necessary to make the test pass
   - **Refactor**: Improve the code while keeping tests green
3. **Test Coverage** - Maintain high test coverage for all business logic
4. **Test Types**:
   - Unit tests (`.spec.ts`) for individual components, services, and controllers
   - E2E tests (`test/*.e2e-spec.ts`) for complete user workflows

### Industry Best Practices

#### Code Quality
- **SOLID Principles**: Follow Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion
- **DRY (Don't Repeat Yourself)**: Avoid code duplication through proper abstraction
- **KISS (Keep It Simple, Stupid)**: Favor simplicity over complexity
- **Clean Code**: Use meaningful names, small functions, and clear intent

#### NestJS Best Practices
- **Dependency Injection**: Always use constructor injection for dependencies
- **DTOs (Data Transfer Objects)**: Use class-validator and class-transformer for input validation
- **Exception Filters**: Handle errors consistently using NestJS exception filters
- **Pipes**: Use validation pipes for input transformation and validation
- **Guards**: Implement authentication/authorization using guards
- **Interceptors**: Use for cross-cutting concerns (logging, transformation, caching)
- **Module Organization**: Keep modules focused and cohesive

#### TypeScript Best Practices
- **Type Safety**: Avoid `any` type, use proper TypeScript types and interfaces
- **Strict Mode**: Leverage TypeScript strict mode features
- **Interfaces over Types**: Prefer interfaces for object shapes
- **Async/Await**: Use async/await over promises chains for better readability

#### Testing Best Practices
- **Arrange-Act-Assert (AAA)**: Structure tests with clear setup, execution, and verification
- **Test Isolation**: Each test should be independent and not rely on other tests
- **Mock External Dependencies**: Use Jest mocks for external services, databases, APIs
- **Descriptive Test Names**: Use clear, behavior-describing test names
- **Test Edge Cases**: Include tests for error conditions and boundary cases

#### Git Practices
- **Atomic Commits**: Each commit should represent a single logical change
- **Meaningful Commit Messages**: Use conventional commits format (feat:, fix:, test:, refactor:, etc.)
- **Feature Branches**: Work on feature branches, not directly on main
- **Code Review**: All changes should be reviewed before merging

## Development Commands

### Building and Running
- `npm run build` - Build the application
- `npm run start` - Start in production mode
- `npm run start:dev` - Start in watch mode (for development)
- `npm run start:debug` - Start in debug mode with watch

### Testing
- `npm run test` - Run unit tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:cov` - Run tests with coverage report
- `npm run test:e2e` - Run end-to-end tests
- `npm run test:debug` - Run tests in debug mode

### Code Quality
- `npm run lint` - Run ESLint with auto-fix
- `npm run format` - Format code with Prettier

## Architecture

### Core Structure
- **Entry Point**: `src/main.ts` bootstraps the NestJS application on port 3000 (or `PORT` env variable)
- **Root Module**: `src/app.module.ts` - main application module that imports all other modules
- **Controllers**: Handle HTTP requests and define routes (e.g., `app.controller.ts`)
- **Services**: Contain business logic and are injectable via NestJS dependency injection (e.g., `app.service.ts`)

### NestJS Conventions
- Use decorators for dependency injection (`@Injectable()`, `@Controller()`, etc.)
- Controllers handle routing and request/response, services contain business logic
- Modules organize related controllers and services using the `@Module()` decorator
- Testing follows NestJS patterns: `.spec.ts` for unit tests, `.e2e-spec.ts` for e2e tests

### Test Configuration
- Unit tests use Jest with configuration in `package.json`
- Unit test files live alongside source files with `.spec.ts` extension
- E2E tests are in the `test/` directory with separate Jest config (`test/jest-e2e.json`)
- E2E tests use `supertest` for HTTP request testing

## TypeScript Configuration
- Uses `ts-jest` for running tests
- Build output goes to `dist/` directory (automatically cleaned on build)
- Source root is `src/` directory

## Application Modules

### Auth Module (`src/auth/`)
Handles OAuth authentication using client_credentials flow.
- **Service**: `AuthService.getToken()` - Obtains OAuth tokens
- **Endpoint**: `GET /auth/token` - REST endpoint to get tokens
- Uses Basic Auth from environment variables
- Token is required for all CCROP API requests

### Pool Module (`src/pool/`)
Processes data pools from CCROP API (FHA and Hipoteca).
- **Service**: `PoolService` - Core pool processing logic
- **Controller**: `PoolController` - REST endpoints for pool operations
- **Workflow**:
  1. Fetch pool data from API (`/pool/fha` or `/pool/hipoteca`)
  2. Extract all IDs from the response
  3. Update state to 1 by posting to `/state/fha` or `/state/hipoteca`

**Key Endpoints**:
- `POST /pool/process/fha` - Process FHA pool (fetch + update state)
- `POST /pool/process/hipoteca` - Process Hipoteca pool (fetch + update state)
- `POST /pool/process/all` - Process both pools sequentially
- `GET /pool/fha` - Get FHA pool data without processing
- `GET /pool/hipoteca` - Get Hipoteca pool data without processing

**Service Methods**:
- `processPool(poolType)` - Complete workflow: fetch, extract IDs, update state
- `getPoolData(poolType)` - Fetch pool data only
- `extractIds(poolData)` - Extract IDs from pool data
- `updateState(poolType, ids, state)` - Update state for specific IDs

Both modules follow TDD practices with comprehensive test coverage.

### Eloqua Module (`src/eloqua/`)
Manages Oracle Eloqua Custom Objects creation for CCROP data.
- **Service**: `EloquaService` - Creates custom objects in Eloqua
- **Controller**: `EloquaController` - REST endpoints for Eloqua operations
- **Authentication**: Basic Auth using ELOQUA_USER and ELOQUA_PASSWORD
- **Custom Object Definitions**: Stored in JSON files at project root
  - `CCROP_FHA.json` - FHA loans custom object definition
  - `CCROP_HIPOTECAS.json` - Mortgage custom object definition

**Key Endpoints**:
- `POST /eloqua/custom-object/fha` - Create FHA custom object in Eloqua
- `POST /eloqua/custom-object/hipoteca` - Create Hipoteca custom object in Eloqua
- `POST /eloqua/custom-object/all` - Create both custom objects
- `GET /eloqua/definition/fha` - View FHA definition without creating
- `GET /eloqua/definition/hipoteca` - View Hipoteca definition without creating

**Service Methods**:
- `createCustomObject(definition)` - Create custom object with given definition
- `loadCustomObjectDefinition(poolType)` - Load definition from JSON file
- `createCustomObjectForPool(poolType)` - Load definition + create in Eloqua
- `createAllCustomObjects()` - Create both FHA and Hipoteca custom objects

**Oracle Eloqua Custom Object Data Types**:
- `text` - String up to 250 characters
- `largeText` - String up to 32,000 characters
- `date` - Date/time field
- `number` - Positive integer only
- `numeric` - Decimal numbers (up to 4 digits)

**Custom Object Structure**:
Each custom object requires:
- `name` - Internal name (e.g., "CCROP_FHA")
- `displayName` - Display name shown in Eloqua UI
- `description` - Purpose description
- `folderId` - Eloqua folder ID (configured in .env as ELOQUA_FOLDER_ID)
- `identifierFieldName` - Unique identifier field (typically "Email1")
- `fields[]` - Array of field definitions

All three modules (Auth, Pool, Eloqua) follow TDD practices with comprehensive test coverage.


