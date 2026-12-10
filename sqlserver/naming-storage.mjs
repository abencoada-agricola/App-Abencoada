import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
export const baseline=JSON.parse(await readFile(new URL('./naming-baseline.json',import.meta.url),'utf8'));
export const mapping=JSON.parse(await readFile(new URL('./naming-map.json',import.meta.url),'utf8'));
export const tables=[...new Map(mapping.map(c=>[c.table,{old:c.table,target:c.target_table}])).values()];
const q=s=>'['+s.replaceAll(']',']]')+']',fq=s=>s.split('.').map(q).join('.'),lit=s=>"N'"+s.replaceAll("'","''")+"'";
const run=s=>'EXEC sys.sp_executesql '+lit(s)+';';
export const field=(table,col)=>{const c=mapping.find(x=>x.table===table&&x.column===col);if(!c)throw Error('Missing mapping '+table+'.'+col);return c;};
const actual=(table,col)=>table==='app.fleets'&&col==='id'?'FroCodApp':field(table,col).target_column;
export const fleetRefs=mapping.filter(c=>c.target_column==='FroId'&&c.table!=='app.fleets');
const pkColumns=table=>baseline.indexes.filter(i=>i.schema_name+'.'+i.table_name===table&&i.is_primary_key).sort((a,b)=>a.key_ordinal-b.key_ordinal).map(c=>c.column_name);
export function projection(table,after=false){
 const columns=mapping.filter(c=>c.table===table);
 let join='';const projected=columns.map(c=>{
  let expr='t.'+q(c.column);
  if(after){expr='t.'+q(actual(table,c.column));if(fleetRefs.includes(c)){join=` LEFT JOIN app.FROTAS f ON f.FroId=t.${q(c.target_column)}`;expr='f.FroCodApp';}
   const original=baseline.columns.find(x=>x.schema_name+'.'+x.table_name===table&&x.column_name===c.column);
   if(original.type_name==='nvarchar'&&!fleetRefs.includes(c))expr='CONVERT(nvarchar(max),'+expr+')';
  }
  return expr+' AS '+q(c.column);
 });
 return `SELECT * FROM (SELECT ${projected.join(',')} FROM ${fq(after?columns[0].target_table:table)} t${join}) original ORDER BY ${pkColumns(table).map(c=>'original.'+q(c)).join(',')} FOR JSON PATH,INCLUDE_NULL_VALUES`;
}
function translatedExpression(table,sql){
 // Rewrite identifier tokens only. Preserve string constants and function names.
 return sql.replace(/N?'(?:''|[^'])*'|\[[^\]]+\]|\b[A-Za-z_][A-Za-z_0-9]*\b/g,token=>{
  if(token.startsWith("'")||token.startsWith("N'"))return token;
  const name=token.startsWith('[')?token.slice(1,-1):token;
  const c=mapping.find(x=>x.table===table&&x.column.toLowerCase()===name.toLowerCase());
  return c?q(c.target_column):token;
 });
}
const triggerNames={
 'app.diesel_mark_test_operation':'app.TRG_MOVIMENTOS_TESTE',
 'app.diesel_mark_test_record':'app.TRG_ABASTECIMENTOS_TESTE',
 'app.diesel_vehicle_meters_and_tank':'app.TRG_FROTAS_REFERENCIAS',
 'app.diesel_verified_meter':'app.TRG_LOCAIS_MATERIAIS_REFERENCIA',
 'dbo.APPFROSIM_REFERENCIA':'app.TRG_FROTAS_SIMULADOS_REFERENCIA'
};
export const objectMap=[...tables.map(t=>({old:t.old,target:t.target})),...Object.entries(triggerNames).map(([old,target])=>({old,target}))];
function fleetTrigger(){
 const table='app.fleets',col=c=>q(field(table,c).target_column);
 const src=c=>'source.'+col(c),dst=c=>'target.'+col(c);
 const ref=['FroRefKm','FroRefMot','FroRefEle','FroRefOri','FroRefDat','FroRefDatTxt','FroSimExiste'];
 const changedTank=`EXISTS(SELECT ${src('tank_capacity')} EXCEPT SELECT ${dst('tank_capacity')})`;
 const expressions={
  reference_version:`CASE WHEN ${src('reference_version')}=${dst('reference_version')} AND EXISTS(SELECT ${ref.map(src).join(',')} EXCEPT SELECT ${ref.map(dst).join(',')}) THEN ${dst('reference_version')}+1 ELSE ${src('reference_version')} END`,
  FroMedKm:`CASE WHEN ${src('type')} NOT IN(N'Trator',N'Colhedora') AND ${src('FroMedMot')}=0 THEN CONVERT(bit,1) ELSE ${src('FroMedKm')} END`,
  FroMedEle:`CASE WHEN ${src('type')} IN(N'Trator',N'Colhedora') THEN ${src('FroMedEle')} ELSE CONVERT(bit,0) END`,
  FroTanExiste:`CASE WHEN ${changedTank} THEN CONVERT(bit,1) ELSE ${src('FroTanExiste')} END`,
  FroTanMan:`CASE WHEN ${changedTank} THEN CONVERT(bit,1) ELSE ${src('FroTanMan')} END`,
  ...Object.fromEntries(['FroTanObs','FroTanOri','FroTanPes','FroTanPesTxt'].map(c=>[c,`CASE WHEN ${changedTank} THEN NULL ELSE ${src(c)} END`])),
  FroTanLit:`CASE WHEN ${changedTank} THEN ${src('tank_capacity')} ELSE ${src('FroTanLit')} END`,
  FroTanDat:`CASE WHEN ${changedTank} THEN SYSDATETIMEOFFSET() ELSE ${src('FroTanDat')} END`,
  FroTanDatTxt:`CASE WHEN ${changedTank} THEN CONVERT(nvarchar(128),SYSDATETIMEOFFSET(),127) ELSE ${src('FroTanDatTxt')} END`
 };
 const cols=mapping.filter(c=>c.table===table&&c.column!=='id');
 const insertValue=c=>['FroMedKm','FroMedEle'].includes(c)?expressions[c]:src(c);
 return `CREATE OR ALTER TRIGGER app.TRG_FROTAS_REFERENCIAS ON app.FROTAS INSTEAD OF INSERT,UPDATE AS
BEGIN
 SET NOCOUNT ON;
 IF EXISTS(SELECT 1 FROM inserted i JOIN deleted d ON d.FroId=i.FroId WHERE CONVERT(varbinary(max),i.FroCodApp)<>CONVERT(varbinary(max),d.FroCodApp)) THROW 51710,N'O código existente da frota não pode ser alterado.',1;
 IF EXISTS(SELECT 1 FROM inserted i JOIN app.FROTAS p ON p.FroId=i.FroId WHERE i.${col('reference_version')}<p.${col('reference_version')}) THROW 51013,N'A versão de referência não pode diminuir.',1;
 MERGE app.FROTAS AS target USING inserted AS source ON target.FroId=source.FroId
 WHEN MATCHED THEN UPDATE SET ${cols.map(c=>col(c.column)+'='+(expressions[c.column]||src(c.column))).join(',')}
 WHEN NOT MATCHED THEN INSERT(FroCodApp,${cols.map(c=>col(c.column)).join(',')})
 VALUES(source.FroCodApp,${cols.map(c=>insertValue(c.column)).join(',')});
END;`;
}
function otherTriggers(){
 // Each alias is bound to its own table, preventing ambiguous common names.
 const contexts={
  'app.diesel_mark_test_operation':{self:'app.diesel_operations',aliases:{i:'app.diesel_operations',o:'app.diesel_operations',l:'app.diesel_locations',d:'app.diesel_locations'}},
  'app.diesel_mark_test_record':{self:'app.records',aliases:{i:'app.records',r:'app.records',f:'app.fleets',l:'app.diesel_locations'}},
  'app.diesel_verified_meter':{self:'app.diesel_locations',aliases:{i:'app.diesel_locations',previous:'app.diesel_locations',current_pair:'app.diesel_locations'}}
 };
 const output=[];
 for(const [name,ctx] of Object.entries(contexts)){
  let sql=baseline.modules.find(m=>m.schema_name+'.'+m.object_name===name).definition;
  sql=sql.replace(/\b([A-Za-z_]+)\.([A-Za-z_][A-Za-z_0-9]*)\b/g,(all,alias,col)=>ctx.aliases[alias]?alias+'.'+q(field(ctx.aliases[alias],col).target_column):all);
  for(const t of [...tables].sort((a,b)=>b.old.length-a.old.length))sql=sql.replaceAll(t.old,fq(t.target));
  sql=sql.replaceAll(name,triggerNames[name]);
  sql=sql.replace(/CREATE\s+TRIGGER/i,'CREATE OR ALTER TRIGGER');
  sql=sql.replace(/\bUPDATE\(([A-Za-z_][A-Za-z_0-9]*)\)/gi,(all,c)=>'UPDATE('+q(field(ctx.self,c).target_column)+')');
  sql=sql.replace(/\bSET\s+(is_test|last_verified_meter)\s*=/gi,(all,c)=>'SET '+q(field(ctx.self,c).target_column)+'=');
  if(ctx.self==='app.diesel_locations')sql=sql.replace(/,\s*reference_version\s*=/gi,', '+q(field(ctx.self,'reference_version').target_column)+'=');
  sql=sql.replace("'Reference version cannot decrease.'","N'A versão de referência não pode diminuir.'");
  output.push(sql);
 }
 output.push(`CREATE OR ALTER TRIGGER app.TRG_FROTAS_SIMULADOS_REFERENCIA ON app.FROTAS_MEDIDORES_SIMULADOS AFTER INSERT,UPDATE,DELETE AS
 BEGIN SET NOCOUNT ON; UPDATE f SET ${q(field('app.fleets','reference_version').target_column)}=f.${q(field('app.fleets','reference_version').target_column)}+1 FROM app.FROTAS f WHERE f.FroId IN(SELECT FroId FROM inserted UNION SELECT FroId FROM deleted); END;`);
 return output;
}
export function renderNamingMigration(){
 const out=[`-- Approved APP_ABENCOADA naming migration. Requires an explicit transaction.
SET NOCOUNT ON; SET XACT_ABORT ON;
IF DB_NAME()<>N'APP_ABENCOADA' THROW 51700,N'Destino fora do escopo.',1;
IF @@TRANCOUNT=0 THROW 51701,N'Execute em transação explícita.',1;
IF EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.NamingStorage') THROW 51702,N'Migração de nomes já aplicada.',1;
IF (SELECT COUNT(*) FROM sys.tables)<>24 OR (SELECT COUNT(*) FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id)<>269 THROW 51703,N'Estrutura diferente do baseline revisado.',1;
DECLARE @lockResult int; EXEC @lockResult=sys.sp_getapplock @Resource=N'APP_ABENCOADA_Naming',@LockMode=N'Exclusive',@LockOwner=N'Transaction',@LockTimeout=15000;
IF @lockResult<0 THROW 51704,N'Não foi possível obter bloqueio da migração.',1;`];
 for(const t of tables)out.push(run(`DECLARE @n bigint; SELECT @n=COUNT_BIG(*) FROM ${fq(t.old)} WITH(TABLOCKX,HOLDLOCK);`));
 for(const m of baseline.modules){const hex=createHash('sha256').update(m.definition,'utf16le').digest('hex');out.push(`IF NOT EXISTS(SELECT 1 FROM sys.sql_modules WHERE object_id=OBJECT_ID(${lit(m.schema_name+'.'+m.object_name)}) AND HASHBYTES('SHA2_256',CONVERT(varbinary(max),definition))=0x${hex}) THROW 51705,N'Módulo SQL alterado desde a revisão.',1;`);}
 out.push(`IF EXISTS(SELECT 1 FROM private.diesel_occurrence_photos) THROW 51706,N'A tabela legada de fotos deve estar vazia.',1;`);
 for(const c of mapping){
  const original=baseline.columns.find(x=>x.schema_name+'.'+x.table_name===c.table&&x.column_name===c.column);
  if(!original)throw Error('Baseline field missing');
  out.push(`IF NOT EXISTS(SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(${lit(c.table)}) AND name=${lit(c.column)} AND TYPE_NAME(user_type_id)=${lit(original.type_name)} AND max_length=${original.max_length} AND is_nullable=${original.is_nullable?1:0}) THROW 51707,N'Campo diferente do baseline.',1;`);
  const m=c.target_type.match(/^(n?varchar)\((\d+)\)$/i);
  if(m)out.push(`IF EXISTS(SELECT 1 FROM ${fq(c.table)} WHERE DATALENGTH(CONVERT(${m[1]}(max),${q(c.column)}))>${Number(m[2])*(m[1].startsWith('n')?2:1)}${m[1]==='varchar'?` OR CONVERT(varbinary(max),CONVERT(nvarchar(max),CONVERT(varchar(max),${q(c.column)})))<>CONVERT(varbinary(max),CONVERT(nvarchar(max),${q(c.column)}))`:''}) THROW 51708,N'Texto não cabe no novo tipo sem perda.',1;`);
 }
 for(const c of fleetRefs)out.push(`IF EXISTS(SELECT 1 FROM ${fq(c.table)} c WHERE c.${q(c.column)} IS NOT NULL AND NOT EXISTS(SELECT 1 FROM app.fleets f WHERE CONVERT(varbinary(max),f.id)=CONVERT(varbinary(max),c.${q(c.column)}))) THROW 51709,N'Código de frota sem correspondência exata.',1;`);
 // Capture grants in memory; schema transfers can discard object grants.
 out.push(`CREATE TABLE #NamingPermissions(object_name nvarchar(300),column_name sysname NULL,state char(1),permission_name sysname,grantee sysname,grantor sysname);
INSERT #NamingPermissions SELECT OBJECT_SCHEMA_NAME(p.major_id)+N'.'+OBJECT_NAME(p.major_id),CASE WHEN minor_id=0 THEN NULL ELSE COL_NAME(p.major_id,p.minor_id) END,p.state,p.permission_name,USER_NAME(p.grantee_principal_id),USER_NAME(p.grantor_principal_id) FROM sys.database_permissions p JOIN sys.tables t ON t.object_id=p.major_id WHERE p.class=1;`);
 for(const m of baseline.modules.filter(x=>x.type==='TR'))out.push(run(`DROP TRIGGER ${fq(m.schema_name+'.'+m.object_name)};`));
 for(const f of [...new Map(baseline.foreign_keys.map(x=>[x.constraint_name,x])).values()])out.push(run(`ALTER TABLE ${fq(f.source_schema+'.'+f.source_table)} DROP CONSTRAINT ${q(f.constraint_name)};`));
 for(const c of baseline.checks)out.push(run(`ALTER TABLE ${fq(c.schema_name+'.'+c.table_name)} DROP CONSTRAINT ${q(c.constraint_name)};`));
 for(const c of baseline.columns.filter(x=>x.default_name))out.push(run(`ALTER TABLE ${fq(c.schema_name+'.'+c.table_name)} DROP CONSTRAINT ${q(c.default_name)};`));
 const groupedIndexes=[...new Map(baseline.indexes.map(i=>[i.schema_name+'.'+i.table_name+'.'+i.index_name,i])).values()];
 for(const i of groupedIndexes)out.push(run(i.is_primary_key||i.is_unique_constraint?`ALTER TABLE ${fq(i.schema_name+'.'+i.table_name)} DROP CONSTRAINT ${q(i.index_name)};`:`DROP INDEX ${q(i.index_name)} ON ${fq(i.schema_name+'.'+i.table_name)};`));
 out.push(run(`ALTER TABLE app.fleets ADD __NamingFroId int IDENTITY(1,1) NOT NULL;`));
 for(const c of fleetRefs){out.push(run(`UPDATE c SET ${q(c.column)}=CONVERT(nvarchar(320),f.__NamingFroId) FROM ${fq(c.table)} c JOIN app.fleets f ON CONVERT(varbinary(max),c.${q(c.column)})=CONVERT(varbinary(max),f.id);`));out.push(run(`ALTER TABLE ${fq(c.table)} ALTER COLUMN ${q(c.column)} int ${baseline.columns.find(x=>x.schema_name+'.'+x.table_name===c.table&&x.column_name===c.column).is_nullable?'NULL':'NOT NULL'};`));}
 for(const t of tables){
  for(const c of mapping.filter(x=>x.table===t.old)){
   const name=actual(t.old,c.column);
   if(c.column!==name)out.push(`EXEC sys.sp_rename @objname=${lit(fq(t.old)+'.'+q(c.column))},@newname=${lit(name)},@objtype=N'COLUMN';`);
   if(!(t.old==='app.fleets'&&c.column==='id')&&!fleetRefs.includes(c)){
    const old=baseline.columns.find(x=>x.schema_name+'.'+x.table_name===t.old&&x.column_name===c.column);
    // Convert types only after the full value-preservation preflight.
    if(c.target_type!==sqlType(old))out.push(run(`ALTER TABLE ${fq(t.old)} ALTER COLUMN ${q(name)} ${c.target_type}${old.collation_name&&/char/.test(c.target_type)?' COLLATE '+old.collation_name:''} ${old.is_nullable?'NULL':'NOT NULL'};`));
   }
  }
  if(t.old==='app.fleets')out.push(`EXEC sys.sp_rename @objname=N'[app].[fleets].[__NamingFroId]',@newname=N'FroId',@objtype=N'COLUMN';`);
  const [os,on]=t.old.split('.'),[ns,nn]=t.target.split('.');
  if(on!==nn)out.push(`EXEC sys.sp_rename @objname=${lit(fq(t.old))},@newname=${lit(nn)},@objtype=N'OBJECT';`);
  if(os!==ns)out.push(run(`ALTER SCHEMA ${q(ns)} TRANSFER ${fq(os+'.'+nn)};`));
 }
 let indexOrdinal=0;const seen=new Set();
 for(const i of groupedIndexes){
  const old=i.schema_name+'.'+i.table_name,t=tables.find(t=>t.old===old),cols=baseline.indexes.filter(x=>x.schema_name+'.'+x.table_name===old&&x.index_name===i.index_name).sort((a,b)=>a.key_ordinal-b.key_ordinal);
  const signature=JSON.stringify([old,i.type_desc,i.is_unique,i.filter_definition,cols.map(x=>[x.column_name,x.key_ordinal,x.is_included_column,x.is_descending_key])]);if(seen.has(signature))continue;seen.add(signature);
  const name=(i.is_primary_key?'PK_':i.is_unique_constraint?'UQ_':'IX_')+t.target.split('.')[1]+(i.is_primary_key?'':'_'+(++indexOrdinal));
  const keys=cols.filter(x=>!x.is_included_column).map(c=>q(field(old,c.column_name).target_column)+(c.is_descending_key?' DESC':' ASC')).join(',');
  if(i.is_primary_key||i.is_unique_constraint)out.push(run(`ALTER TABLE ${fq(t.target)} ADD CONSTRAINT ${q(name)} ${i.is_primary_key?'PRIMARY KEY':'UNIQUE'} ${i.type_desc}(${keys});`));
  else out.push(run(`CREATE ${i.is_unique?'UNIQUE ':''}${i.type_desc} INDEX ${q(name)} ON ${fq(t.target)}(${keys})${cols.some(x=>x.is_included_column)?' INCLUDE('+cols.filter(x=>x.is_included_column).map(c=>q(field(old,c.column_name).target_column)).join(',')+')':''}${i.filter_definition?' WHERE '+translatedExpression(old,i.filter_definition):''};`));
 }
 out.push(run('ALTER TABLE app.FROTAS ADD CONSTRAINT UQ_FROTAS_CodigoApp UNIQUE(FroCodApp);'));
 for(const [i,c] of baseline.checks.entries()){const old=c.schema_name+'.'+c.table_name,t=tables.find(t=>t.old===old);out.push(run(`ALTER TABLE ${fq(t.target)} WITH CHECK ADD CONSTRAINT ${q('CK_'+t.target.split('.')[1]+'_'+(i+1))} CHECK ${translatedExpression(old,c.definition)};`));}
 out.push(run(`ALTER TABLE private.OCORRENCIAS_FOTOS_LEGADO WITH CHECK ADD CONSTRAINT CK_OCORRENCIAS_FOTOS_LEGADO_VAZIA CHECK(1=0);`));
 for(const c of baseline.columns.filter(x=>x.default_name)){const old=c.schema_name+'.'+c.table_name,t=tables.find(t=>t.old===old),target=field(old,c.column_name).target_column;out.push(run(`ALTER TABLE ${fq(t.target)} ADD CONSTRAINT ${q('DF_'+t.target.split('.')[1]+'_'+target)} DEFAULT ${c.default_definition} FOR ${q(target)};`));}
 for(const [i,f] of [...new Map(baseline.foreign_keys.map(x=>[x.constraint_name,x])).values()].entries()){
  const rows=baseline.foreign_keys.filter(x=>x.constraint_name===f.constraint_name).sort((a,b)=>a.constraint_column_id-b.constraint_column_id),source=f.source_schema+'.'+f.source_table,target=f.target_schema+'.'+f.target_table;
  out.push(run(`ALTER TABLE ${fq(tables.find(t=>t.old===source).target)} WITH CHECK ADD CONSTRAINT ${q('FK_'+tables.find(t=>t.old===source).target.split('.')[1]+'_'+(i+1))} FOREIGN KEY(${rows.map(r=>q(field(source,r.source_column).target_column)).join(',')}) REFERENCES ${fq(tables.find(t=>t.old===target).target)}(${rows.map(r=>q(field(target,r.target_column).target_column)).join(',')}) ON DELETE ${f.delete_referential_action_desc.replaceAll('_',' ')} ON UPDATE ${f.update_referential_action_desc.replaceAll('_',' ')};`));
 }
 for(const trigger of [...otherTriggers(),fleetTrigger()])out.push(run(trigger));
 for(const t of tables){
  out.push(`UPDATE #NamingPermissions SET object_name=${lit(t.target)} WHERE object_name=${lit(t.old)};`);
  for(const c of mapping.filter(x=>x.table===t.old))out.push(`UPDATE #NamingPermissions SET column_name=${lit(actual(t.old,c.column))} WHERE object_name=${lit(t.target)} AND column_name=${lit(c.column)};`);
 }
 out.push(`DECLARE @obj nvarchar(300),@column sysname,@state char(1),@permission sysname,@grantee sysname,@grantor sysname,@permissionSQL nvarchar(max);
DECLARE permission_cursor CURSOR LOCAL FAST_FORWARD FOR SELECT object_name,column_name,state,permission_name,grantee,grantor FROM #NamingPermissions;
OPEN permission_cursor; FETCH NEXT FROM permission_cursor INTO @obj,@column,@state,@permission,@grantee,@grantor;
WHILE @@FETCH_STATUS=0 BEGIN
 SET @permissionSQL=CASE @state WHEN 'D' THEN N'DENY ' WHEN 'R' THEN N'REVOKE ' ELSE N'GRANT ' END+@permission+N' ON OBJECT::'+QUOTENAME(PARSENAME(@obj,2))+N'.'+QUOTENAME(PARSENAME(@obj,1))+CASE WHEN @column IS NULL THEN N'' ELSE N'('+QUOTENAME(@column)+N')' END+CASE WHEN @state='R' THEN N' FROM ' ELSE N' TO ' END+QUOTENAME(@grantee)+CASE WHEN @state='W' THEN N' WITH GRANT OPTION' ELSE N'' END+N' AS '+QUOTENAME(@grantor);
 EXEC sys.sp_executesql @permissionSQL;
 FETCH NEXT FROM permission_cursor INTO @obj,@column,@state,@permission,@grantee,@grantor;
END; CLOSE permission_cursor; DEALLOCATE permission_cursor;
DROP TABLE #NamingPermissions;
EXEC sys.sp_addextendedproperty @name=N'Abencoada.NamingStorage',@value=N'20261210-gmais-naming-storage';`);
 return out.join('\n')+'\n';
}
export function sqlType(c){return ['nvarchar','nchar'].includes(c.type_name)?`${c.type_name}(${c.max_length<0?'max':c.max_length/2})`:['varchar','char','varbinary','binary'].includes(c.type_name)?`${c.type_name}(${c.max_length<0?'max':c.max_length})`:['decimal','numeric'].includes(c.type_name)?`${c.type_name}(${c.precision},${c.scale})`:['datetimeoffset','datetime2','time'].includes(c.type_name)?`${c.type_name}(${c.scale})`:c.type_name;}
function clone(table,overrides){
 const cols=baseline.columns.filter(c=>c.schema_name+'.'+c.table_name===table&&!c.is_identity);
 const target=tables.find(t=>t.old===table).target;
 return `INSERT ${fq(target)}(${cols.map(c=>q(actual(table,c.column_name))).join(',')}) SELECT TOP(1) ${cols.map(c=>overrides[c.column_name]??'s.'+q(actual(table,c.column_name))).join(',')} FROM ${fq(target)} s;`;
}
export function renderNamingTest(){
 const n=(t,c)=>q(field(t,c).target_column);
 return `-- Synthetic fixtures. The runner rolls back the entire transaction.
SET NOCOUNT ON; SET XACT_ABORT OFF;
IF DB_NAME()<>N'APP_ABENCOADA' OR @@TRANCOUNT=0 THROW 51720,N'Teste exige banco e transação esperados.',1;
DECLARE @alias nvarchar(320)=N'TESTE-NOMES-'+CONVERT(nvarchar(36),NEWID()),@fleet int;
DECLARE @local nvarchar(320)=N'9'+CONVERT(nvarchar(30),ABS(CONVERT(bigint,CHECKSUM(NEWID()))));
DECLARE @user uniqueidentifier=(SELECT TOP(1) UsuId FROM app_auth.USUARIOS ORDER BY UsuId);
DECLARE @refuel uniqueidentifier=NEWID(),@transfer uniqueidentifier=NEWID(),@occurrence uniqueidentifier=NEWID(),@check uniqueidentifier=NEWID(),@command uniqueidentifier=NEWID();
DECLARE @question nvarchar(320)=CONVERT(nvarchar(36),NEWID());
${clone('app.fleets',{id:'@alias',name:"N'Teste sintético da migração'",reference_version:'0',is_test:'1'})}
SET @fleet=(SELECT FroId FROM app.FROTAS WHERE FroCodApp=@alias);
IF @fleet IS NULL THROW 51721,N'Inserção de frota por IDENTITY/trigger falhou.',1;
UPDATE app.FROTAS SET FroRefKm=ISNULL(FroRefKm,0)+1 WHERE FroId=@fleet AND ${n('app.fleets','reference_version')}=0;
UPDATE app.FROTAS SET FroRefKm=FroRefKm+1 WHERE FroId=@fleet AND ${n('app.fleets','reference_version')}=0;
IF @@ROWCOUNT<>0 THROW 51722,N'Versão antiga sobrescreveu a frota.',1;
INSERT app.FROTAS_MEDIDORES_SIMULADOS(FroId,FmsOrdem,FmsMedidor) VALUES(@fleet,1,N'km');
UPDATE app.FROTAS_MEDIDORES_SIMULADOS SET FmsMedidor=N'engine' WHERE FroId=@fleet;
DELETE app.FROTAS_MEDIDORES_SIMULADOS WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.FROTAS WHERE FroId=@fleet AND ${n('app.fleets','reference_version')}=4) THROW 51723,N'Versões dos detalhes não preservadas.',1;
UPDATE app.FROTAS SET ${n('app.fleets','tank_capacity')}=999.125 WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.FROTAS WHERE FroId=@fleet AND FroTanMan=1 AND FroTanLit=999.125) THROW 51724,N'Metadados de tanque não atualizados.',1;
${clone('app.diesel_locations',{local_code:'@local',last_meter:'100',last_verified_meter:'100',reference_version:'0',is_test:'1'})}
UPDATE app.LOCAIS_MATERIAIS SET ${n('app.diesel_locations','last_meter')}=101.125 WHERE ${n('app.diesel_locations','local_code')}=@local;
IF NOT EXISTS(SELECT 1 FROM app.LOCAIS_MATERIAIS WHERE ${n('app.diesel_locations','local_code')}=@local AND ${n('app.diesel_locations','last_verified_meter')}=101.125 AND ${n('app.diesel_locations','reference_version')}=1) THROW 51725,N'Trigger da registradora falhou.',1;
DECLARE @material nvarchar(320)=(SELECT TOP(1) ${n('app.diesel_locations','material_code')} FROM app.LOCAIS_MATERIAIS WHERE ${n('app.diesel_locations','local_code')}=@local);
${clone('app.records',{id:'@refuel',fleet:'@fleet',user_id:'@user',date:'CONVERT(date,GETDATE())',operator:"N'Teste sintético'",liters:'12.375',engine:'1000.5',elevator:'100.25',km:'100.75',local_code:'@local',material_code:'@material',signature:'NULL',signature_source:'NULL',submission_key:'NULL',capture_mode:'NULL',start:'NULL',end:'NULL',previous_record_id:'NULL',recorder_start:'NULL',recorder_end:'NULL',api_mode:"'manual'",removed_at:'NULL',removed_by:'NULL',removed_by_name:'NULL',removal_reason:'NULL'})}
IF NOT EXISTS(SELECT 1 FROM app.ABASTECIMENTOS WHERE AbaId=@refuel AND ${n('app.records','is_test')}=1 AND ${n('app.records','liters')}=12.375) THROW 51726,N'Abastecimento/precisão/contexto de teste falhou.',1;
${clone('app.diesel_operations',{id:'@transfer',user_id:'@user',operator:"N'Teste sintético'",kind:"'transfer'",local_code:'@local',material_code:'@material',destination:'@local',notes:"N'Teste sintético com rollback'",recorder_start:'100.125',recorder_end:'110.375',recorder_liters:'10.25',has_photo:'0',fleet:'@fleet',removed_at:'NULL',removed_by:'NULL',removed_by_name:'NULL',removal_reason:'NULL'})}
${clone('app.diesel_operations',{id:'@occurrence',user_id:'@user',operator:"N'Teste sintético'",kind:"'occurrence'",local_code:'NULL',material_code:'NULL',destination:'NULL',notes:"N'Teste sintético com rollback'",recorder_start:'NULL',recorder_end:'NULL',recorder_liters:'NULL',has_photo:'0',fleet:'@fleet',removed_at:'NULL',removed_by:'NULL',removed_by_name:'NULL',removal_reason:'NULL'})}
IF NOT EXISTS(SELECT 1 FROM app.MOVIMENTOS WHERE MovId=@transfer AND ${n('app.diesel_operations','is_test')}=1 AND ${n('app.diesel_operations','recorder_liters')}=10.25) THROW 51727,N'Transferência/contexto de teste falhou.',1;
${clone('app.diesel_checklist_templates',{fleet:'@fleet',version:'1',created_by:'@user',ChkPerExiste:'1'})}
INSERT app.CHECKLIST_PERGUNTAS(FroId,CmoVersao,CpeOrdem,CpePerguntaId,CpeTexto) VALUES(@fleet,1,1,@question,N'Pergunta sintética');
${clone('app.diesel_checklists',{id:'@check',fleet:'@fleet',template_version:'1',user_id:'@user',operator:"N'Teste sintético'",grade:"N'PERFEITO'",ChkResExiste:'1',ChkAcoExiste:'1'})}
INSERT app.CHECKLIST_RESPOSTAS(ChkId,CreOrdem,CreRespostaIdLegado,CrePerguntaId,CrePerguntaTexto,CreSituacao) VALUES(@check,1,NULL,@question,N'Pergunta sintética',N'OK');
INSERT app.CHECKLIST_PROVIDENCIAS(ChkId,CprPerguntaChave,CprObservacoes,CprResponsavelNome,CprResponsavelId,CprResolvidoEm,CprDataOriginal) VALUES(@check,@question,N'Teste',N'Teste',@user,SYSDATETIMEOFFSET(),NULL);
${clone('private.submissions',{user_id:'@user',submission_id:'@command',operation_id:'@refuel',kind:"'refuel'",normalization_version:'1',command_digest:"HASHBYTES('SHA2_256',N'Teste sintético')",EnvAviExiste:'1'})}
INSERT private.ENVIOS_AVISOS(UsuId,EnvComandoId,EavOrdem,EavCodigo) VALUES(@user,@command,1,N'TANK_CAPACITY_EXCEEDED');
DECLARE @duplicateRejected bit=0;
BEGIN TRY
${clone('private.submissions',{user_id:'@user',submission_id:'@command',operation_id:'@refuel',kind:"'refuel'",normalization_version:'1',command_digest:"HASHBYTES('SHA2_256',N'Teste sintético')",EnvAviExiste:'1'})}
END TRY BEGIN CATCH IF ERROR_NUMBER() NOT IN(2601,2627) THROW; SET @duplicateRejected=1; END CATCH;
IF @duplicateRejected=0 THROW 51728,N'Recibo duplicado aceito.',1;
INSERT private.MEDIDORES_CORRECOES(${['kind','fleet_code','reason','actor_id','actor_name','before_version','after_version','CorAntExiste','CorPosExiste'].map(c=>n('private.reference_corrections',c)).join(',')}) VALUES('fleet',@fleet,N'Teste com rollback',@user,N'Teste',0,4,0,0);
DECLARE @audit bigint=SCOPE_IDENTITY(),@rejected int=0;
BEGIN TRY UPDATE private.MEDIDORES_CORRECOES SET ${n('private.reference_corrections','after_version')}=0 WHERE CorId=@audit; END TRY BEGIN CATCH IF ERROR_NUMBER()<>547 THROW; SET @rejected+=1; END CATCH;
BEGIN TRY
 IF OBJECT_ID(N'private.OCORRENCIAS_FOTOS_LEGADO',N'U') IS NULL SET @rejected+=1;
 ELSE EXEC sys.sp_executesql N'INSERT private.OCORRENCIAS_FOTOS_LEGADO(MovId,ArqConteudoLegado) VALUES(@id,N''Teste bloqueado'')',N'@id uniqueidentifier',@occurrence;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>547 THROW; SET @rejected+=1; END CATCH;
IF @rejected<>2 THROW 51729,N'Proteções de auditoria/foto legada falharam.',1;
IF NOT EXISTS(SELECT 1 FROM app.CHECKLIST_RESPOSTAS r JOIN app.CHECKLISTS c ON c.ChkId=r.ChkId WHERE c.ChkId=@check AND c.FroId=@fleet) THROW 51730,N'Checklist/detalhes sem vínculo.',1;
SELECT N'passed' result,4 operation_types,4 reference_version,1 duplicate_receipt_rejected,1 legacy_photo_rejected,N'rollback required' persistence;`;
}
if(process.argv.includes('--generate')){
 await writeFile(new URL('./migrations/20261210-gmais-naming-storage.sql',import.meta.url),renderNamingMigration());
 await writeFile(new URL('./naming-projections.json',import.meta.url),JSON.stringify(tables.map(t=>({...t,before:projection(t.old),after:projection(t.old,true)})),null,2)+'\n');
 await writeFile(new URL('./diagnostics/test-naming-storage.sql',import.meta.url),renderNamingTest()+'\n');
 console.log('Generated ordered naming migration and 24 preservation projections.');
}
