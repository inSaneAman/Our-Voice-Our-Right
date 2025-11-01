// Simple script to create placeholder icons
const fs = require('fs');
const path = require('path');

// Create a simple 1x1 PNG as placeholder (will be replaced with real icons later)
// Base64 encoded 1x1 transparent PNG
const icon1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

// For now, just create empty files - user can replace with real icons later
const iconsDir = path.join(__dirname, '..', 'public', 'icons');

if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Write minimal valid PNG files (1x1 transparent)
fs.writeFileSync(path.join(iconsDir, 'icon-192x192.png'), icon1x1);
fs.writeFileSync(path.join(iconsDir, 'icon-512x512.png'), icon1x1);

console.log('✓ Created placeholder icons');

