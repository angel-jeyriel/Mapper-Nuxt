# Mapper — Web Frontend

**An interactive geospatial mapping platform for plotting, measuring, and managing real-world land boundaries.**

Mapper is a web-based mapping application designed to help users digitally map land parcels, venues, and other real-world spaces using interactive satellite imagery.

Users will be able to mark boundary points directly on a map, create polygon representations of physical locations, calculate their surface areas, and securely manage multiple saved parcels from a personal dashboard.

The frontend is built with **Nuxt 4**, while the backend is powered by **Laravel Rust**, with PostgreSQL and PostGIS providing spatial data storage and geospatial processing.

> **Project status:** In active development.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Core Features](#core-features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Development](#development)
- [Testing](#testing)
- [Production Build](#production-build)
- [Related Repository](#related-repository)
- [Roadmap](#roadmap)

## Project Overview

Mapper aims to provide an accessible digital alternative for plotting and measuring land boundaries.

Through an interactive satellite map, users can select geographical points representing the corners of a physical location. These points form a closed polygon representing the land parcel.

The application will provide real-world area measurements, allowing users to understand the approximate size of a mapped location in:

- Square metres (m²)
- Hectares (ha)
- Acres

Each user will have a private workspace where multiple land parcels can be created, labelled, viewed, edited, and managed.

The architecture is API-first, allowing the same backend to support additional clients in the future, including a potential Flutter mobile application.

## Core Features

The following describes the intended product capabilities. Features are subject to implementation as development progresses.

### 1. Interactive Boundary Mapping
- Interactive satellite map.
- Click-to-plot geographical boundary points.
- Real-time polygon rendering.
- Visual boundary markers and connecting lines.
- Ability to adjust plotted points.
- Undo and clear drawing operations.

### 2. Geospatial Measurements
- Automatic polygon area calculation.
- Measurements in square metres, hectares, and acres.
- Polygon geometry validation.
- Real-world spatial calculations powered by PostGIS.

### 3. Parcel Management
- Create and save multiple land parcels.
- Assign titles and descriptions to parcels.
- View previously saved boundaries.
- Edit existing parcel geometry and information.
- Delete unwanted parcels.
- Private, user-scoped parcel management.

### 4. User Authentication
- User registration and login.
- Authenticated API communication.
- Secure access to personal parcel records.

### 5. Responsive Interface
- Responsive desktop and mobile browser experience.
- Interactive map controls.
- Parcel dashboard and management interface.

## Technology Stack

| Technology | Purpose |
|---|---|
| Nuxt 4 | Frontend framework |
| Vue 3 | Component-based UI |
| TypeScript | Type safety |
| Node.js | Frontend development environment |
| MapLibre GL JS / compatible mapping tools | Interactive mapping (planned) |
| GeoJSON | Geospatial data interchange |
| Laravel Rust | Backend REST API |
| Rust | Backend programming language |
| PostgreSQL | Relational database |
| PostGIS | Spatial data storage and processing |

*The mapping library and supporting packages will be finalized during frontend implementation.*

## Architecture

Mapper follows a decoupled client-server architecture.

```text
                    MAPPER PLATFORM

        ┌──────────────────────────────┐
        │        Nuxt Frontend         │
        │                              │
        │  Interactive Map Editor      │
        │  Parcel Dashboard            │
        │  Authentication UI           │
        │  API Integration              │
        └──────────────┬───────────────┘
                       │
                  HTTP / JSON
                       │
                 REST API
                       │
        ┌──────────────▼───────────────┐
        │       Laravel Rust          │
        │                              │
        │  Authentication              │
        │  Parcel Management           │
        │  Validation & Authorization  │
        │  Geospatial Processing       │
        └──────────────┬───────────────┘
                       │
                  SQL / Spatial
                       │
        ┌──────────────▼───────────────┐
        │     PostgreSQL + PostGIS     │
        │                              │
        │  User Records                 │
        │  Parcel Geometry             │
        │  Spatial Calculations        │
        └──────────────────────────────┘
```

The Nuxt application is responsible for the user interface and interactive map experience.

The Laravel Rust backend is responsible for authentication, data validation, parcel ownership, persistence, and authoritative geospatial calculations.

PostgreSQL with PostGIS provides the spatial database functionality.

GeoJSON is used to exchange polygon geometry between the frontend and backend. Coordinates follow the GeoJSON convention of `[longitude, latitude]`.

## Getting Started

### Prerequisites

Ensure the following tools are installed:

- Node.js
- npm
- Git

The Laravel Rust backend and PostgreSQL/PostGIS database are maintained separately.

### 1. Clone the repository

```bash
git clone https://github.com/angel-jeyriel/Mapper-Nuxt.git
```

Navigate into the project:

```bash
cd Mapper-Nuxt
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

```env
NUXT_PUBLIC_API_BASE=http://127.0.0.1:8000/api
```

This is the intended public API base URL for local development. Ensure it matches the runtime configuration implemented in the Nuxt application.

Do not place private credentials, database passwords, or secret authentication keys in `NUXT_PUBLIC_` variables. Nuxt exposes public runtime configuration to the browser.

### 4. Start the development server

```bash
npm run dev
```

The application will be available at:

http://localhost:3000

## Environment Configuration

The frontend communicates with the Laravel Rust API through HTTP requests.

| Variable | Description | Development value |
|---|---|---|
| `NUXT_PUBLIC_API_BASE` | Backend API base URL | `http://127.0.0.1:8000/api` |

Environment variables should be configured separately for development, testing, and production.

## Development

Start the Nuxt development server:

```bash
npm run dev
```

The development server supports hot module replacement, allowing changes to the frontend to appear without manually restarting the application.

### Recommended Development Workflow

Run the frontend and backend independently.

**Frontend — Mapper-Nuxt**

```bash
npm run dev
```

**Backend — Mapper-API**

```bash
laravel dev
```

The frontend runs on port `3000`, while the backend development server runs on port `8000` by default.

Both applications must be running for integrated frontend-to-backend functionality.

## Testing

The project is configured with a testing strategy covering multiple levels of application behaviour.

### Runtime Tests
Test Nuxt components and composables within the Nuxt runtime environment.

### Unit Tests
Test individual utilities, functions, and application logic independently.

### End-to-End Tests
Test complete user workflows through a browser, including map interactions, parcel creation, and parcel management.

Run the relevant test commands defined in `package.json`.

## Production Build

Build the application:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

For deployment-specific instructions and supported hosting options, consult the [Nuxt deployment documentation](https://nuxt.com/docs/getting-started/deployment).

## Related Repository

**Backend:** Mapper-API

The backend is maintained in a separate repository and built with Laravel Rust.

It provides the REST API, authentication, parcel management, and PostGIS-powered geospatial operations consumed by this frontend.

## Roadmap

The planned development milestones include:

- [ ] Establish frontend/backend API communication.
- [ ] Implement user registration and authentication.
- [ ] Integrate an interactive satellite map.
- [ ] Implement boundary plotting and polygon editing.
- [ ] Add live area estimation.
- [ ] Implement parcel creation and management.
- [ ] Integrate backend geospatial validation and area calculations.
- [ ] Implement comprehensive application tests.
- [ ] Prepare production deployment.

### Future Considerations

- Flutter mobile application.
- GPS-assisted on-site boundary plotting.
- Parcel export and sharing.
- Advanced geospatial analysis.

---

**Mapper** — Making geographical mapping and land measurement more accessible.
