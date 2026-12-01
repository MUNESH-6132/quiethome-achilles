begin;
select plan(3);

select has_column('public', 'profiles', 'age_confirmed_at', 'profiles has age_confirmed_at');
select has_column('public', 'profiles', 'timezone', 'profiles has timezone');
select has_column('public', 'user_settings', 'last_seen_version', 'user_settings has last_seen_version');

select * from finish();
rollback;
