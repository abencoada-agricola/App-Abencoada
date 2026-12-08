import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {objects,arrays,removed,renderDictionary,renderRelationalMigration} from '../sqlserver/relational-storage.mjs';
const sql=await readFile('sqlserver/migrations/20261208-relational-storage.sql','utf8');
assert.equal(sql,renderRelationalMigration());
assert.equal(await readFile('docs/api-v1/armazenamento-relacional.md','utf8'),renderDictionary());
assert.equal(removed.length,16);
assert.equal(new Set(removed).size,16);
assert.equal(arrays.length,5);
assert(arrays.every(a=>a.target.startsWith('dbo.APP')));
assert(!/GMAIS_ABENCOADA|\b(?:DELETE|TRUNCATE|DROP DATABASE|RESTORE DATABASE)\b/i.test(sql));
assert(!/ALTER TABLE \[app_auth\]/i.test(sql));
assert.match(sql,/DB_NAME\(\)<>N'APP_ABENCOADA'/);
assert.match(sql,/@@TRANCOUNT=0/);
assert.match(sql,/TABLOCKX,HOLDLOCK/);
assert.match(sql,/sp_getapplock/);
assert.match(sql,/Abencoada\.RelationalStorage/);
assert.match(sql,/CONVERT\(varbinary\(max\)/);
assert.match(sql,/Valor incompatível com o tipo/);
assert.match(sql,/Estrutura JSON não mapeada/);
for(const s of objects){
 assert(s.fields.length);
 assert.equal(new Set([s.prefix+'Existe',...s.fields.map(f=>f.name)]).size,s.fields.length+1);
}
for(const table of new Set(objects.map(s=>s.table))){
 const names=objects.filter(s=>s.table===table).flatMap(s=>[s.prefix+'Existe',...s.fields.map(f=>f.name)]);
 assert.equal(new Set(names).size,names.length,'Coluna repetida em '+table);
}
for(const a of arrays){
 assert.equal(a.parent.length,a.parentNames.length);
 assert.equal(a.parent.length,a.parentTypes.length);
 assert.match(sql,new RegExp('PK_'+a.target.split('.')[1]));
 assert.match(sql,new RegExp('FK_'+a.target.split('.')[1]));
}
console.log('Relational storage: deterministic migration, 16 fields, 5 typed detail tables, unique columns, target/transaction guards, exact text comparison and authentication preservation passed.');
