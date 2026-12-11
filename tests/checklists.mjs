import {reportEmission,reportHeaderHTML} from '../web/report-header.js';
import {readFile,writeFile} from 'node:fs/promises';import assert from 'node:assert/strict';
import {checklistAnswers,checklistGrade,checklistOpenItems,checklistEnabled} from '../mobile/checklist.js';import {operationDependencies} from '../mobile/operations.js';import {checklistPdf} from '../web/checklists-source.js';
assert.equal(reportEmission(new Date('2026-10-16T01:02:03Z')),'15/10/2026, 22:02:03');assert.match(reportHeaderHTML('FROTAS',new Date('2026-10-16T01:02:03Z')),/logo-abencoada\.png.*15\/10\/2026, 22:02:03/);
const first=crypto.randomUUID(),second=crypto.randomUUID(),questions=[{id:first,text:'PNEUS'},{id:second,text:'FREIOS'}];
assert.throws(()=>checklistAnswers(questions,{[first]:'PERFEITO'}),/todas/);assert.equal(checklistGrade(checklistAnswers(questions,{[first]:'PERFEITO',[second]:'CRITICO'})),'CRITICO');assert.deepEqual(operationDependencies({kind:'checklist',fleet:'1001'}),['checklist:1001']);
assert.equal(checklistEnabled({}),true);assert.equal(checklistEnabled({rules:{checklistEnabled:false}}),false);assert.equal(checklistEnabled({rules:{checklistEnabled:true}}),true);

console.log('Validações compartilhadas do cliente aprovadas.');
