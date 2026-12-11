import {build} from 'esbuild';
import {cp,rm,mkdir,writeFile,readFile,readdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {apiV1Config} from './api-v1-config.mjs';
const config=apiV1Config();
for(const [entry,outfile] of [['web/qr-source.js','web/qr.js'],['web/checklists-source.js','web/checklists.js']]){
 await build({entryPoints:[entry],bundle:true,format:'esm',platform:'browser',target:'es2022',outfile,minify:true});
}
await rm('dist',{recursive:true,force:true});
await mkdir('dist');
// Publicar apenas os arquivos usados pelo painel. Fontes dos bundles ficam no Git.
await cp('web','dist',{recursive:true,filter:path=>!/(?:vendor\.js|sqlserver-[^/\\]+|fleets\.json|tank-capacities\.json|[^/\\]+-source\.js)$/.test(path)});
await writeFile('dist/config.js','export const config='+JSON.stringify(config)+';\n');
const files=(await readdir('dist',{withFileTypes:true})).filter(entry=>entry.isFile()).map(entry=>entry.name).sort();
const names=files.filter(name=>/\.(js|css)$/.test(name)&&name!=='sw.js');
const hash=createHash('sha256');
for(const name of files)hash.update(await readFile('dist/'+name));
const version=hash.digest('hex').slice(0,12);
const renamed=Object.fromEntries(names.map(name=>[name,name.replace(/\.(js|css)$/,'-'+version+'.$1')]));
for(const name of files.filter(name=>/\.(js|html|css)$/.test(name))){
 let content=await readFile('dist/'+name,'utf8');
 for(const [from,to] of Object.entries(renamed))content=content.replaceAll('./'+from,'./'+to);
 content=content.replaceAll('diesel-pages-v1','diesel-pages-'+version);
 await writeFile('dist/'+name,content);
}
for(const [from,to] of Object.entries(renamed))await rename('dist/'+from,'dist/'+to);
await writeFile('dist/.nojekyll','');
console.log('Painel preparado para a API HTTPS.');
