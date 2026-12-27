-- FIRST ADMIN SETUP / REPAIR
-- 1. Create the user ONCE in Supabase Dashboard > Authentication > Users.
-- 2. Replace the email below with that exact Auth user email.
-- 3. Run this script. It does not create a second Auth user.
insert into public.profiles(user_id,email,full_name,role)
select id,email,'Nloaded Super Admin','super_admin'
from auth.users
where lower(email)=lower('REPLACE_WITH_YOUR_EXACT_SUPABASE_LOGIN_EMAIL')
on conflict(user_id) do update
set email=excluded.email, full_name='Nloaded Super Admin', role='super_admin';

-- Confirm the profile was created and the role is correct.
select u.email,p.user_id,p.full_name,p.role
from auth.users u
left join public.profiles p on p.user_id=u.id
where lower(u.email)=lower('REPLACE_WITH_YOUR_EXACT_SUPABASE_LOGIN_EMAIL');
