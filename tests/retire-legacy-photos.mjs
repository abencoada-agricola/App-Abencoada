import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(p,'utf8');
const sql=await read('sqlserver/migrations/20261210-zzz-retire-legacy-photos.sql');
assert.match(sql,/DB_NAME\(\)<>N'APP_ABENCOADA' OR @@TRANCOUNT=0/);
assert.match(sql,/WITH\(TABLOCKX,HOLDLOCK\)/);
assert.match(sql,/A tabela contém dados; retirada cancelada/);
assert.match(sql,/sys.foreign_keys/);assert.match(sql,/sys.sql_expression_dependencies/);
assert.deepEqual([...sql.matchAll(/DROP TABLE\s+([^;]+);/g)].map(m=>m[1]),['private.OCORRENCIAS_FOTOS_LEGADO']);
assert(!/\b(?:DELETE|TRUNCATE|DROP DATABASE)\b/i.test(sql));
const map=JSON.parse(await read('docs/api-v1/mapeamento-persistencia-20261210.json'));
const schema=JSON.parse(await read(map.schema_snapshot||'docs/database/APP_ABENCOADA-20261210-final.schema.json'));
assert.equal(map.tables,22);assert.equal(map.columns.length,250);assert.equal(map.retired_columns.length,20);
assert.equal(schema.tables.length,22);assert.equal(schema.columns.length,250);
for(const c of map.columns){const v=schema.columns.find(v=>v.schema_name+'.'+v.table_name===c.table&&v.column_name===c.column);assert(v,c.table+'.'+c.column);assert.equal(v.is_nullable,c.nullable);}
assert(!map.columns.some(c=>c.table==='private.OCORRENCIAS_FOTOS_LEGADO'));
console.log('Retirement guards, 22 tables, 250 mapped fields, nullability and 20 retired legacy fields verified.');
