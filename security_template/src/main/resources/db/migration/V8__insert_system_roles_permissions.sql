insert into roles(name,code,system_role,created_at,updated_at) values
    ('Super administrator','SUPER_ADMIN',true,now(),now()),
    ('Administrator','ADMIN',true,now(),now()),
    ('User','USER',true,now(),now()),
    ('Auditor','AUDITOR',true,now(),now());
insert into permissions(name,code,module,system_permission,created_at,updated_at) values
    ('CREATE user','USER_CREATE','user',true,now(),now()),
    ('READ user','USER_READ','user',true,now(),now()),
    ('UPDATE user','USER_UPDATE','user',true,now(),now()),
    ('DELETE user','USER_DELETE','user',true,now(),now()),
    ('ASSIGN_ROLE user','USER_ASSIGN_ROLE','user',true,now(),now()),
    ('CHANGE_STATUS user','USER_CHANGE_STATUS','user',true,now(),now()),
    ('CREATE role','ROLE_CREATE','role',true,now(),now()),
    ('READ role','ROLE_READ','role',true,now(),now()),
    ('UPDATE role','ROLE_UPDATE','role',true,now(),now()),
    ('DELETE role','ROLE_DELETE','role',true,now(),now()),
    ('ASSIGN_PERMISSION role','ROLE_ASSIGN_PERMISSION','role',true,now(),now()),
    ('CREATE permission','PERMISSION_CREATE','permission',true,now(),now()),
    ('READ permission','PERMISSION_READ','permission',true,now(),now()),
    ('UPDATE permission','PERMISSION_UPDATE','permission',true,now(),now()),
    ('DELETE permission','PERMISSION_DELETE','permission',true,now(),now()),
    ('READ session','SESSION_READ','session',true,now(),now()),
    ('REVOKE session','SESSION_REVOKE','session',true,now(),now()),
    ('READ audit','AUDIT_READ','audit',true,now(),now()),
    ('EXPORT audit','AUDIT_EXPORT','audit',true,now(),now());
insert into role_permissions(role_id,permission_id,assigned_at)
select r.id,p.id,now() from roles r cross join permissions p
where r.code = 'SUPER_ADMIN'
    or (r.code = 'ADMIN' and p.code in ('USER_READ','ROLE_READ','PERMISSION_READ'))
    or (r.code = 'AUDITOR' and p.code in ('AUDIT_READ','AUDIT_EXPORT'));
