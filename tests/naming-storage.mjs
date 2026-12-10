import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mapping,tables,fleetRefs,baseline,renderNamingMigration,renderNamingTest} from '../sqlserver/naming-storage.mjs';
assert.equal(tables.length,24);assert.equal(mapping.length,269);
for(const t of tables){const cols=mapping.filter(c=>c.table===t.old);assert.equal(cols.length,new Set(cols.map(c=>c.target_column.toLowerCase())).size);}
assert(fleetRefs.length>0&&fleetRefs.every(c=>c.target_type==='int'));
assert.equal(await readFile('sqlserver/migrations/20261210-gmais-naming-storage.sql','utf8'),renderNamingMigration());
assert.equal(await readFile('sqlserver/diagnostics/test-naming-storage.sql','utf8'),renderNamingTest()+'\n');
const sql=renderNamingMigration();
assert(!/GMAIS_ABENCOADA|\b(?:RESTORE|TRUNCATE|DROP DATABASE)\b/i.test(sql));
assert.match(sql,/@@TRANCOUNT=0/);assert.match(sql,/TABLOCKX,HOLDLOCK/);
assert.match(sql,/HASHBYTES\('SHA2_256'/);assert.match(sql,/WITH CHECK ADD CONSTRAINT/);
assert.match(sql,/__NamingFroId int IDENTITY/);assert.match(sql,/FroCodApp/);
assert(!/DELETE\s+FROM/i.test(sql));
assert.equal(baseline.columns.length,269);
console.log('Naming migration: deterministic SQL, 24 tables, 269 mapped fields, integer fleet references, guarded target/transaction and no business deletions.');
