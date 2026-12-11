import {readFile} from 'node:fs/promises';
export const clientRequirements=JSON.parse(await readFile(new URL('../docs/api-v1/contrato-cliente-atual.json',import.meta.url),'utf8'));
function findProperty(document,schema,name,seen=new Set()){
 if(!schema||seen.has(schema))return null;seen.add(schema);
 if(schema.properties?.[name])return {schema:schema.properties[name],required:schema.required?.includes(name)===true};
 if(schema.$ref?.startsWith('#/')){const target=schema.$ref.slice(2).split('/').reduce((a,k)=>a?.[k.replaceAll('~1','/').replaceAll('~0','~')],document);const found=findProperty(document,target,name,seen);if(found)return found;}
 for(const child of [...(schema.allOf||[]),...(schema.oneOf||[]),...(schema.anyOf||[]),...Object.values(schema.properties||{})]){const found=findProperty(document,child,name,seen);if(found)return found;}
 return null;
}
export function validateClientContract(document){
 const errors=[];
 for(const r of clientRequirements.required_routes)if(!document.paths?.[r.path]?.[r.method.toLowerCase()])errors.push(r.method+' '+r.path);
 const schema=document.paths?.['/api/v1/operations']?.post?.requestBody?.content?.['application/json']?.schema;
 const front=findProperty(document,schema,'work_front');
 if(!front||front.schema.type!=='string'||front.schema.maxLength!==120||front.required)errors.push('Abastecimento: work_front opcional, string, maxLength 120 no comando de entrada.');
 const detail=document.paths?.['/api/v1/operations/{operation_id}']?.get?.responses?.['200']?.content?.['application/json']?.schema;
 if(!findProperty(document,detail,'work_front'))errors.push('Detalhe da operação deve documentar work_front.');
 const response=(path,status='200')=>document.paths?.[path]?.[path==='/api/v1/auth/login'?'post':'get']?.responses?.[status]?.content?.['application/json']?.schema;
 const login=response('/api/v1/auth/login'),bootstrap=response('/api/v1/bootstrap');
 const ensure=(root,name,type,format)=>{const f=findProperty(document,root,name)?.schema;const types=Array.isArray(f?.type)?f.type:[f?.type];if(!f||!types.includes(type)||(format&&f.format!==format))errors.push(name+': tipo/formato incompatível no contrato.');};
 for(const [name,type,format] of [['token','string'],['expires_at','string','date-time'],['password_change_required','boolean'],['id','string','uuid'],['name','string'],['username','string']])ensure(login,name,type,format);
 const role=findProperty(document,login,'role')?.schema;if(!['admin','operator'].every(x=>role?.enum?.includes(x)))errors.push('Login: role deve admitir admin e operator.');
 for(const name of ['refuel','transfer','checklist','occurrence'])ensure(login,name,'boolean');
 for(const name of ['fleets','locations','materials','checklist_templates'])ensure(bootstrap,name,'array');
 ensure(bootstrap,'generated_at','string','date-time');ensure(bootstrap,'allow_future_date','boolean');
 ensure(schema,'submission_id','string','uuid');ensure(schema,'captured_at','string','date-time');
 if(errors.length)throw Error('Contrato ainda não atende ao cliente:\n'+errors.join('\n'));
 return clientRequirements.required_routes.length;
}
