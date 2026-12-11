// Compare instants without discarding SQL datetimeoffset(7) fractional digits.
// An operational YYYY-MM-DD is a calendar date and must not pass through this function.
function ticks(value){
 const match=typeof value==='string'&&value.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,7}))?(Z|[+-]\d{2}:\d{2})$/);
 if(!match)throw Error('Data recebida da API sem horário ou fuso válido.');
 const milliseconds=Date.parse(match[1]+match[3]);
 if(!Number.isFinite(milliseconds))throw Error('Data recebida da API inválida.');
 return BigInt(milliseconds)*10000n+BigInt((match[2]||'').padEnd(7,'0'));
}
export function compareApiInstants(a,b){const left=ticks(a),right=ticks(b);return left<right?-1:left>right?1:0;}
