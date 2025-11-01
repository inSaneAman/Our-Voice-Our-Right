# PWA Icons

This directory should contain the following icon files for the Progressive Web App:

- icon-72x72.png
- icon-96x96.png
- icon-128x128.png
- icon-144x144.png
- icon-152x152.png
- icon-192x192.png
- icon-384x384.png
- icon-512x512.png

## Generating Icons

You can generate these icons using:
1. A tool like [PWA Asset Generator](https://github.com/elegantapp/pwa-asset-generator)
2. Or create a 512x512 source image and resize it to all required sizes

## Quick Generate Command (if using pwa-asset-generator)

```bash
npx pwa-asset-generator public/icon-source.png public/icons
```

For now, you can use placeholder icons or create a simple logo. The app will work without them, but PWA installation won't show custom icons.

