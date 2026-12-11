import assert from 'node:assert/strict';
import {memberPermissions,canUseFeature,requireFeature,accessSignature} from '../web/access.js';
assert.deepEqual(memberPermissions({}),{refuel:true,transfer:true,checklist:true});assert.equal(canUseFeature(null,'refuel'),false);assert.equal(canUseFeature({user:{permissions:{checklist:true}}},'refuel'),false);assert.throws(()=>requireFeature({user:{permissions:{refuel:false}}},'refuel'));assert.notEqual(accessSignature({user:{permissions:{refuel:true}}}),accessSignature({user:{permissions:{refuel:false}}}));

console.log('Validações compartilhadas do cliente aprovadas.');
