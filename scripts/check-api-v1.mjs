import {readFile} from 'node:fs/promises';
import {apiV1Config} from './api-v1-config.mjs';
import {validateClientContract} from './api-v1-contract.mjs';
const args=process.argv.slice(2),contractAt=args.indexOf('--contract');
if(contractAt>=0){
 const actual=JSON.parse(await readFile(args[contractAt+1],'utf8'));
 const routes=validateClientContract(actual);
 console.log('Contrato: '+routes+' rotas do cliente, tipos essenciais e Frente de Trabalho conferidos. Regras de negócio e autorização exigem testes no servidor.');
}
const url=args.find((v,i)=>!v.startsWith('--')&&(contractAt<0||i!==contractAt+1));
if(url){const config=apiV1Config({APP_BACKEND:'api-v1',API_V1_URL:url,REQUIRE_HTTPS:process.env.REQUIRE_HTTPS});for(const path of ['/health/live','/health/ready']){const response=await fetch(config.url+path,{signal:AbortSignal.timeout(15000),redirect:'error',cache:'no-store'});if(!response.ok)throw Error(path+': HTTP '+response.status);const body=await response.json();if(!['ok','ready'].includes(body.status))throw Error(path+': resposta fora do contrato');console.log(path+': '+body.status);}}
if(!url&&contractAt<0)throw Error('Uso: node scripts/check-api-v1.mjs URL_BASE [--contract caminho/openapi.json]');
