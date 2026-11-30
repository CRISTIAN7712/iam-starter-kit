create index on user_roles(role_id, user_id);
create index on role_permissions(permission_id, role_id);
create index on user_sessions(user_id, expires_at) where revoked_at is null;
create index on user_sessions(expires_at);
create index on refresh_tokens(user_session_id);
create index on password_reset_tokens(user_id) where used_at is null;
create index on email_verification_tokens(user_id) where used_at is null;
create index on audit_logs(actor_user_id, created_at desc);
create index on audit_logs(created_at desc);
create index on login_attempts(identifier_hash, created_at desc);
create index on login_attempts(ip_address, created_at desc);
create index on login_attempts(created_at);
create table security_rate_limits (
    operation varchar(40) not null,
    subject_hash varchar(64) not null,
    window_start timestamptz not null,
    hits integer not null check (hits > 0),
    primary key (operation, subject_hash, window_start)
);
create index on security_rate_limits(window_start);
