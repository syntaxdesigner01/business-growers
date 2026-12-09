# Business Growers — Next.js app

The TypeScript rewrite of the PHP app in the parent folder. The PHP app stays the reference
until the conversion is finished.

## Run it locally

```bash
npm install
cp .env.example .env.local     # then set SESSION_SECRET
npm run emulator               # Firestore in Docker (Docker Desktop must be running)
npm run dev                    # http://localhost:3000, health at /health
```

## Checks

```bash
npm run typecheck
npm run lint
npm test                       # unit tests
npm run test:emulator          # tests that need the emulator running
npm run build
```
