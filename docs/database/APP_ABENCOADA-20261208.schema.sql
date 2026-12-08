-- STRUCTURE ONLY. Review and use only in an empty homologation database.
-- No CREATE DATABASE, login/password, operational rows or production execution.
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
IF SCHEMA_ID(N'app') IS NULL EXEC(N'CREATE SCHEMA [app] AUTHORIZATION dbo');
GO
IF SCHEMA_ID(N'app_auth') IS NULL EXEC(N'CREATE SCHEMA [app_auth] AUTHORIZATION dbo');
GO
IF SCHEMA_ID(N'private') IS NULL EXEC(N'CREATE SCHEMA [private] AUTHORIZATION dbo');
GO
CREATE TABLE [app].[diesel_checklist_templates] (
    [fleet] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [version] int NOT NULL,
    [created_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__diesel_ch__creat__3D5E1FD2] DEFAULT (sysdatetimeoffset()),
    [created_by] uniqueidentifier NOT NULL,
    [ChkPerExiste] bit NOT NULL
);
GO
CREATE TABLE [app].[diesel_checklists] (
    [id] uniqueidentifier NOT NULL,
    [fleet] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [template_version] int NOT NULL,
    [user_id] uniqueidentifier NOT NULL,
    [operator] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [created_at] datetimeoffset(7) NOT NULL,
    [received_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__diesel_ch__recei__403A8C7D] DEFAULT (sysdatetimeoffset()),
    [grade] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [ChkResExiste] bit NOT NULL,
    [ChkAcoExiste] bit NOT NULL
);
GO
CREATE TABLE [app].[diesel_locations] (
    [local_code] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [material_code] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT [DF__diesel_loc__name__45F365D3] DEFAULT (N''),
    [material_name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT [DF__diesel_lo__mater__46E78A0C] DEFAULT (N''),
    [last_meter] decimal(28,8) NULL,
    [updated_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__diesel_lo__updat__47DBAE45] DEFAULT (sysdatetimeoffset()),
    [last_verified_meter] decimal(28,8) NULL,
    [is_test] bit NOT NULL CONSTRAINT [DF__diesel_lo__is_te__48CFD27E] DEFAULT ((0)),
    [simulated_meter] bit NOT NULL CONSTRAINT [DF__diesel_lo__simul__49C3F6B7] DEFAULT ((0)),
    [reference_version] bigint NOT NULL CONSTRAINT [diesel_locations_reference_version_default] DEFAULT ((0))
);
GO
CREATE TABLE [app].[diesel_materials] (
    [material_code] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [material_name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL
);
GO
CREATE TABLE [app].[diesel_operations] (
    [id] uniqueidentifier NOT NULL,
    [user_id] uniqueidentifier NOT NULL,
    [operator] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [kind] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [local_code] nvarchar(320) COLLATE Latin1_General_100_BIN2 NULL,
    [material_code] nvarchar(320) COLLATE Latin1_General_100_BIN2 NULL,
    [destination] nvarchar(320) COLLATE Latin1_General_100_BIN2 NULL,
    [notes] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL,
    [created_at] datetimeoffset(7) NOT NULL,
    [received_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__diesel_op__recei__4E88ABD4] DEFAULT (sysdatetimeoffset()),
    [recorder_start] decimal(28,8) NULL,
    [recorder_end] decimal(28,8) NULL,
    [recorder_liters] decimal(28,8) NULL,
    [has_photo] bit NOT NULL CONSTRAINT [DF__diesel_op__has_p__4F7CD00D] DEFAULT ((0)),
    [is_test] bit NOT NULL CONSTRAINT [DF__diesel_op__is_te__5070F446] DEFAULT ((0)),
    [removed_at] datetimeoffset(7) NULL,
    [removed_by] uniqueidentifier NULL,
    [removed_by_name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL,
    [removal_reason] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL,
    [fleet] nvarchar(320) COLLATE Latin1_General_100_BIN2 NULL
);
GO
CREATE TABLE [app].[fleets] (
    [id] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [type] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [active] bit NOT NULL CONSTRAINT [DF__fleets__active__534D60F1] DEFAULT ((1)),
    [model] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT [DF__fleets__model__571DF1D5] DEFAULT (N''),
    [tank_capacity] decimal(28,8) NULL,
    [is_test] bit NOT NULL CONSTRAINT [DF__fleets__is_test__5812160E] DEFAULT ((0)),
    [reference_version] bigint NOT NULL CONSTRAINT [fleets_reference_version_default] DEFAULT ((0)),
    [FroMedExiste] bit NOT NULL,
    [FroMedKm] bit NULL,
    [FroMedMot] bit NULL,
    [FroMedEle] bit NULL,
    [FroRefExiste] bit NOT NULL,
    [FroRefKm] decimal(28,8) NULL,
    [FroRefMot] decimal(28,8) NULL,
    [FroRefEle] decimal(28,8) NULL,
    [FroRefOri] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [FroRefDat] datetimeoffset(7) NULL,
    [FroRefDatTxt] nvarchar(128) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [FroSimExiste] bit NULL,
    [FroTanExiste] bit NOT NULL,
    [FroTanMan] bit NULL,
    [FroTanObs] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [FroTanOri] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [FroTanLit] decimal(28,8) NULL,
    [FroTanDat] datetimeoffset(7) NULL,
    [FroTanDatTxt] nvarchar(128) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [FroTanPes] datetimeoffset(7) NULL,
    [FroTanPesTxt] nvarchar(128) COLLATE SQL_Latin1_General_CP1_CI_AS NULL
);
GO
CREATE TABLE [app].[members] (
    [email] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [role] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [username] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [UsuPermExiste] bit NOT NULL,
    [UsuPermAbas] bit NULL,
    [UsuPermTrans] bit NULL,
    [UsuPermChk] bit NULL,
    [UsuPermOcor] bit NULL
);
GO
CREATE TABLE [app].[records] (
    [id] uniqueidentifier NOT NULL,
    [fleet] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [date] date NOT NULL,
    [operator] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [user_id] uniqueidentifier NULL,
    [engine] decimal(28,8) NULL,
    [elevator] decimal(28,8) NULL,
    [km] decimal(28,8) NULL,
    [start] decimal(28,8) NULL,
    [end] decimal(28,8) NULL,
    [liters] decimal(28,8) NOT NULL,
    [signature] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL,
    [notes] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT [DF__records__notes__60A75C0F] DEFAULT (N''),
    [created_at] datetimeoffset(7) NOT NULL,
    [received_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__records__receive__619B8048] DEFAULT (sysdatetimeoffset()),
    [signature_source] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL CONSTRAINT [DF__records__signatu__628FA481] DEFAULT (N'account'),
    [submission_key] uniqueidentifier NULL,
    [capture_mode] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL CONSTRAINT [DF__records__capture__6383C8BA] DEFAULT (N'full'),
    [previous_record_id] uniqueidentifier NULL,
    [local_code] nvarchar(320) COLLATE Latin1_General_100_BIN2 NULL,
    [material_code] nvarchar(320) COLLATE Latin1_General_100_BIN2 NULL,
    [recorder_start] decimal(28,8) NULL,
    [recorder_end] decimal(28,8) NULL,
    [tank_capacity_at_record] decimal(28,8) NULL,
    [capacity_warning_confirmed] bit NOT NULL CONSTRAINT [DF__records__capacit__6754599E] DEFAULT ((0)),
    [is_test] bit NOT NULL CONSTRAINT [DF__records__is_test__68487DD7] DEFAULT ((0)),
    [removed_at] datetimeoffset(7) NULL,
    [removed_by] uniqueidentifier NULL,
    [removed_by_name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL,
    [removal_reason] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL,
    [api_mode] varchar(8) COLLATE Latin1_General_100_BIN2 NULL,
    [work_front] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL,
    [RegMedExiste] bit NOT NULL,
    [RegMedKm] bit NULL,
    [RegMedMot] bit NULL,
    [RegMedEle] bit NULL,
    [RegAntExiste] bit NOT NULL,
    [RegAntKm] decimal(28,8) NULL,
    [RegAntMot] decimal(28,8) NULL,
    [RegAntEle] decimal(28,8) NULL,
    [RegAntDat] datetimeoffset(7) NULL,
    [RegAntDatTxt] nvarchar(128) COLLATE SQL_Latin1_General_CP1_CI_AS NULL
);
GO
CREATE TABLE [app].[settings] (
    [id] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [CfgExiste] bit NOT NULL,
    [CfgDatFut] bit NULL,
    [CfgConfMed] bit NULL,
    [CfgChkAtv] bit NULL
);
GO
CREATE TABLE [app_auth].[sessions] (
    [token_hash] nvarchar(64) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [user_id] uniqueidentifier NOT NULL,
    [expires_at] datetimeoffset(7) NOT NULL
);
GO
CREATE TABLE [app_auth].[users] (
    [id] uniqueidentifier NOT NULL,
    [email] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [password_hash] nvarchar(300) COLLATE Latin1_General_100_BIN2 NULL,
    [password_change_required] bit NOT NULL CONSTRAINT [users_password_change_required_default] DEFAULT ((0)),
    [temporary_password_expires_at] datetimeoffset(7) NULL
);
GO
CREATE TABLE [dbo].[APPCHKACO] (
    [ChkId] uniqueidentifier NOT NULL,
    [PerChave] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [AcoObs] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcoOperador] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcoUsuId] uniqueidentifier NULL,
    [AcoDat] datetimeoffset(7) NULL,
    [AcoDatTxt] nvarchar(128) COLLATE SQL_Latin1_General_CP1_CI_AS NULL
);
GO
CREATE TABLE [dbo].[APPCHKPER] (
    [FroId] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [ChkVer] int NOT NULL,
    [IteSeq] int NOT NULL,
    [PerId] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [PerTexto] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL
);
GO
CREATE TABLE [dbo].[APPCHKRES] (
    [ChkId] uniqueidentifier NOT NULL,
    [IteSeq] int NOT NULL,
    [ResId] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [PerId] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [PerTexto] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [ResSituacao] nvarchar(50) COLLATE SQL_Latin1_General_CP1_CI_AS NULL
);
GO
CREATE TABLE [dbo].[APPENVAVI] (
    [UsuId] uniqueidentifier NOT NULL,
    [EnvId] uniqueidentifier NOT NULL,
    [IteSeq] int NOT NULL,
    [AviCodigo] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL
);
GO
CREATE TABLE [dbo].[APPFROSIM] (
    [FroId] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [IteSeq] int NOT NULL,
    [SimMed] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL
);
GO
CREATE TABLE [private].[diesel_devices] (
    [user_id] uniqueidentifier NOT NULL,
    [device_id] uniqueidentifier NOT NULL,
    [email] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [token_hash] varbinary(32) NOT NULL,
    [expires_at] datetimeoffset(7) NOT NULL
);
GO
CREATE TABLE [private].[diesel_occurrence_photos] (
    [operation_id] uniqueidentifier NOT NULL,
    [data_url] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL
);
GO
CREATE TABLE [private].[login_attempts] (
    [bucket] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [window_start] datetimeoffset(7) NOT NULL,
    [attempts] int NOT NULL
);
GO
CREATE TABLE [private].[record_control_audit] (
    [id] bigint IDENTITY(1,1) NOT NULL,
    [record_id] uniqueidentifier NOT NULL,
    [kind] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [action] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [reason] nvarchar(max) COLLATE Latin1_General_100_BIN2 NULL,
    [actor_id] uniqueidentifier NOT NULL,
    [actor_name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [created_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__record_co__creat__30F848ED] DEFAULT (sysdatetimeoffset())
);
GO
CREATE TABLE [private].[reference_corrections] (
    [id] bigint IDENTITY(1,1) NOT NULL,
    [kind] varchar(8) COLLATE SQL_Latin1_General_CP1_CI_AS NOT NULL,
    [fleet_code] nvarchar(320) COLLATE Latin1_General_100_BIN2 NULL,
    [local_code] nvarchar(30) COLLATE Latin1_General_100_BIN2 NULL,
    [material_code] nvarchar(30) COLLATE Latin1_General_100_BIN2 NULL,
    [reason] nvarchar(1000) COLLATE SQL_Latin1_General_CP1_CI_AS NOT NULL,
    [actor_id] uniqueidentifier NOT NULL,
    [actor_name] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NOT NULL,
    [before_version] bigint NOT NULL,
    [after_version] bigint NOT NULL,
    [created_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__reference__creat__32AB8735] DEFAULT (sysdatetimeoffset()),
    [CorAntExiste] bit NOT NULL,
    [CorAntKm] decimal(28,8) NULL,
    [CorAntMot] decimal(28,8) NULL,
    [CorAntEle] decimal(28,8) NULL,
    [CorAntLoc] decimal(28,8) NULL,
    [CorAntOri] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [CorAntDat] datetimeoffset(7) NULL,
    [CorAntDatTxt] nvarchar(128) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [CorPosExiste] bit NOT NULL,
    [CorPosKm] decimal(28,8) NULL,
    [CorPosMot] decimal(28,8) NULL,
    [CorPosEle] decimal(28,8) NULL,
    [CorPosLoc] decimal(28,8) NULL,
    [CorPosOri] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [CorPosDat] datetimeoffset(7) NULL,
    [CorPosDatTxt] nvarchar(128) COLLATE SQL_Latin1_General_CP1_CI_AS NULL
);
GO
CREATE TABLE [private].[removed_members] (
    [email] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [removed_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__removed_m__remov__34C8D9D1] DEFAULT (sysdatetimeoffset()),
    [removed_by] uniqueidentifier NOT NULL,
    [removed_by_name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [MemRemExiste] bit NOT NULL,
    [MemRemId] uniqueidentifier NULL,
    [MemRemNome] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [MemRemEmail] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [MemRemUsuario] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [MemRemPerfil] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [MemRemEstado] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [MemRemAcao] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [MemRemRemovido] bit NULL,
    [MemRemPermAbas] bit NULL,
    [MemRemPermTrans] bit NULL,
    [MemRemPermChk] bit NULL,
    [MemRemPermOcor] bit NULL,
    [MemRemPermExiste] bit NULL
);
GO
CREATE TABLE [private].[submissions] (
    [user_id] uniqueidentifier NOT NULL,
    [submission_id] uniqueidentifier NOT NULL,
    [operation_id] uniqueidentifier NOT NULL,
    [kind] varchar(10) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [normalization_version] int NOT NULL,
    [command_digest] varbinary(32) NOT NULL,
    [received_at] datetimeoffset(7) NOT NULL,
    [EnvAviExiste] bit NOT NULL
);
GO
CREATE TABLE [private].[user_access_audit] (
    [id] bigint IDENTITY(1,1) NOT NULL,
    [email] nvarchar(320) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [actor_id] uniqueidentifier NOT NULL,
    [actor_name] nvarchar(max) COLLATE Latin1_General_100_BIN2 NOT NULL,
    [created_at] datetimeoffset(7) NOT NULL CONSTRAINT [DF__user_acce__creat__398D8EEE] DEFAULT (sysdatetimeoffset()),
    [AcsAntExiste] bit NOT NULL,
    [AcsAntId] uniqueidentifier NULL,
    [AcsAntNome] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsAntEmail] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsAntUsuario] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsAntPerfil] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsAntEstado] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsAntAcao] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsAntRemovido] bit NULL,
    [AcsAntPermAbas] bit NULL,
    [AcsAntPermTrans] bit NULL,
    [AcsAntPermChk] bit NULL,
    [AcsAntPermOcor] bit NULL,
    [AcsAntPermExiste] bit NULL,
    [AcsPosExiste] bit NOT NULL,
    [AcsPosId] uniqueidentifier NULL,
    [AcsPosNome] nvarchar(max) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsPosEmail] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsPosUsuario] nvarchar(320) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsPosPerfil] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsPosEstado] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsPosAcao] nvarchar(30) COLLATE SQL_Latin1_General_CP1_CI_AS NULL,
    [AcsPosRemovido] bit NULL,
    [AcsPosPermAbas] bit NULL,
    [AcsPosPermTrans] bit NULL,
    [AcsPosPermChk] bit NULL,
    [AcsPosPermOcor] bit NULL,
    [AcsPosPermExiste] bit NULL
);
GO
CREATE   FUNCTION [private].[text_length](@text nvarchar(max)) RETURNS int AS BEGIN RETURN LEN((@text+N'#') COLLATE Latin1_General_100_CI_AS_SC)-1; END
GO
ALTER TABLE [app].[diesel_checklist_templates] ADD CONSTRAINT [PK__diesel_c__E1EFD11B8C6FEA03] PRIMARY KEY CLUSTERED ([fleet] ASC, [version] ASC);
GO
ALTER TABLE [app].[diesel_checklists] ADD CONSTRAINT [PK__diesel_c__3213E83FB830C72C] PRIMARY KEY CLUSTERED ([id] ASC);
GO
CREATE NONCLUSTERED INDEX [checklist_received] ON [app].[diesel_checklists] ([fleet] ASC, [received_at] DESC);
GO
CREATE NONCLUSTERED INDEX [diesel_checklists_fleet_received] ON [app].[diesel_checklists] ([fleet] ASC, [received_at] DESC);
GO
ALTER TABLE [app].[diesel_locations] ADD CONSTRAINT [PK__diesel_l__D99E8C206E78C1B7] PRIMARY KEY CLUSTERED ([local_code] ASC, [material_code] ASC);
GO
ALTER TABLE [app].[diesel_materials] ADD CONSTRAINT [PK__diesel_m__047B7CDA2B86E77F] PRIMARY KEY CLUSTERED ([material_code] ASC);
GO
ALTER TABLE [app].[diesel_operations] ADD CONSTRAINT [PK__diesel_o__3213E83FFE107CC8] PRIMARY KEY CLUSTERED ([id] ASC);
GO
ALTER TABLE [app].[fleets] ADD CONSTRAINT [PK__fleets__3213E83FC4CE7D02] PRIMARY KEY CLUSTERED ([id] ASC);
GO
ALTER TABLE [app].[members] ADD CONSTRAINT [PK__members__AB6E6165A69DA332] PRIMARY KEY CLUSTERED ([email] ASC);
GO
ALTER TABLE [app].[members] ADD CONSTRAINT [UQ__members__F3DBC572A2D7B227] UNIQUE NONCLUSTERED ([username] ASC);
GO
ALTER TABLE [app].[records] ADD CONSTRAINT [PK__records__3213E83FF46AF2DF] PRIMARY KEY CLUSTERED ([id] ASC);
GO
CREATE NONCLUSTERED INDEX [records_fleet] ON [app].[records] ([fleet] ASC);
GO
CREATE NONCLUSTERED INDEX [records_user] ON [app].[records] ([user_id] ASC);
GO
CREATE NONCLUSTERED INDEX [records_received] ON [app].[records] ([received_at] DESC);
GO
ALTER TABLE [app].[settings] ADD CONSTRAINT [PK__settings__3213E83F18AF0300] PRIMARY KEY CLUSTERED ([id] ASC);
GO
ALTER TABLE [app_auth].[sessions] ADD CONSTRAINT [PK__sessions__9F6BDB12820C54FB] PRIMARY KEY CLUSTERED ([token_hash] ASC);
GO
ALTER TABLE [app_auth].[users] ADD CONSTRAINT [PK__users__3213E83F170AC527] PRIMARY KEY CLUSTERED ([id] ASC);
GO
ALTER TABLE [app_auth].[users] ADD CONSTRAINT [UQ__users__AB6E6164C62332EC] UNIQUE NONCLUSTERED ([email] ASC);
GO
ALTER TABLE [dbo].[APPCHKACO] ADD CONSTRAINT [PK_APPCHKACO] PRIMARY KEY CLUSTERED ([ChkId] ASC, [PerChave] ASC);
GO
ALTER TABLE [dbo].[APPCHKPER] ADD CONSTRAINT [PK_APPCHKPER] PRIMARY KEY CLUSTERED ([FroId] ASC, [ChkVer] ASC, [IteSeq] ASC);
GO
ALTER TABLE [dbo].[APPCHKRES] ADD CONSTRAINT [PK_APPCHKRES] PRIMARY KEY CLUSTERED ([ChkId] ASC, [IteSeq] ASC);
GO
ALTER TABLE [dbo].[APPENVAVI] ADD CONSTRAINT [PK_APPENVAVI] PRIMARY KEY CLUSTERED ([UsuId] ASC, [EnvId] ASC, [IteSeq] ASC);
GO
ALTER TABLE [dbo].[APPFROSIM] ADD CONSTRAINT [PK_APPFROSIM] PRIMARY KEY CLUSTERED ([FroId] ASC, [IteSeq] ASC);
GO
ALTER TABLE [private].[diesel_devices] ADD CONSTRAINT [PK__diesel_d__1A0EB2D70F195D4F] PRIMARY KEY CLUSTERED ([user_id] ASC, [device_id] ASC);
GO
ALTER TABLE [private].[diesel_devices] ADD CONSTRAINT [UQ__diesel_d__9F6BDB13F594C213] UNIQUE NONCLUSTERED ([token_hash] ASC);
GO
ALTER TABLE [private].[diesel_occurrence_photos] ADD CONSTRAINT [PK__diesel_o__9DE17123F92F65A2] PRIMARY KEY CLUSTERED ([operation_id] ASC);
GO
ALTER TABLE [private].[login_attempts] ADD CONSTRAINT [PK__login_at__901028CA53858F80] PRIMARY KEY CLUSTERED ([bucket] ASC);
GO
ALTER TABLE [private].[record_control_audit] ADD CONSTRAINT [PK__record_c__3213E83F3D9FBC20] PRIMARY KEY CLUSTERED ([id] ASC);
GO
ALTER TABLE [private].[reference_corrections] ADD CONSTRAINT [PK__referenc__3213E83FFFBD45E7] PRIMARY KEY CLUSTERED ([id] ASC);
GO
ALTER TABLE [private].[removed_members] ADD CONSTRAINT [PK__removed___AB6E6165AE1FEA79] PRIMARY KEY CLUSTERED ([email] ASC);
GO
ALTER TABLE [private].[submissions] ADD CONSTRAINT [submissions_primary_key] PRIMARY KEY CLUSTERED ([user_id] ASC, [submission_id] ASC);
GO
ALTER TABLE [private].[submissions] ADD CONSTRAINT [submissions_operation_unique] UNIQUE NONCLUSTERED ([operation_id] ASC);
GO
ALTER TABLE [private].[user_access_audit] ADD CONSTRAINT [PK__user_acc__3213E83F91ABA306] PRIMARY KEY CLUSTERED ([id] ASC);
GO
ALTER TABLE [app].[diesel_checklist_templates] WITH CHECK ADD CONSTRAINT [diesel_checklist_templates_fleet_fkey] FOREIGN KEY ([fleet]) REFERENCES [app].[fleets] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [app].[diesel_checklists] WITH CHECK ADD CONSTRAINT [diesel_checklists_fleet_template_version_fkey] FOREIGN KEY ([fleet], [template_version]) REFERENCES [app].[diesel_checklist_templates] ([fleet], [version]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [app].[diesel_operations] WITH CHECK ADD CONSTRAINT [diesel_operations_fleet_fkey] FOREIGN KEY ([fleet]) REFERENCES [app].[fleets] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_fleet_fkey] FOREIGN KEY ([fleet]) REFERENCES [app].[fleets] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_previous_record_id_fkey] FOREIGN KEY ([previous_record_id]) REFERENCES [app].[records] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_user_id_fkey] FOREIGN KEY ([user_id]) REFERENCES [app_auth].[users] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [app_auth].[sessions] WITH CHECK ADD CONSTRAINT [FK__sessions__user_i__276EDEB3] FOREIGN KEY ([user_id]) REFERENCES [app_auth].[users] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [dbo].[APPCHKACO] WITH CHECK ADD CONSTRAINT [FK_APPCHKACO] FOREIGN KEY ([ChkId]) REFERENCES [app].[diesel_checklists] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [dbo].[APPCHKPER] WITH CHECK ADD CONSTRAINT [FK_APPCHKPER] FOREIGN KEY ([FroId], [ChkVer]) REFERENCES [app].[diesel_checklist_templates] ([fleet], [version]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [dbo].[APPCHKRES] WITH CHECK ADD CONSTRAINT [FK_APPCHKRES] FOREIGN KEY ([ChkId]) REFERENCES [app].[diesel_checklists] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [dbo].[APPENVAVI] WITH CHECK ADD CONSTRAINT [FK_APPENVAVI] FOREIGN KEY ([UsuId], [EnvId]) REFERENCES [private].[submissions] ([user_id], [submission_id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [dbo].[APPFROSIM] WITH CHECK ADD CONSTRAINT [FK_APPFROSIM] FOREIGN KEY ([FroId]) REFERENCES [app].[fleets] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [private].[diesel_occurrence_photos] WITH CHECK ADD CONSTRAINT [diesel_occurrence_photos_operation_id_fkey] FOREIGN KEY ([operation_id]) REFERENCES [app].[diesel_operations] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [private].[submissions] WITH CHECK ADD CONSTRAINT [submissions_author_foreign_key] FOREIGN KEY ([user_id]) REFERENCES [app_auth].[users] ([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;
GO
ALTER TABLE [app].[diesel_checklist_templates] WITH CHECK ADD CONSTRAINT [diesel_checklist_templates_version_check] CHECK ([version]>(0));
GO
ALTER TABLE [app].[diesel_checklists] WITH CHECK ADD CONSTRAINT [CK__diesel_ch__grade__7B5B524B] CHECK ([grade]='CRITICO' OR [grade]='ATENCAO' OR [grade]='PERFEITO');
GO
ALTER TABLE [app].[diesel_checklists] WITH CHECK ADD CONSTRAINT [diesel_checklists_grade_check] CHECK ([grade]='CRITICO' OR [grade]='ATENCAO' OR [grade]='PERFEITO');
GO
ALTER TABLE [app].[diesel_locations] WITH CHECK ADD CONSTRAINT [diesel_locations_last_meter_check] CHECK ([last_meter]>=(0) AND [last_meter]<=(1000000000));
GO
ALTER TABLE [app].[diesel_locations] WITH CHECK ADD CONSTRAINT [diesel_locations_last_verified_meter_check] CHECK ([last_verified_meter]>=(0) AND [last_verified_meter]<=(1000000000));
GO
ALTER TABLE [app].[diesel_locations] WITH CHECK ADD CONSTRAINT [diesel_locations_local_code_check] CHECK ([private].[text_length]([local_code])>=(1) AND [private].[text_length]([local_code])<=(30) AND NOT ([local_code]) collate Latin1_General_100_BIN2 like '%[^0-9]%');
GO
ALTER TABLE [app].[diesel_locations] WITH CHECK ADD CONSTRAINT [diesel_locations_material_code_check] CHECK ([private].[text_length]([material_code])>=(1) AND [private].[text_length]([material_code])<=(30) AND NOT ([material_code]) collate Latin1_General_100_BIN2 like '%[^0-9]%');
GO
ALTER TABLE [app].[diesel_locations] WITH CHECK ADD CONSTRAINT [diesel_locations_reference_version_check] CHECK ([reference_version]>=(0));
GO
ALTER TABLE [app].[diesel_materials] WITH CHECK ADD CONSTRAINT [diesel_materials_material_code_check] CHECK ([private].[text_length]([material_code])>=(1) AND [private].[text_length]([material_code])<=(30) AND NOT ([material_code]) collate Latin1_General_100_BIN2 like '%[^0-9]%');
GO
ALTER TABLE [app].[diesel_operations] WITH CHECK ADD CONSTRAINT [CK__diesel_ope__kind__7A672E12] CHECK ([kind]='occurrence' OR [kind]='transfer');
GO
ALTER TABLE [app].[diesel_operations] WITH CHECK ADD CONSTRAINT [diesel_operation_context_required] CHECK ([kind]='occurrence' OR [local_code] IS NOT NULL AND ([private].[text_length]([local_code])>=(1) AND [private].[text_length]([local_code])<=(30) AND NOT ([local_code]) collate Latin1_General_100_BIN2 like '%[^0-9]%') AND [material_code] IS NOT NULL AND ([private].[text_length]([material_code])>=(1) AND [private].[text_length]([material_code])<=(30) AND NOT ([material_code]) collate Latin1_General_100_BIN2 like '%[^0-9]%'));
GO
ALTER TABLE [app].[diesel_operations] WITH CHECK ADD CONSTRAINT [diesel_operations_kind_check] CHECK ([kind]='occurrence' OR [kind]='transfer');
GO
ALTER TABLE [app].[diesel_operations] WITH CHECK ADD CONSTRAINT [operation_recorder_readings] CHECK ([recorder_start] IS NULL AND [recorder_end] IS NULL AND [recorder_liters] IS NULL OR [kind]='transfer' AND [recorder_start]>=(0) AND [recorder_end]>=[recorder_start] AND [recorder_end]<=(1000000000) AND [recorder_liters]=([recorder_end]-[recorder_start]));
GO
ALTER TABLE [app].[fleets] WITH CHECK ADD CONSTRAINT [CK_FroMedScalar] CHECK ([FroMedExiste]=(1) AND [FroMedKm] IS NOT NULL AND [FroMedMot] IS NOT NULL AND [FroMedEle] IS NOT NULL AND ([FroMedKm]=(1) OR [FroMedMot]=(1) OR [FroMedEle]=(1)) AND ([type]=N'Colhedora' OR [type]=N'Trator' OR [FroMedEle]=(0)));
GO
ALTER TABLE [app].[fleets] WITH CHECK ADD CONSTRAINT [fleets_model_check] CHECK ([private].[text_length]([model])<=(120));
GO
ALTER TABLE [app].[fleets] WITH CHECK ADD CONSTRAINT [fleets_reference_version_check] CHECK ([reference_version]>=(0));
GO
ALTER TABLE [app].[fleets] WITH CHECK ADD CONSTRAINT [fleets_tank_capacity_check] CHECK ([tank_capacity]>(0) AND [tank_capacity]<=(100000));
GO
ALTER TABLE [app].[members] WITH CHECK ADD CONSTRAINT [CK__members__name__73BA3083] CHECK (len([name])>=(2) AND len([name])<=(120));
GO
ALTER TABLE [app].[members] WITH CHECK ADD CONSTRAINT [CK__members__role__72C60C4A] CHECK ([role]='operator' OR [role]='admin');
GO
ALTER TABLE [app].[members] WITH CHECK ADD CONSTRAINT [CK__members__usernam__74AE54BC] CHECK (len([username])>=(3) AND len([username])<=(30));
GO
ALTER TABLE [app].[members] WITH CHECK ADD CONSTRAINT [CK_UsuPermScalar] CHECK ([UsuPermExiste]=(1) AND [UsuPermAbas] IS NOT NULL AND [UsuPermTrans] IS NOT NULL AND [UsuPermChk] IS NOT NULL AND [UsuPermOcor] IS NOT NULL);
GO
ALTER TABLE [app].[members] WITH CHECK ADD CONSTRAINT [members_email_check] CHECK ([email]=lower([email]));
GO
ALTER TABLE [app].[members] WITH CHECK ADD CONSTRAINT [members_name_check] CHECK ([private].[text_length]([name])>=(2) AND [private].[text_length]([name])<=(120));
GO
ALTER TABLE [app].[members] WITH CHECK ADD CONSTRAINT [members_role_check] CHECK ([role]='operator' OR [role]='admin');
GO
ALTER TABLE [app].[members] WITH CHECK ADD CONSTRAINT [members_username_valid] CHECK ([private].[text_length]([username])>=(3) AND [private].[text_length]([username])<=(30) AND (left([username],(1))) collate Latin1_General_100_BIN2 like '[a-z0-9]' AND NOT ([username]) collate Latin1_General_100_BIN2 like '%[^a-z0-9_.-]%');
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [CK__records__capture__797309D9] CHECK ([capture_mode]='full' OR [capture_mode]='quick');
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [CK__records__elevato__778AC167] CHECK ([elevator]>=(0) AND [elevator]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [CK__records__engine__76969D2E] CHECK ([engine]>=(0) AND [engine]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [CK__records__km__787EE5A0] CHECK ([km]>=(0) AND [km]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [CK__records__liters__75A278F5] CHECK ([liters]>(0) AND [liters]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_capture_fields] CHECK ([capture_mode]='full' AND [start] IS NOT NULL AND [end] IS NOT NULL OR [capture_mode]='quick' AND [start] IS NULL AND [end] IS NULL AND [signature_source]='account');
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_capture_mode_check] CHECK ([capture_mode]='quick' OR [capture_mode]='full');
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_check] CHECK ([end]>[start] AND [end]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_elevator_check] CHECK ([elevator]>=(0) AND [elevator]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_engine_check] CHECK ([engine]>=(0) AND [engine]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_identity] CHECK ([signature_source]='account' AND [user_id] IS NOT NULL AND [submission_key] IS NULL OR [signature_source]='declared' AND [user_id] IS NULL AND [submission_key] IS NOT NULL);
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_km_check] CHECK ([km]>=(0) AND [km]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_liters_check] CHECK ([liters]>(0) AND [liters]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_notes_check] CHECK ([private].[text_length]([notes])<=(1000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_signature_source_check] CHECK ([signature_source]='declared' OR [signature_source]='account');
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_start_check] CHECK ([start]>=(0) AND [start]<=(1000000000));
GO
ALTER TABLE [app].[records] WITH CHECK ADD CONSTRAINT [records_work_front_length] CHECK ([work_front] IS NULL OR datalength([work_front])<=(240));
GO
ALTER TABLE [app_auth].[users] WITH CHECK ADD CONSTRAINT [users_temporary_password_state_check] CHECK ([password_change_required]=(0) AND [temporary_password_expires_at] IS NULL OR [password_change_required]=(1) AND [temporary_password_expires_at] IS NOT NULL);
GO
ALTER TABLE [private].[diesel_occurrence_photos] WITH CHECK ADD CONSTRAINT [diesel_occurrence_photos_data_url_check] CHECK ([private].[text_length]([data_url])<=(280000));
GO
ALTER TABLE [private].[reference_corrections] WITH CHECK ADD CONSTRAINT [reference_corrections_target_check] CHECK ([kind]='fleet' AND [fleet_code] IS NOT NULL AND [local_code] IS NULL AND [material_code] IS NULL OR [kind]='location' AND [fleet_code] IS NULL AND [local_code] IS NOT NULL AND [material_code] IS NOT NULL);
GO
ALTER TABLE [private].[reference_corrections] WITH CHECK ADD CONSTRAINT [reference_corrections_version_check] CHECK ([before_version]>=(0) AND [after_version]>[before_version] AND ([after_version]-[before_version])=(1));
GO
ALTER TABLE [private].[submissions] WITH CHECK ADD CONSTRAINT [submissions_digest_check] CHECK (datalength([command_digest])=(32));
GO
ALTER TABLE [private].[submissions] WITH CHECK ADD CONSTRAINT [submissions_kind_check] CHECK ([kind]='checklist' OR [kind]='occurrence' OR [kind]='transfer' OR [kind]='refuel');
GO
ALTER TABLE [private].[submissions] WITH CHECK ADD CONSTRAINT [submissions_version_check] CHECK ([normalization_version]>(0));
GO

CREATE   TRIGGER app.diesel_mark_test_operation
ON app.diesel_operations AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF TRIGGER_NESTLEVEL(OBJECT_ID('app.diesel_mark_test_operation'), 'AFTER', 'DML') > 1 RETURN;
    IF NOT (UPDATE(kind) OR UPDATE(local_code) OR UPDATE(material_code) OR UPDATE(destination) OR UPDATE(is_test)) RETURN;

    IF EXISTS (
        SELECT 1 FROM inserted i
        LEFT JOIN app.diesel_locations l ON l.local_code = i.local_code AND l.material_code = i.material_code
        LEFT JOIN app.diesel_locations d ON d.local_code = i.destination AND d.material_code = i.material_code
        WHERE i.kind = 'transfer' AND COALESCE(l.is_test, 0) <> COALESCE(d.is_test, 0)
    ) THROW 51002, N'Transfira entre locais de teste ou entre locais reais.', 1;

    UPDATE o SET is_test = COALESCE(l.is_test, 0)
    FROM app.diesel_operations o
    JOIN inserted i ON i.id = o.id
    LEFT JOIN app.diesel_locations l ON l.local_code = i.local_code AND l.material_code = i.material_code;
END;

GO

CREATE   TRIGGER app.diesel_mark_test_record
ON app.records AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF TRIGGER_NESTLEVEL(OBJECT_ID('app.diesel_mark_test_record'), 'AFTER', 'DML') > 1 RETURN;
    IF NOT (UPDATE(fleet) OR UPDATE(local_code) OR UPDATE(material_code) OR UPDATE(is_test)) RETURN;

    IF EXISTS (
        SELECT 1 FROM inserted i
        JOIN app.fleets f ON f.id = i.fleet
        LEFT JOIN app.diesel_locations l ON l.local_code = i.local_code AND l.material_code = i.material_code
        WHERE i.local_code IS NOT NULL AND f.is_test = 1 AND COALESCE(l.is_test, 0) = 0
    ) THROW 51001, N'Use um local de teste para esta frota.', 1;

    UPDATE r SET is_test = CASE WHEN f.is_test = 1 OR COALESCE(l.is_test, 0) = 1 THEN 1 ELSE 0 END
    FROM app.records r
    JOIN inserted i ON i.id = r.id
    JOIN app.fleets f ON f.id = r.fleet
    LEFT JOIN app.diesel_locations l ON l.local_code = r.local_code AND l.material_code = r.material_code;
END;

GO
CREATE TRIGGER app.diesel_vehicle_meters_and_tank ON app.fleets INSTEAD OF INSERT,UPDATE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM inserted i JOIN app.fleets p ON p.id=i.id WHERE i.reference_version<p.reference_version) THROW 51013,N'A versão de referência não pode diminuir.',1; MERGE app.fleets AS target USING inserted AS source ON target.id=source.id WHEN MATCHED THEN UPDATE SET [name]=source.[name],[type]=source.[type],[active]=source.[active],[model]=source.[model],[tank_capacity]=source.[tank_capacity],[is_test]=source.[is_test],[reference_version]=CASE WHEN source.reference_version=target.reference_version AND EXISTS(SELECT source.[FroRefKm],source.[FroRefMot],source.[FroRefEle],source.[FroRefOri],source.[FroRefDat],source.[FroRefDatTxt],source.[FroSimExiste] EXCEPT SELECT target.[FroRefKm],target.[FroRefMot],target.[FroRefEle],target.[FroRefOri],target.[FroRefDat],target.[FroRefDatTxt],target.[FroSimExiste]) THEN target.reference_version+1 ELSE source.reference_version END,[FroMedExiste]=source.[FroMedExiste],[FroMedKm]=CASE WHEN source.type NOT IN(N'Trator',N'Colhedora') AND source.FroMedMot=0 THEN CONVERT(bit,1) ELSE source.FroMedKm END,[FroMedMot]=source.[FroMedMot],[FroMedEle]=CASE WHEN source.type IN(N'Trator',N'Colhedora') THEN source.FroMedEle ELSE CONVERT(bit,0) END,[FroRefExiste]=source.[FroRefExiste],[FroRefKm]=source.[FroRefKm],[FroRefMot]=source.[FroRefMot],[FroRefEle]=source.[FroRefEle],[FroRefOri]=source.[FroRefOri],[FroRefDat]=source.[FroRefDat],[FroRefDatTxt]=source.[FroRefDatTxt],[FroSimExiste]=source.[FroSimExiste],[FroTanExiste]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN CONVERT(bit,1) ELSE source.[FroTanExiste] END,[FroTanMan]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN CONVERT(bit,1) ELSE source.[FroTanMan] END,[FroTanObs]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN NULL ELSE source.[FroTanObs] END,[FroTanOri]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN NULL ELSE source.[FroTanOri] END,[FroTanLit]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN source.tank_capacity ELSE source.[FroTanLit] END,[FroTanDat]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN SYSDATETIMEOFFSET() ELSE source.[FroTanDat] END,[FroTanDatTxt]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN CONVERT(nvarchar(128),SYSDATETIMEOFFSET(),127) ELSE source.[FroTanDatTxt] END,[FroTanPes]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN NULL ELSE source.[FroTanPes] END,[FroTanPesTxt]=CASE WHEN EXISTS(SELECT source.tank_capacity EXCEPT SELECT target.tank_capacity) THEN NULL ELSE source.[FroTanPesTxt] END WHEN NOT MATCHED THEN INSERT ([id],[name],[type],[active],[model],[tank_capacity],[is_test],[reference_version],[FroMedExiste],[FroMedKm],[FroMedMot],[FroMedEle],[FroRefExiste],[FroRefKm],[FroRefMot],[FroRefEle],[FroRefOri],[FroRefDat],[FroRefDatTxt],[FroSimExiste],[FroTanExiste],[FroTanMan],[FroTanObs],[FroTanOri],[FroTanLit],[FroTanDat],[FroTanDatTxt],[FroTanPes],[FroTanPesTxt]) VALUES (source.[id],source.[name],source.[type],source.[active],source.[model],source.[tank_capacity],source.[is_test],source.[reference_version],source.[FroMedExiste],CASE WHEN source.type NOT IN(N'Trator',N'Colhedora') AND source.FroMedMot=0 THEN CONVERT(bit,1) ELSE source.FroMedKm END,source.[FroMedMot],CASE WHEN source.type IN(N'Trator',N'Colhedora') THEN source.FroMedEle ELSE CONVERT(bit,0) END,source.[FroRefExiste],source.[FroRefKm],source.[FroRefMot],source.[FroRefEle],source.[FroRefOri],source.[FroRefDat],source.[FroRefDatTxt],source.[FroSimExiste],source.[FroTanExiste],source.[FroTanMan],source.[FroTanObs],source.[FroTanOri],source.[FroTanLit],source.[FroTanDat],source.[FroTanDatTxt],source.[FroTanPes],source.[FroTanPesTxt]); END;
GO

CREATE   TRIGGER app.diesel_verified_meter ON app.diesel_locations
AFTER INSERT, UPDATE AS
BEGIN
    SET NOCOUNT ON;
    IF TRIGGER_NESTLEVEL(OBJECT_ID('app.diesel_verified_meter'), 'AFTER', 'DML') > 1 RETURN;
    IF NOT EXISTS (SELECT 1 FROM inserted) RETURN;
    IF EXISTS (
        SELECT 1 FROM inserted AS i JOIN deleted AS previous
          ON previous.local_code = i.local_code AND previous.material_code = i.material_code
        WHERE i.reference_version < previous.reference_version
    ) THROW 51013, 'Reference version cannot decrease.', 1;

    DECLARE @synchronize_meter bit = 0;
    IF UPDATE(last_meter) SET @synchronize_meter = 1;

    UPDATE current_pair SET
        last_verified_meter = effective.verified,
        reference_version = effective_version.next_version
    FROM app.diesel_locations AS current_pair
    JOIN inserted AS i ON current_pair.local_code = i.local_code AND current_pair.material_code = i.material_code
    LEFT JOIN deleted AS previous ON previous.local_code = i.local_code AND previous.material_code = i.material_code
    CROSS APPLY (SELECT CASE WHEN @synchronize_meter = 1 AND i.last_meter IS NOT NULL
                            THEN i.last_meter ELSE i.last_verified_meter END AS verified) AS effective
    CROSS APPLY (SELECT CASE
        WHEN previous.local_code IS NOT NULL
             AND i.reference_version = previous.reference_version
             AND EXISTS (SELECT i.last_meter, effective.verified
                         EXCEPT SELECT previous.last_meter, previous.last_verified_meter)
        THEN previous.reference_version + 1
        ELSE i.reference_version END AS next_version) AS effective_version
    WHERE EXISTS (SELECT current_pair.last_verified_meter, current_pair.reference_version
                  EXCEPT SELECT effective.verified, effective_version.next_version);
END;

GO

CREATE   TRIGGER dbo.APPFROSIM_REFERENCIA ON dbo.APPFROSIM
AFTER INSERT,UPDATE,DELETE AS
BEGIN
    SET NOCOUNT ON;
    UPDATE f SET reference_version=f.reference_version+1
    FROM app.fleets f
    WHERE f.id IN (SELECT FroId FROM inserted UNION SELECT FroId FROM deleted);
END;
GO
EXEC sys.sp_addextendedproperty @name=N'Abencoada.Gmais.Retired',@value=N'20261208-retire-empty-gmais-schema';
GO
EXEC sys.sp_addextendedproperty @name=N'Abencoada.RelationalStorage',@value=N'20261208-relational-storage';
GO
EXEC sys.sp_addextendedproperty @name=N'Abencoada.FleetScalarColumns',@value=N'replaced-by-relational-20261208',@level0type=N'SCHEMA',@level0name=N'app',@level1type=N'TABLE',@level1name=N'fleets';
GO
