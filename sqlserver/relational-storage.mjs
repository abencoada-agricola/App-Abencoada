import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const q=x=>'['+x.replaceAll(']',']]')+']';
const lit=x=>"N'"+x.replaceAll("'","''")+"'";
const fq=t=>t.split('.').map(q).join('.');
const exec=s=>'EXEC sys.sp_executesql '+lit(s)+';';
const val=(j,path)=>{const p=path.split('.');const leaf=p.pop();return `(SELECT v.[value] FROM OPENJSON(${j},${lit('$'+(p.length?'.'+p.join('.'):''))}) v WHERE v.[key]=${lit(leaf)})`;};
const field=(name,type,path,extra={})=>({name,type,path,...extra});
const bits=(prefix,keys)=>keys.map(([suffix,path])=>field(prefix+suffix,'bit',path));
const meters=prefix=>bits(prefix,[['Km','km'],['Mot','engine'],['Ele','elevator']]);
const readings=prefix=>['Km','Mot','Ele'].map((s,i)=>field(prefix+s,'decimal(28,8)',['km','engine','elevator'][i]));
const dates=(prefix,path)=>[field(prefix,'datetimeoffset(7)',path),field(prefix+'Txt','nvarchar(128)',path)];
const person=prefix=>[
 field(prefix+'Id','uniqueidentifier','id'),field(prefix+'Nome','nvarchar(max)','name'),
 field(prefix+'Email','nvarchar(320)','email'),field(prefix+'Usuario','nvarchar(320)','username'),
 field(prefix+'Perfil','nvarchar(30)','role'),field(prefix+'Estado','nvarchar(30)','state'),
 field(prefix+'Acao','nvarchar(30)','action'),field(prefix+'Removido','bit','removed'),
 ...bits(prefix+'Perm',[['Abas','permissions.refuel'],['Trans','permissions.transfer'],['Chk','permissions.checklist'],['Ocor','permissions.occurrence']]),
 field(prefix+'PermExiste','bit','permissions',{presence:true})];
