# Fire Flipper City

Explore the district around Ember Garage, Lantern Market, and Beacon Gate. Walk or drive through town, or start a courier delivery.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The game is available at both `/` and `/city`. To test on a phone on the same network, use `npm run dev -- --host` and open the network URL.

## Lantern Market Arena

Walk to the market when a delivery is finished or inactive, then select **Enter arena**. You can also open `/arena` directly. Choose Sports Boy or Aisha to fight Basalt in a best-of-three match with 45-second rounds. Move with A/D or the arrow keys, hold J to punch, and hold K to guard. Touch controls are shown on screen. Choose Practice before starting for slower, lighter attacks from Basalt.

## Cinematic showcase

Open `/teaser` directly or select **Cinematic teaser** from the arena header. The showcase plays Sports Boy versus Aisha in 30-, 45-, or 60-second cuts. Use the scrubber to preview any act, or choose **Record** to download a HUD-free MP4 or WebM at 720p or 1080p in landscape or portrait. Use **30s vertical preset** to set 30 seconds, 9:16, and 720p together. Recording shows its progress and can be cancelled without a download. Keep the tab visible during capture.

## Verify

```sh
npm test
npm run build
```

The deploy output is in `dist/`.
