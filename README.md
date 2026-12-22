# PowerStudent School ERP demo

Stage A setup slice: presenter access and school, academic year, class, section, and admission-rule setup. The database starts empty; there are no seed records.

## Requirements

- Node.js 20.19+ (Node 24 recommended)
- MySQL 8.0+

## Start

1. Create an empty MySQL database, for example `powerstudent_demo`.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL`.
3. From this folder run `npm install`, `npm run db:generate`, `npm run db:migrate`, and `npm run dev`.
4. Open http://localhost:5173. On the empty database, choose **Create presenter account**. This creates only the login; it does not add schools or sample business records.
5. Sign in and create the two fictional schools, their years, classes, sections and admission settings in the interface.

The API runs on port 4000. Presenter sessions use an HTTP-only cookie. This is a controlled local demo, not a production identity system. Uploaded files, external messages and payments are not part of this stage.

## Commands

- `npm run test` — server validation and workflow-rule tests
- `npm run build` — Vite production build
- `npm run db:migrate` — create/apply the development migration

## Scope

This slice does not include dashboard panels or admission workflows. Status transition rules are defined and tested as a shared server domain rule for later stages.
