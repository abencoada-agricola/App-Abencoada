import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applyGmaisSchema,assertSchema,columnType,contract,renderMigration} from '../sqlserver/gmais-schema.mjs';

const sql=renderMigration();
assert.equal(sql,await readFile('sqlserver/migrations/20261208-gmais-business-schema.sql','utf8'));
assert.equal(contract.tables.length,16);
assert.equal(contract.tables.reduce((sum,t)=>sum+t.columns.length,0),778);
assert(sql.includes("IF DB_NAME() <> N'APP_ABENCOADA'"));
assert(sql.includes('IF @@TRANCOUNT = 0'));
assert(sql.includes('sys.sp_getapplock'));
assert(!/\b(?:DROP|TRUNCATE|DELETE|INSERT|UPDATE|MERGE)\b/i.test(sql));
assert(!/\[app\]\.|\[app_auth\]\.|\[private\]\./i.test(sql));
assert(!/FROM\s+\[?GMAIS_ABENCOADA/i.test(sql));
assert.throws(()=>renderMigration({...contract,targetDatabase:'GMAIS_ABENCOADA'}));
const unsafe=structuredClone(contract);unsafe.tables[0].name='EMPRES; DROP DATABASE test';
assert.throws(()=>renderMigration(unsafe));
assert.equal(columnType({type:'nvarchar',maxLength:640}),'nvarchar(320)');
assert.equal(columnType({type:'char',maxLength:30,collation:'Latin1_General_CI_AI'}),'char(30) COLLATE Latin1_General_CI_AI');
assert.equal(columnType({type:'decimal',precision:28,scale:8}),'decimal(28,8)');
assert.throws(()=>columnType({type:'money; DROP TABLE test'}));
assert.throws(()=>columnType({type:'char',maxLength:-1}));

const snapshot={columns:[],indexes:[],foreignKeys:[]};
for(const table of contract.tables){
 for(const [index,c] of table.columns.entries())snapshot.columns.push({table_name:table.name,column_id:index+1,name:c.name,type_name:c.type,max_length:c.maxLength,precision:c.precision,scale:c.scale,is_nullable:c.nullable,collation_name:c.collation,is_identity:false,is_computed:false,default_object_id:0});
 table.primaryKey.columns.forEach((name,index)=>snapshot.indexes.push({table_name:table.name,name:table.primaryKey.name,is_primary_key:true,is_unique:true,type_desc:table.primaryKey.clustered?'CLUSTERED':'NONCLUSTERED',column_name:name,key_ordinal:index+1,is_included_column:false,is_descending_key:false}));
 for(const idx of table.indexes){
  const common={table_name:table.name,name:idx.name,is_primary_key:false,is_unique:idx.unique,type_desc:idx.clustered?'CLUSTERED':'NONCLUSTERED'};
  idx.columns.forEach((c,index)=>snapshot.indexes.push({...common,column_name:c.name,key_ordinal:index+1,is_included_column:false,is_descending_key:c.descending}));
  idx.included.forEach(name=>snapshot.indexes.push({...common,column_name:name,key_ordinal:0,is_included_column:true,is_descending_key:false}));
 }
 for(const fk of table.foreignKeys)fk.columns.forEach((name,index)=>snapshot.foreignKeys.push({table_name:table.name,name:fk.name,referenced_table:fk.referencedTable,constraint_column_id:index+1,column_name:name,referenced_column:fk.referencedColumns[index],is_disabled:false,is_not_trusted:false,delete_referential_action_desc:fk.onDelete,update_referential_action_desc:fk.onUpdate}));
}
assertSchema(snapshot);
const wrongColumn=structuredClone(snapshot);wrongColumn.columns[0].type_name='nvarchar';
assert.throws(()=>assertSchema(wrongColumn),/Colunas divergentes/);
const wrongKey=structuredClone(snapshot);wrongKey.indexes.find(i=>i.table_name==='FROTAS'&&i.is_primary_key).key_ordinal=99;
assert.throws(()=>assertSchema(wrongKey),/Chave divergente/);
const wrongFk=structuredClone(snapshot);wrongFk.foreignKeys[0].is_not_trusted=true;
assert.throws(()=>assertSchema(wrongFk),/FK desabilitada/);
const cascadeFk=structuredClone(snapshot);cascadeFk.foreignKeys[0].delete_referential_action_desc='CASCADE';
assert.throws(()=>assertSchema(cascadeFk),/FK desabilitada/);
let retirementQueries=0;
await assert.rejects(()=>applyGmaisSchema({query:async sql=>{
 retirementQueries++;
 assert.match(sql,/Abencoada\.Gmais\.Retired/);
 return [{retired:1}];
}}),/estrutura vazia GMAIS foi retirada/);
assert.equal(retirementQueries,1,'A recriação deve ser bloqueada antes de qualquer DDL.');
console.log('GMAIS schema: deterministic DDL, target/transaction guards, 16 tables, 778 columns, source keys/indexes/FK and drift detection passed.');
