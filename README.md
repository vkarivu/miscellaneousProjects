# Shared Countdown Timer with Firework Visual

This project lets users create a timer in two ways:
- Exact date/time.
- Relative duration (days/hours/minutes/seconds from now).

Each timer gets a unique URL: `/timer/<id>`. Anyone with the link can open it and watch a live countdown and a visual effect that ignites at the finish time.

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start app:

   ```bash
   npm start
   ```

3. Open in browser:

   ```
   http://localhost:3000
   ```

## API

- `POST /api/timers`
  - body: `{ title?: string, targetTime?: ISO string, relativeSeconds?: number }`
- `GET /api/timers/:id`
- `GET /timer/:id` -> timer viewer page
