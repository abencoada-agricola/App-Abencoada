import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {apiV1Config} from '../scripts/api-v1-config.mjs';
assert.throws(()=>apiV1Config({APP_BACKEND:'obsolete',API_V1_URL:'https://api.example.test'}),/somente/);
for(const url of ['http://remote.example','https://u:p@api.example','https://api.example/api/v1','https://api.example?token=x','https://api.example#x','https://localhost'])assert.throws(()=>apiV1Config({API_V1_URL:url,REQUIRE_HTTPS:'true'}));
assert.equal(apiV1Config({API_V1_URL:'http://127.0.0.1:4780',REQUIRE_HTTPS:'false'}).backend,'api-v1');
const forbidden=/@supabase|supabase\.co|rest\/v1\/rpc|functions\/v1|service_role|sb_secret_|local-sqlserver/;
for(const file of ['scripts/build.mjs','scripts/build-mobile.mjs']){
 const result=spawnSync(process.execPath,[file],{env:{...process.env,APP_BACKEND:'api-v1',API_V1_URL:'https://api.example.test',REQUIRE_HTTPS:'true'},encoding:'utf8'});assert.equal(result.status,0,result.stderr);
}
for(const dir of ['dist','mobile-dist'])for(const name of await readdir(dir))if(/\.(js|html|json)$/.test(name)){
 const text=await readFile(dir+'/'+name,'utf8');assert.doesNotMatch(text,forbidden,dir+'/'+name);
 if(name.endsWith('.js')&&dir==='dist')for(const match of text.matchAll(/(?:from\s*|import\s*)["'](\.\/[^"']+\.js)["']/g))assert.ok((await readFile(new URL('../dist/'+match[1],import.meta.url))).length,match[1]);
}
const pkg=JSON.parse(await readFile('package.json','utf8')),lock=JSON.parse(await readFile('package-lock.json','utf8'));
assert(!Object.keys({...pkg.dependencies,...pkg.devDependencies}).some(k=>/supabase|pglite/.test(k)));
assert(!Object.keys(lock.packages).some(k=>/supabase|pglite/.test(k)));
const sw=await readFile('dist/sw.js','utf8');for(const match of sw.matchAll(/'\.\/([^']+)'/g))assert.ok((await readFile('dist/'+match[1])).length,match[1]);
assert.doesNotMatch(sw,/vendor|sqlserver|fleets\.json/);
const worker=await readFile('android/app/src/main/java/br/com/abencoada/diesel/OfflineSyncWorker.java','utf8');assert.doesNotMatch(worker,forbidden);assert.match(worker,/ApiV1Sync\.pending\(state\)\?Result.failure\(\):Result.success\(\)/);
console.log('Publicação: somente API HTTPS, dependências limpas, imports e cache offline existentes; worker recusa filas de outra conexão.');