export const objects=[
 {table:'app.fleets',column:'meter_fields',prefix:'FroMed',fields:meters('FroMed')},
 {table:'app.fleets',column:'gmais_readings',prefix:'FroRef',fields:[...readings('FroRef'),field('FroRefOri','nvarchar(max)','source'),...dates('FroRefDat','recordedAt'),field('FroSimExiste','bit','simulatedFields',{presence:true})],extraKeys:['simulatedFields']},
 {table:'app.fleets',column:'tank_reference',prefix:'FroTan',fields:[field('FroTanMan','bit','manual'),field('FroTanObs','nvarchar(max)','note'),field('FroTanOri','nvarchar(max)','source'),field('FroTanLit','decimal(28,8)','referenceLiters'),...dates('FroTanDat','updatedAt'),...dates('FroTanPes','researchedAt')]},
 {table:'app.members',column:'permissions',prefix:'UsuPerm',fields:bits('UsuPerm',[['Abas','refuel'],['Trans','transfer'],['Chk','checklist'],['Ocor','occurrence']])},
 {table:'app.settings',column:'value',prefix:'Cfg',fields:bits('Cfg',[['DatFut','futureDate'],['ConfMed','matchMeter'],['ChkAtv','checklistEnabled']])},
 {table:'app.records',column:'measured_fields',prefix:'RegMed',fields:meters('RegMed')},
 {table:'app.records',column:'previous_readings',prefix:'RegAnt',fields:[...readings('RegAnt'),...dates('RegAntDat','recordedAt')]},
 {table:'private.removed_members',column:'member_data',prefix:'MemRem',fields:person('MemRem')},
 {table:'private.user_access_audit',column:'previous_access',prefix:'AcsAnt',fields:person('AcsAnt')},
 {table:'private.user_access_audit',column:'new_access',prefix:'AcsPos',fields:person('AcsPos')},
 ...['before_value','after_value'].map((column,i)=>({table:'private.reference_corrections',column,prefix:i?'CorPos':'CorAnt',emptyOnly:true,fields:[...readings(i?'CorPos':'CorAnt'),field((i?'CorPos':'CorAnt')+'Loc','decimal(28,8)','reading'),field((i?'CorPos':'CorAnt')+'Ori','nvarchar(max)','source'),...dates((i?'CorPos':'CorAnt')+'Dat','recordedAt')]}))
];
export const arrays=[
 {table:'app.fleets',column:'gmais_readings',path:'$.simulatedFields',target:'dbo.APPFROSIM',parent:['id'],parentNames:['FroId'],parentTypes:['nvarchar(320)'],fields:[field('SimMed','nvarchar(30)','',{primitive:true})]},
 {table:'app.diesel_checklist_templates',column:'questions',target:'dbo.APPCHKPER',parent:['fleet','version'],parentNames:['FroId','ChkVer'],parentTypes:['nvarchar(320)','int'],fields:[field('PerId','nvarchar(320)','id'),field('PerTexto','nvarchar(max)','text')]},
 {table:'app.diesel_checklists',column:'answers',target:'dbo.APPCHKRES',parent:['id'],parentNames:['ChkId'],parentTypes:['uniqueidentifier'],fields:[field('ResId','nvarchar(320)','id'),field('PerId','nvarchar(320)','question_id'),field('PerTexto','nvarchar(max)','text'),field('ResSituacao','nvarchar(50)','status')]},
 {table:'app.diesel_checklists',column:'resolutions',target:'dbo.APPCHKACO',dictionary:true,parent:['id'],parentNames:['ChkId'],parentTypes:['uniqueidentifier'],fields:[field('AcoObs','nvarchar(max)','notes'),field('AcoOperador','nvarchar(max)','operator'),field('AcoUsuId','uniqueidentifier','userId'),...dates('AcoDat','resolvedAt')]},
 {table:'private.submissions',column:'warnings',target:'dbo.APPENVAVI',parent:['user_id','submission_id'],parentNames:['UsuId','EnvId'],parentTypes:['uniqueidentifier','uniqueidentifier'],fields:[field('AviCodigo','nvarchar(max)','',{primitive:true})]}
];
export const removed=[...new Set([...objects,...arrays.filter(a=>!a.path)].map(s=>s.table+'.'+s.column))];
export const arrayPresence={questions:'ChkPerExiste',answers:'ChkResExiste',resolutions:'ChkAcoExiste',warnings:'EnvAviExiste'};
const staged=[...new Set([...objects,...arrays].map(s=>s.table))];
const cache=t=>'#REL_'+t.replace('.','_');
function expression(j,f){
 if(f.presence){const p=f.path.split('.');const k=p.pop();return `CONVERT(bit,CASE WHEN EXISTS(SELECT 1 FROM OPENJSON(${j},${lit('$'+(p.length?'.'+p.join('.'):''))}) z WHERE z.[key]=${lit(k)}) THEN 1 ELSE 0 END)`;}
 const raw=f.primitive?'a.[value]':val(j,f.path);
 if(f.type==='bit')return `CONVERT(bit,CASE ${raw} WHEN N'true' THEN 1 WHEN N'false' THEN 0 END)`;
 return `TRY_CONVERT(${f.type},${raw}${f.type==='datetimeoffset(7)'?',127':''})`;
}
function validation(j,f){
 if(f.presence)return '';
 const raw=f.primitive?'a.[value]':val(j,f.path);
 const bound=/^nvarchar\((\d+)\)$/.exec(f.type);
 let bad=f.type==='bit'?`${raw} NOT IN(N'true',N'false')`:`${expression(j,f)} IS NULL`;
 if(bound)bad+=` OR DATALENGTH(${raw})>${Number(bound[1])*2}`;
 if(f.type==='decimal(28,8)')bad+=` OR TRY_CONVERT(decimal(38,18),${raw})<>${expression(j,f)}`;
 if(f.type==='uniqueidentifier')bad+=` OR LEN(${raw})<>36`;
 return `${raw} IS NOT NULL AND (${bad})`;
}
function shapeGuard(j,fields,extras=[]){
 const root=[...new Set([...fields.map(f=>f.path.split('.')[0]),...extras])];
 const checks=[`EXISTS(SELECT 1 FROM OPENJSON(${j}) z WHERE z.[key] NOT IN(${root.map(lit).join(',')}))`];
 const nested=[...new Set(fields.filter(f=>f.path.includes('.')).map(f=>f.path.split('.')[0]))];
 for(const parent of nested){const keys=fields.filter(f=>f.path.startsWith(parent+'.')).map(f=>f.path.split('.')[1]);checks.push(`EXISTS(SELECT 1 FROM OPENJSON(${j},${lit('$.'+parent)}) z WHERE z.[key] NOT IN(${[...new Set(keys)].map(lit).join(',')}))`);}
 for(const f of fields){
  if(f.primitive)continue;
  const parts=f.path.split('.');const leaf=parts.pop();
  const types=f.presence?(f.path==='simulatedFields'?'4':'5'):f.type==='bit'?'0,3':f.type.startsWith('decimal')?'0,1,2':'0,1';
  checks.push(`EXISTS(SELECT 1 FROM OPENJSON(${j},${lit('$'+(parts.length?'.'+parts.join('.'):''))}) z WHERE z.[key]=${lit(leaf)} AND z.type NOT IN(${types}))`);
 }
 return checks.join(' OR ');
}
const difference=(left,right)=>`IF EXISTS(${left} EXCEPT ${right}) OR EXISTS(${right} EXCEPT ${left}) THROW 51505,N'Divergência na conferência dos dados relacionais.',1;`;
const compare=(expression,type)=>type.startsWith('nvarchar')?`CONVERT(varbinary(max),${expression})`:expression;
export function renderRelationalMigration(){
 const lines=[
 '-- Generated from sqlserver/relational-storage.mjs; no records or credentials.',
 'SET NOCOUNT ON; SET XACT_ABORT ON;',
 "IF DB_NAME()<>N'APP_ABENCOADA' THROW 51500,N'Destino diferente de APP_ABENCOADA.',1;",
 "IF @@TRANCOUNT=0 THROW 51501,N'Execute com transação explícita e backup validado.',1;",
 'DECLARE @lock int;',
 "EXEC @lock=sys.sp_getapplock @Resource=N'AbencoadaRelationalStorage',@LockMode=N'Exclusive',@LockOwner=N'Transaction',@LockTimeout=15000;",
 "IF @lock<0 THROW 51502,N'Não foi possível bloquear a migração.',1;",
 "IF EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.RelationalStorage') RETURN;"
 ];
 for(const t of staged)lines.push(`SELECT * INTO ${q(cache(t))} FROM ${fq(t)} WITH(TABLOCKX,HOLDLOCK);`);
 // All guards run before any data conversion or schema removal.
 for(const s of objects){const j='p.'+q(s.column);const raw='p.'+q(s.column);const where=s.emptyOnly?`${raw} IS NOT NULL`:`${raw} IS NOT NULL AND (LEFT(LTRIM(${raw}),1)<>N'{' OR ${shapeGuard(j,s.fields,s.extraKeys)})`;
  lines.push(`IF EXISTS(SELECT 1 FROM ${q(cache(s.table))} p WHERE ${where}) THROW 51503,${lit('Estrutura JSON não mapeada em '+s.table+'.'+s.column)},1;`);
  const invalid=s.fields.map(f=>validation(j,f)).filter(Boolean).map(x=>'('+x+')').join(' OR ');
  lines.push(`IF EXISTS(SELECT 1 FROM ${q(cache(s.table))} p WHERE ${invalid}) THROW 51504,N'Valor incompatível com o tipo de destino.',1;`);
 }
 for(const a of arrays){const j='p.'+q(a.column),from=`FROM ${q(cache(a.table))} p CROSS APPLY OPENJSON(${j}${a.path?','+lit(a.path):''}) a`;
  if(!a.path)lines.push(`IF EXISTS(SELECT 1 FROM ${q(cache(a.table))} p WHERE ${j} IS NOT NULL AND LEFT(LTRIM(${j}),1)<>${lit(a.dictionary?'{':'[')}) THROW 51503,N'Coleção com formato não mapeado.',1;`);
  lines.push(`IF EXISTS(SELECT 1 ${from} WHERE a.type<>${a.fields[0].primitive?1:5}) THROW 51503,N'Item de coleção com formato não mapeado.',1;`);
  if(!a.fields[0].primitive)lines.push(`IF EXISTS(SELECT 1 ${from} WHERE ${shapeGuard('a.[value]',a.fields)}) THROW 51503,N'Campo de detalhe não mapeado.',1;`);
  const invalid=a.fields.map(f=>validation('a.[value]',f)).filter(Boolean).map(x=>'('+x+')').join(' OR ');
  lines.push(`IF EXISTS(SELECT 1 ${from} WHERE ${invalid}${a.dictionary?' OR DATALENGTH(a.[key])>640':''}) THROW 51504,N'Valor de detalhe incompatível.',1;`);
 }
 lines.push('DROP TRIGGER app.diesel_vehicle_meters_and_tank;');
 for(const name of ['FroMedKm','FroMedMot','FroMedEle','FroRefKm','FroRefMot','FroRefEle','FroRefOri','FroRefDat'])lines.push(`ALTER TABLE app.fleets DROP COLUMN ${q(name)};`);
 for(const s of objects){
  const fields=[field(s.prefix+'Existe','bit',''),...s.fields];
  for(const f of fields)lines.push(exec(`ALTER TABLE ${fq(s.table)} ADD ${q(f.name)} ${f.type} NULL;`));
  const assignments=[`${q(s.prefix+'Existe')}=CONVERT(bit,CASE WHEN p.${q(s.column)} IS NULL THEN 0 ELSE 1 END)`,...s.fields.map(f=>q(f.name)+'='+expression('p.'+q(s.column),f))];
  lines.push(exec(`UPDATE p SET ${assignments.join(',')} FROM ${fq(s.table)} p;`));
  // Compare every converted field with its value from the locked original snapshot.
  const pk=s.table==='app.fleets'?'id':s.table==='app.members'?'email':s.table==='app.settings'?'id':s.table==='private.removed_members'?'email':'id';
  const pkType=['app.fleets','app.members','app.settings','private.removed_members'].includes(s.table)?'nvarchar(320)':'other';
  const expect=[compare(`p.${q(pk)}`,pkType),`CONVERT(bit,CASE WHEN p.${q(s.column)} IS NULL THEN 0 ELSE 1 END)`,...s.fields.map(f=>compare(expression('p.'+q(s.column),f),f.type))].join(',');
  const actual=[compare(q(pk),pkType),...fields.map(f=>compare(q(f.name),f.type))].join(',');
  lines.push(exec(difference(`SELECT ${expect} FROM ${q(cache(s.table))} p`,`SELECT ${actual} FROM ${fq(s.table)}`)));
 }
 for(const a of arrays){
  const key=a.dictionary?'PerChave':'IteSeq';const defs=[...a.parentNames.map((n,i)=>q(n)+' '+a.parentTypes[i]+(a.parentTypes[i].startsWith('nvarchar')?' COLLATE Latin1_General_100_BIN2':'')+' NOT NULL'),q(key)+' '+(a.dictionary?'nvarchar(320) COLLATE Latin1_General_100_BIN2':'int')+' NOT NULL',...a.fields.map(f=>q(f.name)+' '+f.type+' NULL')];
  if(!a.path){
   const flag=arrayPresence[a.column];
   lines.push(exec(`ALTER TABLE ${fq(a.table)} ADD ${q(flag)} bit NULL;`));
   lines.push(exec(`UPDATE ${fq(a.table)} SET ${q(flag)}=CONVERT(bit,CASE WHEN ${q(a.column)} IS NULL THEN 0 ELSE 1 END);`));
   const ep=[...a.parent.map((n,i)=>compare('p.'+q(n),a.parentTypes[i])),`CONVERT(bit,CASE WHEN p.${q(a.column)} IS NULL THEN 0 ELSE 1 END)`].join(',');
   const ap=[...a.parent.map((n,i)=>compare(q(n),a.parentTypes[i])),q(flag)].join(',');
   lines.push(exec(difference(`SELECT ${ep} FROM ${q(cache(a.table))} p`,`SELECT ${ap} FROM ${fq(a.table)}`)));
   lines.push(exec(`ALTER TABLE ${fq(a.table)} ALTER COLUMN ${q(flag)} bit NOT NULL;`));
  }
  defs.push(`CONSTRAINT ${q('PK_'+a.target.split('.')[1])} PRIMARY KEY (${[...a.parentNames,key].map(q).join(',')})`);
  defs.push(`CONSTRAINT ${q('FK_'+a.target.split('.')[1])} FOREIGN KEY (${a.parentNames.map(q).join(',')}) REFERENCES ${fq(a.table)} (${a.parent.map(q).join(',')})`);
  lines.push(exec(`CREATE TABLE ${fq(a.target)} (${defs.join(',')});`));
  const expressions=[...a.parent.map(n=>'p.'+q(n)),a.dictionary?'a.[key]':'TRY_CONVERT(int,a.[key])+1',...a.fields.map(f=>expression('a.[value]',f))].join(',');
  const from=`FROM ${q(cache(a.table))} p CROSS APPLY OPENJSON(p.${q(a.column)}${a.path?','+lit(a.path):''}) a`;
  const columns=[...a.parentNames,key,...a.fields.map(f=>f.name)].map(q).join(',');
  lines.push(exec(`INSERT INTO ${fq(a.target)} (${columns}) SELECT ${expressions} ${from};`));
  const expectedCompare=[...a.parent.map((n,i)=>compare('p.'+q(n),a.parentTypes[i])),a.dictionary?compare('a.[key]','nvarchar(320)'):'TRY_CONVERT(int,a.[key])+1',...a.fields.map(f=>compare(expression('a.[value]',f),f.type))].join(',');
  const actualCompare=[...a.parentNames.map((n,i)=>compare(q(n),a.parentTypes[i])),compare(q(key),a.dictionary?'nvarchar(320)':'int'),...a.fields.map(f=>compare(q(f.name),f.type))].join(',');
  lines.push(exec(difference(`SELECT ${expectedCompare} ${from}`,`SELECT ${actualCompare} FROM ${fq(a.target)}`)));
 }
 // Remove only constraints/defaults that depend on one of the 16 retired columns.
 lines.push('DECLARE @drop nvarchar(max)=N\'\';');
 const predicate=removed.map(x=>{const a=x.split('.');const c=a.pop();return `(k.parent_object_id=OBJECT_ID(${lit(a.join('.'))}) AND CHARINDEX(${lit(q(c))},k.definition)>0)`;}).join(' OR ');
 lines.push(`SELECT @drop=@drop+N'ALTER TABLE '+QUOTENAME(OBJECT_SCHEMA_NAME(k.parent_object_id))+N'.'+QUOTENAME(OBJECT_NAME(k.parent_object_id))+N' DROP CONSTRAINT '+QUOTENAME(k.name)+N';' FROM sys.check_constraints k WHERE ${predicate};`);
 const defpredicate=removed.map(x=>{const a=x.split('.');const c=a.pop();return `(d.parent_object_id=OBJECT_ID(${lit(a.join('.'))}) AND c.name=${lit(c)})`;}).join(' OR ');
 lines.push(`SELECT @drop=@drop+N'ALTER TABLE '+QUOTENAME(OBJECT_SCHEMA_NAME(d.parent_object_id))+N'.'+QUOTENAME(OBJECT_NAME(d.parent_object_id))+N' DROP CONSTRAINT '+QUOTENAME(d.name)+N';' FROM sys.default_constraints d JOIN sys.columns c ON c.object_id=d.parent_object_id AND c.column_id=d.parent_column_id WHERE ${defpredicate};`, 'EXEC sys.sp_executesql @drop;');
 for(const x of removed){const a=x.split('.');const c=a.pop();lines.push(exec(`ALTER TABLE ${fq(a.join('.'))} DROP COLUMN ${q(c)};`));}
 lines.push('DROP FUNCTION private.valid_feature_access;','DROP FUNCTION private.valid_meter_fields;');
 lines.push(exec("ALTER TABLE app.fleets ADD CONSTRAINT CK_FroMedScalar CHECK (FroMedExiste=1 AND FroMedKm IS NOT NULL AND FroMedMot IS NOT NULL AND FroMedEle IS NOT NULL AND (FroMedKm=1 OR FroMedMot=1 OR FroMedEle=1) AND (type IN(N'Trator',N'Colhedora') OR FroMedEle=0));"));
 lines.push(exec("ALTER TABLE app.members ADD CONSTRAINT CK_UsuPermScalar CHECK (UsuPermExiste=1 AND UsuPermAbas IS NOT NULL AND UsuPermTrans IS NOT NULL AND UsuPermChk IS NOT NULL AND UsuPermOcor IS NOT NULL);"));
 const old=['id','name','type','active','model','tank_capacity','is_test','tank_reference','reference_version'].filter(n=>n!=='tank_reference');
 const fleetColumns=[...old,...objects.filter(s=>s.table==='app.fleets').flatMap(s=>[s.prefix+'Existe',...s.fields.map(f=>f.name)])];
 const reference=objects.find(s=>s.column==='gmais_readings').fields.map(f=>f.name);
 const assign=n=>{
  if(n==='FroMedKm')return "CASE WHEN source.type NOT IN(N'Trator',N'Colhedora') AND source.FroMedMot=0 THEN CONVERT(bit,1) ELSE source.FroMedKm END";
  if(n==='FroMedEle')return "CASE WHEN source.type IN(N'Trator',N'Colhedora') THEN source.FroMedEle ELSE CONVERT(bit,0) END";
  if(n==='reference_version')return `CASE WHEN source.reference_version=target.reference_version AND EXISTS(SELECT ${reference.map(n=>'source.'+q(n)).join(',')} EXCEPT SELECT ${reference.map(n=>'target.'+q(n)).join(',')}) THEN target.reference_version+1 ELSE source.reference_version END`;
  const capacity="EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity)";
  const changes={FroTanExiste:'CONVERT(bit,1)',FroTanMan:'CONVERT(bit,1)',FroTanLit:'source.tank_capacity',FroTanDat:'SYSDATETIMEOFFSET()',FroTanDatTxt:'CONVERT(nvarchar(128),SYSDATETIMEOFFSET(),127)',FroTanObs:'NULL',FroTanOri:'NULL',FroTanPes:'NULL',FroTanPesTxt:'NULL'};
  if(n in changes)return `CASE WHEN ${capacity} THEN ${changes[n]} ELSE source.${q(n)} END`;
  return 'source.'+q(n);
 };
 const trigger=`CREATE TRIGGER app.diesel_vehicle_meters_and_tank ON app.fleets INSTEAD OF INSERT,UPDATE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM inserted i JOIN app.fleets p ON p.id=i.id WHERE i.reference_version<p.reference_version) THROW 51013,N'A versão de referência não pode diminuir.',1; MERGE app.fleets AS target USING inserted AS source ON target.id=source.id WHEN MATCHED THEN UPDATE SET ${fleetColumns.filter(n=>n!=='id').map(n=>q(n)+'='+assign(n)).join(',')} WHEN NOT MATCHED THEN INSERT (${fleetColumns.map(q).join(',')}) VALUES (${fleetColumns.map(n=>n==='FroMedKm'?"CASE WHEN source.type NOT IN(N'Trator',N'Colhedora') AND source.FroMedMot=0 THEN CONVERT(bit,1) ELSE source.FroMedKm END":n==='FroMedEle'?"CASE WHEN source.type IN(N'Trator',N'Colhedora') THEN source.FroMedEle ELSE CONVERT(bit,0) END":'source.'+q(n)).join(',')}); END;`;
 lines.push(exec(trigger));
 for(const s of objects)lines.push(exec(`ALTER TABLE ${fq(s.table)} ALTER COLUMN ${q(s.prefix+'Existe')} bit NOT NULL;`));
 lines.push("EXEC sys.sp_updateextendedproperty @name=N'Abencoada.FleetScalarColumns',@value=N'replaced-by-relational-20261208',@level0type=N'SCHEMA',@level0name=N'app',@level1type=N'TABLE',@level1name=N'fleets';");
 lines.push("EXEC sys.sp_addextendedproperty @name=N'Abencoada.RelationalStorage',@value=N'20261208-relational-storage';");
 for(const t of staged)lines.push(`DROP TABLE ${q(cache(t))};`);
 return lines.join('\n')+'\n';
}
export function renderDictionary(){
 const out=[
  '# Armazenamento relacional do APP_ABENCOADA',
  '',
  '## Estado aplicado em 08/12/2026',
  '',
  'Os 16 campos JSON foram removidos após conversão e conferência dos valores. O banco contém 24 tabelas e 269 colunas. As oito projeções calculadas de frota foram substituídas por colunas normais graváveis. Não foram recriadas as 16 estruturas vazias do ERP anteriormente retiradas, nem alterado o GMAIS_ABENCOADA.',
  '',
  '**A API hospedada precisa ser adaptada.** A verificação de login após a conversão respondeu HTTP 503. Contas, hashes de senha e sessões existentes foram preservados, mas esse resultado não comprova login funcional. O código dessa API hospedada não está disponível neste checkout. O site e o APK publicados continuam com o contrato HTTP anterior e não foram substituídos nesta etapa.',
  '',
  'Os nomes abaixo são extensões relacionais do aplicativo com prefixos de entidade. Não representam uma cópia exata das tabelas oficiais do ERP nem definem os códigos de empresa/filial, situação ou o catálogo oficial de Frente de Trabalho.',
  '',
  '## Contrato de armazenamento',
  '',
  'Colunas `...Existe` distinguem um objeto/coleção anteriormente nulo de um objeto/coleção existente. `1` indica existência; `0` indica ausência. Campos numéricos ausentes continuam NULL; não usar zero como substituição automática. Nas colunas de medidores e permissões, os valores bit representam habilitado/desabilitado. Datas possuem também o texto ISO original em coluna `...Txt` para preservar a informação original, inclusive registros que continham somente uma data.',
  '',
  'Os campos de existência de objeto e de coleção são obrigatórios, sem default implícito. A API adaptada deve informá-los ao inserir novos registros. As três configurações de medidor da frota e as quatro permissões do membro são verificadas por CHECKs. Leituras mantêm decimal(28,8). Chaves textuais de frota nas tabelas de detalhes usam a mesma collation Latin1_General_100_BIN2 da chave original.',
  ''
 ];
 for(const s of objects){
  out.push(`### ${s.table}.${s.column} → colunas de ${s.table}`,'','| Coluna nova | Tipo SQL | Valor anterior |','| --- | --- | --- |',`| ${s.prefix}Existe | bit NOT NULL | Existência do objeto |`);
  for(const f of s.fields)out.push(`| ${f.name} | ${f.type} NULL | ${f.presence?'Existência de ':''}${f.path} |`);
  if(s.emptyOnly)out.push('','Não havia estados anteriores/posteriores preenchidos nessa origem. A migração bloqueia objetos preenchidos não mapeados. A API deve gravar os estados de leitura de frota/local nos campos tipados acima, sem recriar o recipiente JSON.');
  out.push('');
 }
 out.push('## Coleções convertidas em detalhes relacionais','');
 for(const a of arrays){
  out.push(`### ${a.table}.${a.column}${a.path?' / '+a.path:''} → ${a.target}`,'','| Coluna | Tipo SQL | Vínculo ou conteúdo |','| --- | --- | --- |');
  a.parentNames.forEach((n,i)=>out.push(`| ${n} | ${a.parentTypes[i]} NOT NULL | ${a.table}.${a.parent[i]} |`));
  out.push(`| ${a.dictionary?'PerChave':'IteSeq'} | ${a.dictionary?'nvarchar(320)':'int'} NOT NULL | ${a.dictionary?'Chave da pergunta resolvida':'Ordem original, iniciando em 1'} |`);
  for(const f of a.fields)out.push(`| ${f.name} | ${f.type} NULL | ${f.primitive?'Valor do item':f.path} |`);
  if(!a.path)out.push('',`A coluna ${a.table}.${arrayPresence[a.column]} indica a existência da coleção original. A PK é composta pelos vínculos acima e pela ${a.dictionary?'chave da pergunta':'sequência'}.`);
  out.push('','A FK aponta para o registro pai existente. Não excluir nem trocar UUIDs ou códigos para recriar os vínculos.','');
 }
 out.push('## Regras preservadas e adaptação da API','',
  '- A trigger de frotas mantém a normalização de medidores por tipo de veículo, impede redução de reference_version, incrementa a versão ao alterar referências e registra capacidade manual, valor e data quando o tanque muda.',
  '- Alterações nos detalhes APPFROSIM incrementam a versão da referência da frota por trigger própria. A API deve retornar a versão final da transação, pois mais de uma alteração na mesma transação pode incrementá-la mais de uma vez.',
  '- Permissões passam a ser lidas/gravadas nos quatro campos UsuPerm*. A API deve compor o objeto HTTP de permissões em memória, inclusive no login/bootstrap.',
  '- Perguntas e respostas mantêm sua ordem por IteSeq. ResId e PerId preservam os dois identificadores que estavam presentes em respostas históricas; não substituir um pelo outro automaticamente.',
  '- Para salvar checklist, resolução, recibo ou aviso, gravar cabeçalho e detalhes na mesma transação. Preservar a chave user_id/submission_id, operation_id, command_digest e normalization_version existentes.',
  '- Não recalcular digests dos comandos antigos nem alterar os comandos congelados, filas ou recibos dos aparelhos. A adaptação SQL deve manter o contrato HTTP aceito pelo site e pelo Android, sempre que possível.',
  '- Auditorias anteriores/posteriores e membros removidos possuem campos próprios para restauração e rastreabilidade. Não transformar os snapshots novamente em texto JSON no banco.',
  '- O corpo HTTP pode continuar usando a serialização exigida pelo contrato da API; essa serialização de transporte não exige campos JSON no SQL.',
  '- O backend SQL local anterior e seus scripts históricos usam o modelo antigo. Não instalá-los sobre este banco nem reaplicar migrações históricas para recriar os JSONs. O responsável deve revisar seus modelos/consultas e seu mecanismo de migrations antes de publicar.',
  '',
  '## Validação e recuperação','',
  'Foi criado backup SQL COPY_ONLY sem compressão e com CHECKSUM no diretório de backup do próprio servidor; RESTORE VERIFYONLY WITH CHECKSUM foi aprovado. A edição Web recusou compressão, então a execução foi refeita sem ela. Nenhum backup ou registro operacional foi publicado no GitHub.',
  '',
  'A migração foi ensaiada com rollback, verificou todas as propriedades mapeadas e comparou cada campo e item convertido antes de retirar os recipientes JSON. Textos foram comparados como bytes para respeitar caixa e acentos. Testes bloquearam propriedades desconhecidas, números inválidos e precisão não representável. As demais colunas das 19 tabelas foram comparadas por SHA-256 antes do commit. Testes de atualização escalar, versões, tanque e avisos foram revertidos.',
  '',
  'A conferência final encontrou zero campos JSON antigos, zero CHECKs de ISJSON, zero colunas calculadas e zero módulos SQL persistidos dependentes de JSON_VALUE, JSON_MODIFY, OPENJSON ou ISJSON. O marco Abencoada.RelationalStorage identifica a aplicação e permite reexecução sem repetir a conversão.',
  '',
  'As migrações aplicadas são [conversão relacional](../../sqlserver/migrations/20261208-relational-storage.sql) e [versão dos detalhes de simulação](../../sqlserver/migrations/20261208-zz-relational-reference-version.sql). Mudanças posteriores exigem novas migrações. A recuperação do estado anterior exige restaurar o backup com o provedor, considerando gravações posteriores; não executar RESTORE automaticamente.',
  '',
  'A [consulta de frotas com valores simples](../../sqlserver/diagnostics/frotas-colunas-simples.sql) continua válida. Consultas antigas que selecionam os campos removidos precisam ser atualizadas.',''
 );
 return out.join('\n');
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const url=new URL('./migrations/20261208-relational-storage.sql',import.meta.url);
 const sql=renderRelationalMigration();let current;try{current=await readFile(url,'utf8')}catch(e){if(e.code!=='ENOENT')throw e;}
 if(current&&current!==sql)throw Error('Migração existente divergente; uma migração aplicada não deve ser editada.');
 if(!current)await writeFile(url,sql);console.log(`Contrato relacional: ${removed.length} campos e ${arrays.length} tabelas de detalhes.`);
 if(process.argv.includes('--dictionary'))await writeFile(new URL('../docs/api-v1/armazenamento-relacional.md',import.meta.url),renderDictionary());
}
