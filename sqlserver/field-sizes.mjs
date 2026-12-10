import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
export const baseline=JSON.parse(await readFile(new URL('../docs/database/APP_ABENCOADA-20261210.schema.json',import.meta.url),'utf8'));
export const review=JSON.parse(await readFile(new URL('./field-sizes-plan.json',import.meta.url),'utf8'));
export const changes=review.filter(c=>c.before!==c.after);
const q=x=>'['+x.replaceAll(']',']]')+']',fq=x=>x.split('.').map(q).join('.'),lit=x=>"N'"+x.replaceAll("'","''")+"'",exec=x=>'EXEC sys.sp_executesql '+lit(x)+';';
export const tables=baseline.tables.map(t=>t.schema_name+'.'+t.table_name);
export const projections=tables.map(table=>({table,sql:`SELECT * FROM ${fq(table)} ORDER BY ${baseline.indexes.filter(i=>i.schema_name+'.'+i.table_name===table&&i.is_primary_key).sort((a,b)=>a.key_ordinal-b.key_ordinal).map(i=>q(i.column_name)).join(',')} FOR JSON PATH,INCLUDE_NULL_VALUES`}));
export function render(){
 const out=[`-- Field capacities reviewed individually. No rename, trimming or rounding.
SET NOCOUNT ON; SET XACT_ABORT ON;
IF DB_NAME()<>N'APP_ABENCOADA' OR @@TRANCOUNT=0 THROW 51800,N'Execute no APP_ABENCOADA em transação explícita.',1;
IF NOT EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.NamingStorage') THROW 51801,N'Padronização de nomes ausente.',1;
IF EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.FieldSizes') THROW 51802,N'Ajuste de tamanhos já aplicado.',1;
IF (SELECT COUNT(*) FROM sys.tables)<>24 OR (SELECT COUNT(*) FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id)<>270 OR (SELECT COUNT(*) FROM sys.check_constraints)<>50 THROW 51803,N'Baseline inesperado.',1;
DECLARE @lock int; EXEC @lock=sys.sp_getapplock @Resource=N'APP_ABENCOADA_FieldSizes',@LockMode=N'Exclusive',@LockOwner=N'Transaction',@LockTimeout=15000;
IF @lock<0 THROW 51804,N'Banco ocupado.',1;`];
 for(const table of tables)out.push(exec(`DECLARE @n bigint; SELECT @n=COUNT_BIG(*) FROM ${fq(table)} WITH(TABLOCKX,HOLDLOCK);`));
 for(const m of baseline.modules)out.push(`IF NOT EXISTS(SELECT 1 FROM sys.sql_modules WHERE object_id=OBJECT_ID(${lit(m.schema_name+'.'+m.object_name)}) AND HASHBYTES('SHA2_256',CONVERT(varbinary(max),definition))=0x${createHash('sha256').update(m.definition,'utf16le').digest('hex')}) THROW 51805,N'Módulo mudou desde a revisão.',1;`);
 for(const c of changes){
  const original=baseline.columns.find(x=>x.schema_name+'.'+x.table_name===c.table&&x.column_name===c.column);
  out.push(`IF NOT EXISTS(SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(${lit(c.table)}) AND name=${lit(c.column)} AND max_length=${original.max_length} AND TYPE_NAME(user_type_id)=${lit(original.type_name)}) THROW 51806,N'Campo com tipo diferente do baseline.',1;`);
  const size=c.after.match(/nvarchar\((\d+)\)/);
  if(size)out.push(`IF EXISTS(SELECT 1 FROM ${fq(c.table)} WHERE DATALENGTH(${q(c.column)})>${Number(size[1])*2}) THROW 51807,N'Texto excede a nova capacidade; nenhum corte permitido.',1;`);
  else if(c.after.startsWith('varchar'))out.push(`IF EXISTS(SELECT 1 FROM ${fq(c.table)} WHERE DATALENGTH(${q(c.column)})>${Number(c.after.match(/\d+/)[0])}) THROW 51807,N'Texto excede a nova capacidade; nenhum corte permitido.',1;`);
  else out.push(`IF EXISTS(SELECT 1 FROM ${fq(c.table)} WHERE ${q(c.column)} IS NOT NULL AND (TRY_CONVERT(${c.after},${q(c.column)}) IS NULL OR CONVERT(decimal(28,8),TRY_CONVERT(${c.after},${q(c.column)}))<>${q(c.column)})) THROW 51808,N'Número não cabe sem perda de precisão.',1;`);
 }
 for(const c of review.filter(c=>c.characters))out.push(`IF EXISTS(SELECT 1 FROM ${fq(c.table)} WHERE private.text_length(${q(c.column)})>${c.characters}) THROW 51809,N'Texto excede o domínio; conservar valor e revisar contrato.',1;`);
 const indexes=[...new Map(baseline.indexes.map(i=>[i.schema_name+'.'+i.table_name+'.'+i.index_name,i])).values()];
 for(const f of [...new Map(baseline.foreign_keys.map(f=>[f.constraint_name,f])).values()])out.push(exec(`ALTER TABLE ${fq(f.source_schema+'.'+f.source_table)} DROP CONSTRAINT ${q(f.constraint_name)};`));
 for(const c of baseline.checks)out.push(exec(`ALTER TABLE ${fq(c.schema_name+'.'+c.table_name)} DROP CONSTRAINT ${q(c.constraint_name)};`));
 for(const c of baseline.columns.filter(c=>c.default_name))out.push(exec(`ALTER TABLE ${fq(c.schema_name+'.'+c.table_name)} DROP CONSTRAINT ${q(c.default_name)};`));
 for(const i of indexes)out.push(exec(i.is_primary_key||i.is_unique_constraint?`ALTER TABLE ${fq(i.schema_name+'.'+i.table_name)} DROP CONSTRAINT ${q(i.index_name)};`:`DROP INDEX ${q(i.index_name)} ON ${fq(i.schema_name+'.'+i.table_name)};`));
 for(const c of changes)out.push(exec(`ALTER TABLE ${fq(c.table)} ALTER COLUMN ${q(c.column)} ${c.after}${c.collation?' COLLATE '+c.collation:''} ${c.nullable?'NULL':'NOT NULL'};`));
 for(const i of indexes){const table=i.schema_name+'.'+i.table_name,cols=baseline.indexes.filter(c=>c.schema_name+'.'+c.table_name===table&&c.index_name===i.index_name).sort((a,b)=>a.key_ordinal-b.key_ordinal);const keys=cols.filter(c=>!c.is_included_column).map(c=>q(c.column_name)+(c.is_descending_key?' DESC':' ASC')).join(',');
  out.push(exec(i.is_primary_key||i.is_unique_constraint?`ALTER TABLE ${fq(table)} ADD CONSTRAINT ${q(i.index_name)} ${i.is_primary_key?'PRIMARY KEY':'UNIQUE'} ${i.type_desc}(${keys});`:`CREATE ${i.is_unique?'UNIQUE ':''}${i.type_desc} INDEX ${q(i.index_name)} ON ${fq(table)}(${keys})${cols.some(c=>c.is_included_column)?' INCLUDE('+cols.filter(c=>c.is_included_column).map(c=>q(c.column_name)).join(',')+')':''}${i.filter_definition?' WHERE '+i.filter_definition:''};`));}
 for(const c of baseline.checks)out.push(exec(`ALTER TABLE ${fq(c.schema_name+'.'+c.table_name)} WITH CHECK ADD CONSTRAINT ${q(c.constraint_name)} CHECK ${c.definition};`));
 for(const c of review.filter(c=>c.characters))out.push(exec(`ALTER TABLE ${fq(c.table)} WITH CHECK ADD CONSTRAINT ${q('CK_'+c.table.split('.')[1]+'_'+c.column+'_Unicode')} CHECK(private.text_length(${q(c.column)})<=${c.characters});`));
 for(const c of baseline.columns.filter(c=>c.default_name))out.push(exec(`ALTER TABLE ${fq(c.schema_name+'.'+c.table_name)} ADD CONSTRAINT ${q(c.default_name)} DEFAULT ${c.default_definition} FOR ${q(c.column_name)};`));
 for(const f of [...new Map(baseline.foreign_keys.map(f=>[f.constraint_name,f])).values()]){const rows=baseline.foreign_keys.filter(x=>x.constraint_name===f.constraint_name).sort((a,b)=>a.constraint_column_id-b.constraint_column_id);out.push(exec(`ALTER TABLE ${fq(f.source_schema+'.'+f.source_table)} WITH CHECK ADD CONSTRAINT ${q(f.constraint_name)} FOREIGN KEY(${rows.map(r=>q(r.source_column)).join(',')}) REFERENCES ${fq(f.target_schema+'.'+f.target_table)}(${rows.map(r=>q(r.target_column)).join(',')}) ON DELETE ${f.delete_referential_action_desc.replaceAll('_',' ')} ON UPDATE ${f.update_referential_action_desc.replaceAll('_',' ')};`));}
 out.push("EXEC sys.sp_addextendedproperty @name=N'Abencoada.FieldSizes',@value=N'20261210-field-sizes';");
 return out.join('\n')+'\n';
}
if(process.argv.includes('--generate')){
 await writeFile(new URL('./migrations/20261210-zz-field-sizes.sql',import.meta.url),render());
 await writeFile(new URL('./field-sizes-projections.json',import.meta.url),JSON.stringify(projections,null,2)+'\n');
 console.log(`Generated ${changes.length} capacity changes; reviewed ${review.length} fields.`);
}
