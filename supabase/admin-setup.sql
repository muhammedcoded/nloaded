-- FIRST ADMIN SETUP: create the user in Supabase Dashboard > Authentication > Users > Add user.
-- Replace the email below with the exact email used for that Auth user, then run this statement.
insert into public.profiles(user_id,full_name,role)
select id,'Nloaded Super Admin','super_admin' from auth.users where lower(email)=lower('YOUR_ADMIN_EMAIL_HERE')
on conflict(user_id) do update set role='super_admin',full_name='Nloaded Super Admin';
-- Verify:
select p.user_id,u.email,p.full_name,p.role from public.profiles p join auth.users u on u.id=p.user_id where p.role='super_admin';
