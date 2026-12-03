{
  "name": "{{projectName}}",
  "version": "0.1.0",
  "description": "",
  "main": "./out/main/main.js",
  "license": "MIT",
  "scripts": {
    "dev": "electron-vite dev",
    "build": "npm run typecheck && electron-vite build",
    "build:win": "npm run build && electron-builder --win",
    "build:mac": "npm run build && electron-builder --mac",
    "typecheck": "vue-tsc --noEmit -p tsconfig.json",
    "postinstall": "node node_modules/electron/install.js"
  },
  "dependencies": {
    "@thirty-coder/electron-base-kit": "{{kitVersion}}",
    "vue": "^3.5.47"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "@vitejs/plugin-vue": "^6.1.1",
    "electron": "^45.6.0",
    "electron-builder": "^26.18.0",
    "electron-vite": "^6.0.0",
    "typescript": "^6.0.3",
    "vite": "^8.4.1",
    "vue-tsc": "^3.3.14"
  },
  "pnpm": {
    "onlyBuiltDependencies": ["electron"]
  }
}
