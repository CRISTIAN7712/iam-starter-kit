create function grant_permission_to_super_admin() returns trigger
language plpgsql as $$
begin
    insert into role_permissions(role_id, permission_id, assigned_at)
    select id, new.id, now() from roles where code = 'SUPER_ADMIN'
    on conflict (role_id, permission_id) do nothing;
    return new;
end;
$$;

create trigger grant_new_permission_to_super_admin
after insert on permissions
for each row execute function grant_permission_to_super_admin();

insert into role_permissions(role_id, permission_id, assigned_at)
select r.id, p.id, now()
from roles r cross join permissions p
where r.code = 'SUPER_ADMIN'
on conflict (role_id, permission_id) do nothing;
