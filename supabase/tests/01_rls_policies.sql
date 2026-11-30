begin;

select plan(40);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner-a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'owner-b@example.test');

insert into public.profiles (user_id, display_name)
values ('22222222-2222-2222-2222-222222222222', 'User B');

insert into public.user_settings (user_id)
values ('22222222-2222-2222-2222-222222222222');

insert into public.activities (user_id, type)
values ('22222222-2222-2222-2222-222222222222', 'test');

insert into public.books (user_id, title)
values ('22222222-2222-2222-2222-222222222222', 'Book B');

insert into public.entries (user_id, title)
values ('22222222-2222-2222-2222-222222222222', 'Entry B');

set local role authenticated;
set local "request.jwt.claim.sub" = '11111111-1111-1111-1111-111111111111';
set local "request.jwt.claims" = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok(
  $$ insert into public.profiles (user_id, display_name) values ('11111111-1111-1111-1111-111111111111', 'User A') $$,
  'owner can insert own profile'
);

select lives_ok(
  $$ insert into public.user_settings (user_id) values ('11111111-1111-1111-1111-111111111111') $$,
  'owner can insert own user settings'
);

select lives_ok(
  $$ insert into public.activities (user_id, type) values ('11111111-1111-1111-1111-111111111111', 'test') $$,
  'owner can insert own activity'
);

select lives_ok(
  $$ insert into public.books (user_id, title) values ('11111111-1111-1111-1111-111111111111', 'Book A') $$,
  'owner can insert own book'
);

select lives_ok(
  $$ insert into public.entries (user_id, title) values ('11111111-1111-1111-1111-111111111111', 'Entry A') $$,
  'owner can insert own entry'
);

select is(
  (select count(*) from public.profiles where user_id = '11111111-1111-1111-1111-111111111111'),
  1::bigint,
  'owner can select own profile'
);

select is(
  (select count(*) from public.user_settings where user_id = '11111111-1111-1111-1111-111111111111'),
  1::bigint,
  'owner can select own user settings'
);

select is(
  (select count(*) from public.activities where user_id = '11111111-1111-1111-1111-111111111111'),
  1::bigint,
  'owner can select own activity'
);

select is(
  (select count(*) from public.books where user_id = '11111111-1111-1111-1111-111111111111'),
  1::bigint,
  'owner can select own book'
);

select is(
  (select count(*) from public.entries where user_id = '11111111-1111-1111-1111-111111111111'),
  1::bigint,
  'owner can select own entry'
);

with changed as (
  update public.profiles set display_name = 'User A updated'
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from changed), 1::bigint, 'owner can update own profile');

with changed as (
  update public.user_settings set theme = 'light'
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from changed), 1::bigint, 'owner can update own user settings');

with changed as (
  update public.activities set summary = 'updated'
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from changed), 1::bigint, 'owner can update own activity');

with changed as (
  update public.books set title = 'Book A updated'
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from changed), 1::bigint, 'owner can update own book');

with changed as (
  update public.entries set title = 'Entry A updated'
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from changed), 1::bigint, 'owner can update own entry');

with removed as (
  delete from public.profiles
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from removed), 1::bigint, 'owner can delete own profile');

with removed as (
  delete from public.user_settings
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from removed), 1::bigint, 'owner can delete own user settings');

with removed as (
  delete from public.activities
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from removed), 1::bigint, 'owner can delete own activity');

with removed as (
  delete from public.books
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from removed), 1::bigint, 'owner can delete own book');

with removed as (
  delete from public.entries
  where user_id = '11111111-1111-1111-1111-111111111111'
  returning 1
)
select is((select count(*) from removed), 1::bigint, 'owner can delete own entry');

select is(
  (select count(*) from public.profiles where user_id = '22222222-2222-2222-2222-222222222222'),
  0::bigint,
  'non-owner cannot read another user profile'
);

select is(
  (select count(*) from public.user_settings where user_id = '22222222-2222-2222-2222-222222222222'),
  0::bigint,
  'non-owner cannot read another user settings'
);

select is(
  (select count(*) from public.activities where user_id = '22222222-2222-2222-2222-222222222222'),
  0::bigint,
  'non-owner cannot read another user activity'
);

select is(
  (select count(*) from public.books where user_id = '22222222-2222-2222-2222-222222222222'),
  0::bigint,
  'non-owner cannot read another user book'
);

select is(
  (select count(*) from public.entries where user_id = '22222222-2222-2222-2222-222222222222'),
  0::bigint,
  'non-owner cannot read another user entry'
);

select throws_ok(
  $$ insert into public.profiles (user_id, display_name) values ('22222222-2222-2222-2222-222222222222', 'hacked') $$,
  '42501',
  null,
  'non-owner cannot insert another user profile'
);

select throws_ok(
  $$ insert into public.user_settings (user_id) values ('22222222-2222-2222-2222-222222222222') $$,
  '42501',
  null,
  'non-owner cannot insert another user settings'
);

select throws_ok(
  $$ insert into public.activities (user_id, type) values ('22222222-2222-2222-2222-222222222222', 'hacked') $$,
  '42501',
  null,
  'non-owner cannot insert another user activity'
);

select throws_ok(
  $$ insert into public.books (user_id, title) values ('22222222-2222-2222-2222-222222222222', 'hacked') $$,
  '42501',
  null,
  'non-owner cannot insert another user book'
);

select throws_ok(
  $$ insert into public.entries (user_id, title) values ('22222222-2222-2222-2222-222222222222', 'hacked') $$,
  '42501',
  null,
  'non-owner cannot insert another user entry'
);

with changed as (
  update public.profiles set display_name = 'hacked'
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from changed), 0::bigint, 'non-owner cannot update another user profile');

with changed as (
  update public.user_settings set theme = 'light'
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from changed), 0::bigint, 'non-owner cannot update another user settings');

with changed as (
  update public.activities set summary = 'hacked'
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from changed), 0::bigint, 'non-owner cannot update another user activity');

with changed as (
  update public.books set title = 'hacked'
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from changed), 0::bigint, 'non-owner cannot update another user book');

with changed as (
  update public.entries set title = 'hacked'
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from changed), 0::bigint, 'non-owner cannot update another user entry');

with removed as (
  delete from public.profiles
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from removed), 0::bigint, 'non-owner cannot delete another user profile');

with removed as (
  delete from public.user_settings
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from removed), 0::bigint, 'non-owner cannot delete another user settings');

with removed as (
  delete from public.activities
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from removed), 0::bigint, 'non-owner cannot delete another user activity');

with removed as (
  delete from public.books
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from removed), 0::bigint, 'non-owner cannot delete another user book');

with removed as (
  delete from public.entries
  where user_id = '22222222-2222-2222-2222-222222222222'
  returning 1
)
select is((select count(*) from removed), 0::bigint, 'non-owner cannot delete another user entry');

select * from finish();

rollback;
