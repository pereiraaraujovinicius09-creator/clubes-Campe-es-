import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import path from 'node:path';
import { readFileSync,existsSync } from 'node:fs';
const root=process.cwd();
if(process.env.NODE_ENV==='production' && !existsSync(path.join(root,'public/world/catalog.json'))) throw new Error('Base oficial ausente. Execute node scripts/prepare-official-world.mjs antes do build.');
const backend=JSON.parse(readFileSync(path.join(root,'native/public-backend.json'),'utf8'));
export default defineConfig({
  root:path.join(root,'native'),
  envDir:path.join(root,'native'),
  publicDir:path.join(root,'public'),
  plugins:[react(),tailwind()],
  resolve:{alias:{'@':path.join(root,'src')},dedupe:['react','react-dom','@tanstack/react-router','@tanstack/react-query']},
  define:{...Object.fromEntries(Object.entries(backend).map(([k,v])=>['import.meta.env.'+k,JSON.stringify(v)])),'import.meta.env.VITE_HAS_BUNDLED_DATAPACK':JSON.stringify(String(existsSync(path.join(root,'public/ClubeCampeaoWorld_Datapack.zip'))))},
  build:{outDir:path.join(root,'native/www'),emptyOutDir:true,target:'chrome100'},
});