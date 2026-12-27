import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const isCapacitor = process.env.CAPACITOR_BUILD === 'true';

export default defineConfig({
  plugins: [react()],
  base: isCapacitor ? './' : '/wasteverse-app/',
  server: {
    host: true,
    port: 5173,
  },
});