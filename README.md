# nightjar-sample-shop

A sample target built for the Night Shift hackathon. **Some of its tests fail at random on purpose.** It is not a real shop: nothing is sold, stored or delivered.

It is a small order desk: a catalogue priced in paise, a cart with discounts and tax, a stock reserver, a delivery-slot planner, a batching notifier and an HTTP API over them.

## Run it

Needs Node 26.

```sh
npm install
npm start          # API on port 3000, or set PORT
npm test
npm run typecheck
```

`npm run test:junit` runs the suite once and writes a JUnit report. Two optional environment variables change the run:

| Variable | Effect | Default |
| --- | --- | --- |
| `SEED` | Shuffles test order with this seed | file order |
| `JUNIT_FILE` | Report path | `reports/junit.xml` |

## API

| Method and path | Body or query |
| --- | --- |
| `GET /products` | |
| `POST /quote` | `{ "lines": [{ "sku": "tea-250", "quantity": 2 }] }` |
| `GET /slots` | `?from=2026-12-28` |
| `POST /orders` | `{ "lines": [...], "date": "2026-12-28", "window": "morning" }` |
| `GET /receipts` | `?reference=NJ-0042` |
| `POST /sessions` | `{ "customerId": "cust-17" }` |

## Licence

MIT
