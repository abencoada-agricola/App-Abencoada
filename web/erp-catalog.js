export const erpCatalogMessage='Este cadastro é mantido no GMAIS. Faça a alteração no ERP e sincronize o aplicativo.';
const officialActions=new Set(['fleet','fleet-edit','fleet-meters','import-fleets','member']);
export function assertAppOwnedAction(action){
 if(officialActions.has(action))throw Object.assign(Error(erpCatalogMessage),{code:'ERP_MANAGED_CATALOG',status:409});
}
export function assertAppPasswordReset(){throw Object.assign(Error('A redefinição de acesso deve ser feita pelo responsável pela autenticação no GMAIS.'),{code:'ERP_MANAGED_AUTH',status:409});}
