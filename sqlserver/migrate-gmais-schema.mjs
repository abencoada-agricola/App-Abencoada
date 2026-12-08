import {applyGmaisSchema,assertSchema,contract,readSchema} from './gmais-schema.mjs';

const args=process.argv.slice(2);
if(args.some(arg=>!['--dry-run','--check'].includes(arg))||args.length>1)throw Error('Use --dry-run, --check ou execute sem argumentos para aplicar.');
const {Database}=await import('./database.mjs');
const db=new Database();
try{
 if(args.includes('--check')){
  assertSchema(await readSchema(db));
  console.log('Estrutura GMAIS confirmada em APP_ABENCOADA.');
 }else if(args.includes('--dry-run')){
  const rollback=Error('rollback de verificação');
  try{
   await db.transaction(async()=>{
    await applyGmaisSchema(db);
    await applyGmaisSchema(db);
    throw rollback;
   });
  }catch(error){if(error!==rollback)throw error;}
  console.log('Criação, validação e reexecução aprovadas; transação revertida.');
 }else{
  await db.transaction(()=>applyGmaisSchema(db));
  console.log(contract.tables.length+' estruturas de negócio GMAIS confirmadas em APP_ABENCOADA.');
  console.log('Etapa estrutural. A carga e a troca das consultas da API dependem do mapeamento de integração.');
 }
}finally{db.close();}
