import assert from 'node:assert/strict';
import {describeSyncFailure,prepareBackgroundSync,recoverCredentialFailure} from '../mobile/sync-errors.js';
assert.equal(describeSyncFailure({status:401},true).requiresLogin,true);
assert.equal(describeSyncFailure({status:403,message:'Conta sem autorização.'},false).connected,true);
assert.equal(describeSyncFailure({status:503},false).label,'SERVIDOR INDISPONÍVEL');
assert.equal(describeSyncFailure(new TypeError('Failed to fetch'),true).connected,false);
assert.equal(describeSyncFailure(new Error('Não foi possível conectar.'),true).label,'SEM CONEXÃO');
assert.equal(describeSyncFailure(new Error('Armazenamento indisponível.'),true).label,'FALHA NO ENVIO');
const calls=[];const failure=await prepareBackgroundSync(async()=>{calls.push('mirror');throw Error('Native store failed')},async()=>{calls.push('configure');throw Error('Native configure failed')});
assert.deepEqual(calls,['mirror','configure']);assert.equal(failure.message,'Native configure failed');
assert.equal(await prepareBackgroundSync(async()=>{},async()=>{}),null);
console.log('Session, permission, server and network failures stay distinct; native setup failures allow foreground delivery.');

const expired={error:'Entre novamente para renovar o envio automático.'};assert.equal(recoverCredentialFailure(expired),true);assert.equal(expired.error,undefined);assert.ok(expired.lastSendError);assert.equal(recoverCredentialFailure({error:'Leitura abaixo do último registro.'}),false);

// Empty-queue refreshes must not pretend that a record failed to upload.
for(const error of [new Error('AbortError: The user aborted a request.'),Object.assign(new Error('Interrupted'),{name:'AbortError'}),new TypeError('Failed to fetch'),{status:503},{status:429}]){
 const idle=describeSyncFailure(error,true,false);
 assert.equal(idle.message,'');
 assert.equal(idle.requiresLogin,false);
 const pending=describeSyncFailure(error,true,true);
 assert.ok(pending.message);
 assert.doesNotMatch(pending.message,/AbortError|The user aborted/i);
}
assert.doesNotMatch(describeSyncFailure({status:401},true,false).message,/REGISTROS|ENVIO/);
assert.equal(describeSyncFailure({status:401},true,false).requiresLogin,true);
assert.equal(describeSyncFailure({status:403},true,false).label,'SEM PERMISSÃO');
assert.doesNotMatch(describeSyncFailure({status:403},true,false).message,/REGISTROS|ENVIO/);
assert.equal(describeSyncFailure(new Error('Local storage failure'),true,false).label,'ATUALIZAÇÃO PENDENTE');
