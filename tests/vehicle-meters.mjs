

import assert from 'node:assert/strict';
import {canUseElevator,fleetMeters} from '../mobile/fleet-qr.js';
for(const type of ['Outro','Caminhão']){assert.equal(canUseElevator({type}),false);assert.deepEqual(fleetMeters({type,meter_fields:{km:true,engine:true,elevator:true}}),{km:true,engine:true,elevator:false})}
assert.deepEqual(fleetMeters({type:'Outro',meter_fields:{km:false,engine:false,elevator:true}}),{km:true,engine:false,elevator:false});
assert.equal(fleetMeters({type:'Colhedora',meter_fields:{km:false,engine:true,elevator:true}}).elevator,true);

console.log('Validações compartilhadas do cliente aprovadas.');
