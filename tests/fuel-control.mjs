

import assert from 'node:assert/strict';
import {capacityWarning,consumptionSummary} from '../web/fuel-utils.js';
import {recorderBase,operationDependencies,transferRecorderBase} from '../mobile/operations.js';
assert.equal(capacityWarning({tank_capacity:70},70),null);
assert.equal(capacityWarning({tank_capacity:null},100),null);
assert.deepEqual(capacityWarning({tank_capacity:70},70.01),{capacity:70,liters:70.01});
assert.equal(capacityWarning({tank_capacity:900},800),null);
const stats=consumptionSummary([
 {id:'a',fleet:'1',date:'2026-09-30',km:100,engine:10,liters:50},
 {id:'b',fleet:'1',date:'2026-10-01',km:400,engine:20,liters:100},
 {id:'c',fleet:'1',date:'2026-10-02',km:500,engine:22,liters:20},
 {id:'d',fleet:'1',date:'2026-10-03',km:500,engine:22,liters:10},
 {id:'pending',fleet:'1',date:'2026-10-04',km:600,engine:30,liters:1000,status:'pending'},
 {id:'first',fleet:'2',date:'2026-10-03',capture_mode:'quick',measured_fields:{engine:true},engine:100,previous_readings:{engine:0},liters:70}
],'2026-10-01');
assert.equal(stats[0].averageLiters,130/3);assert.equal(stats[0].kmPerLiter,400/120);assert.equal(stats[0].litersPerHour,120/12);assert.equal(stats[0].kmSamples,2);assert.equal(stats[1].litersPerHour,null);assert.equal(stats[1].kmPerLiter,null);
assert.equal(recorderBase([{local_code:'1',material_code:'9',last_meter:100}],[{id:'t',kind:'transfer',transferVersion:2,localCode:'1',materialCode:'9',recorderEnd:110}], '1','9'),110);
assert.deepEqual(operationDependencies({kind:'transfer',localCode:'1',materialCode:'9',destination:'2'}),['local:1:9','local:2:9']);
assert.deepEqual(operationDependencies({kind:'refuel',localCode:'2',materialCode:'9',fleet:'1001'}),['local:2:9','fleet:1001']);

console.log('Validações compartilhadas do cliente aprovadas.');
