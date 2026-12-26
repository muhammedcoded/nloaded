insert into public.categories(name,slug,icon,sort_order) values
('Entertainment','entertainment','Clapperboard',1),('Celebrities News','celebrities-news','Star',2),('Business & Economy','business-economy','ChartNoAxesCombined',3),('Music & Afrobeat','music-afrobeat','Music2',4),('News','news','Newspaper',5),('Happenings','happenings','Flame',6),('Politics','politics','Landmark',7),('Sport & Football','sport-football','Trophy',8),('Technology','technology','Cpu',9) on conflict(slug) do nothing;
insert into public.rss_sources(name,url,category,enabled,content_rewrite_allowed,image_reuse_allowed) values
('Daily Post Nigeria','https://dailypost.ng/feed/','News',true,false,false),
('Reuters Technology (Google News RSS search)','https://news.google.com/rss/search?q=site%3Areuters.com%2Ftechnology&hl=en-US&gl=US&ceid=US%3Aen','Technology',true,false,false),
('GOAL','https://www.goal.com/feeds/en/news','Sport & Football',true,false,false),
('Linda Ikeji''s Blog','https://www.lindaikejisblog.com/feed','Entertainment',true,false,false),
('Tori.ng','https://www.tori.ng/feed/rss.xml','Happenings',true,false,false),
('Premium Times','https://www.premiumtimesng.com/feed','News',false,false,false),
('The Guardian Nigeria','https://guardian.ng/feed/','News',false,false,false),
('The Nation','https://thenationonlineng.net/feed/','Politics',false,false,false),
('Legit.ng','https://www.legit.ng/rss/all.rss','Happenings',false,false,false),
('Information Nigeria','https://www.informationng.com/feed','Entertainment',false,false,false)
on conflict(url) do nothing;
insert into public.site_settings(key,value) values ('site_branding','{"name":"Nloaded Media","primary_color":"#e00016","logo":"/images/nlm-logo.webp","favicon":"/favicon.webp"}'::jsonb),('publishing','{"auto_publish":true,"fetch_interval_minutes":60,"excerpt_words":8}'::jsonb) on conflict(key) do nothing;
