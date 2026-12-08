import {readFile,writeFile} from 'node:fs/promises';
import {contract,renderMigration} from '../sqlserver/gmais-schema.mjs';

const path=new URL('../sqlserver/migrations/20261208-gmais-business-schema.sql',import.meta.url);
const sql=renderMigration();
let existing;
try{existing=await readFile(path,'utf8');}catch(error){if(error.code!=='ENOENT')throw error;}
if(existing!==undefined&&existing!==sql)throw Error('A migração já existe. Crie uma nova migração ordenada para alterar o contrato aplicado.');
if(existing===undefined)await writeFile(path,sql);
console.log('Migração estrutural conferida para '+contract.tables.length+' tabelas.');
