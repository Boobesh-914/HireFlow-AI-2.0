import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Optional dev-only proxy, useful if the webhook server blocks browser (CORS) requests.
  const target = env.WEBHOOK_PROXY_TARGET && new URL(env.WEBHOOK_PROXY_TARGET);

  return {
    plugins: [react(), tailwindcss()],
    server: target
      ? {
          proxy: {
            '/api/webhook': {
              target: target.origin,
              changeOrigin: true,
              rewrite: () => target.pathname + target.search,
            },
          },
        }
      : undefined,
  };
});
