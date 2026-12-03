# Fire Flipper City

Explore the district around Ember Garage, Lantern Market, and Beacon Gate. Walk or drive through town, or start a courier delivery.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The game is available at both `/` and `/city`. To test on a phone on the same network, use `npm run dev -- --host` and open the network URL.

## Verify

```sh
npm test
npm run build
```

The deploy output is in `dist/`.
