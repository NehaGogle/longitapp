import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins:[react()],
  build:{
    rollupOptions:{
      output:{
        manualChunks(id){
          if(id.includes('node_modules/@supabase')) return 'supabase';
          if(id.includes('node_modules/react-router')) return 'router';
          if(id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
          return undefined;
        }
      }
    }
  },
  test:{
    environment:'jsdom',
    globals:true,
    setupFiles:'./src/test/setup.js',
    css:true,
    testTimeout:20000,
    hookTimeout:20000,
    fileParallelism:false
  },
  server:{
    allowedHosts: true
  }
});
