import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const { APP_PORT = '8080' } = loadEnv(mode, '..', 'APP_PORT');
  return { server: { host: '127.0.0.1', proxy: { '/api': 'http://127.0.0.1:' + APP_PORT } } };
});
