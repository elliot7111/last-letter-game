-- Uses the existing Last Letter directory credentials, independent of Supabase Auth.
-- Assign a moderator by immutable player_id in the private schema, outside source control.
create table last_letter.title_mods (
 player_id text primary key references last_letter.players(player_id) on delete cascade
);
create table last_letter.gift_titles (
 recipient text primary key references last_letter.players(player_id) on delete cascade,
 giver text not null references last_letter.title_mods(player_id) on delete cascade,
 label text not null check (char_length(label) between 2 and 32 and label !~ '[[:cntrl:]<>]'),
 equipped boolean not null default false
);
create index gift_titles_giver_idx on last_letter.gift_titles(giver);
alter table last_letter.title_mods enable row level security;
alter table last_letter.gift_titles enable row level security;
revoke all on last_letter.title_mods,last_letter.gift_titles from public,anon,authenticated;

create table last_letter.gift_backgrounds (
 recipient text primary key references last_letter.players(player_id) on delete cascade,
 giver text not null references last_letter.title_mods(player_id) on delete cascade,
 version uuid not null default gen_random_uuid(),
 name text not null check (char_length(name) between 2 and 32),
 picture text not null check (length(picture) between 40 and 320000 and left(picture,23)='data:image/webp;base64,')
);
create index gift_backgrounds_giver_idx on last_letter.gift_backgrounds(giver);
alter table last_letter.gift_backgrounds enable row level security;
revoke all on last_letter.gift_backgrounds from public,anon,authenticated;
alter table last_letter.gift_titles add column effect text not null default 'gold' check (effect in ('gold','nova','flame','frost','prism','pulse'));
create or replace function last_letter.title_action(actor text,ticket text,action text,target text,label_text text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 is_mod boolean;
 style text:='gold';
 payload jsonb;
 wall jsonb;
 new_label text;
 friends_list jsonb;
 gift jsonb;
begin
 -- A match can request only the equipped public titles of up to eight player IDs.
 if action='show' then
  if target is null or length(target)>263 or target !~ '^[0-9a-f]{32}(,[0-9a-f]{32}){0,7}$' then
   return '{}'::jsonb;
  end if;
  return coalesce((select jsonb_object_agg(t.recipient,jsonb_build_object('text',t.label,'effect',t.effect))
   from last_letter.gift_titles t where t.equipped
   and t.recipient=any(string_to_array(target,','))), '{}'::jsonb);
 end if;
 if ticket is null or ticket !~ '^[0-9a-f]{64}$' or not exists(
  select 1 from last_letter.players p where p.player_id=actor and p.credential=sha256(convert_to(ticket,'UTF8'))
 ) then return jsonb_build_object('error','Sign in with your registered account.'); end if;
 is_mod:=exists(select 1 from last_letter.title_mods m where m.player_id=actor);
 if action='wall' then
  return coalesce((select jsonb_build_object('name',w.name,'version',w.version,'picture',w.picture)
   from last_letter.gift_backgrounds w where w.recipient=actor),'{}'::jsonb);
 elsif action in ('manage','give','style','revoke','giveWall','revokeWall') then
  if not is_mod then return jsonb_build_object('error','Moderator access required.'); end if;
  if action in ('give','style','giveWall') then
   if action in ('style','giveWall') then
    payload:=label_text::jsonb;
    label_text:=payload->>'name';
    if action='style' then
     style:=payload->>'effect';
     if style is null or style not in ('gold','nova','flame','frost','prism','pulse') then
      return jsonb_build_object('error','Choose an available title effect.');
     end if;
    end if;
   end if;
   new_label:=btrim(regexp_replace(normalize(label_text,NFC),'[[:space:]]+',' ','g'));
   if new_label is null or char_length(new_label) not between 2 and 32
    or new_label !~ '[[:alnum:]]' or new_label ~ '[[:cntrl:]<>]' then
    return jsonb_build_object('error','Use 2–32 characters including a letter or number. No angle brackets.');
   end if;
   if actor<>target then
   perform 1 from last_letter.friends f where f.accepted and
    ((f.sender=actor and f.recipient=target) or (f.recipient=actor and f.sender=target)) for share;
   if not found then return jsonb_build_object('error','Choose a confirmed friend.'); end if;
   end if;
   if action='giveWall' then
    if payload->>'picture' is null or length(payload->>'picture') not between 40 and 320000
     or left(payload->>'picture',23)<>'data:image/webp;base64,' then
     return jsonb_build_object('error','Use a smaller WebP image.');
    end if;
    insert into last_letter.gift_backgrounds as w(recipient,giver,name,picture)
     values(target,actor,new_label,payload->>'picture')
     on conflict(recipient) do update set version=gen_random_uuid(),name=excluded.name,picture=excluded.picture
     where w.giver=actor;
   else
   insert into last_letter.gift_titles as g (recipient,giver,label,effect) values(target,actor,new_label,style)
    on conflict(recipient) do update set label=excluded.label,effect=excluded.effect,equipped=g.equipped and g.label=excluded.label and g.effect=excluded.effect
    where g.giver=actor;
   end if;
   if not found then return jsonb_build_object('error','Already assigned by another moderator.'); end if;
  elsif action='revokeWall' then
   delete from last_letter.gift_backgrounds where recipient=target and giver=actor;
  elsif action='revoke' then
   delete from last_letter.gift_titles where recipient=target and giver=actor;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',p.player_id,'name',p.handle,'title',g.label,
    'friend',p.player_id=actor or coalesce(f.accepted,false),'effect',g.effect,'wall',w.name,'equipped',g.equipped) order by (p.player_id=actor) desc,p.handle_key),'[]'::jsonb)
   into friends_list from last_letter.players p
   left join last_letter.gift_titles g on g.recipient=p.player_id and g.giver=actor
   left join last_letter.gift_backgrounds w on w.recipient=p.player_id and w.giver=actor
   left join last_letter.friends f on (f.sender=actor and f.recipient=p.player_id) or (f.recipient=actor and f.sender=p.player_id)
   where p.player_id=actor or f.accepted or g.recipient is not null or w.recipient is not null;
  return jsonb_build_object('friends',friends_list);
 elsif action in ('equip','hide') then
  update last_letter.gift_titles t set equipped=(action='equip')
   where t.recipient=actor and (action='hide' or t.label=label_text);
  if not found and action='equip' then return jsonb_build_object('error','Title changed. Reopen Titles.'); end if;
 elsif action is distinct from 'info' then return jsonb_build_object('error','Unknown action.');
 end if;
 select jsonb_build_object('title',t.label,'effect',t.effect,'equipped',t.equipped) into gift
  from last_letter.gift_titles t where t.recipient=actor;
 select jsonb_build_object('name',w.name,'version',w.version) into wall from last_letter.gift_backgrounds w where w.recipient=actor;
 return jsonb_build_object('moderator',is_mod,'gift',gift,'wall',wall);
end
$$;
revoke all on function last_letter.title_action(text,text,text,text,text) from public,anon,authenticated;
grant execute on function last_letter.title_action(text,text,text,text,text) to anon,authenticated;
-- A parsed SQL wrapper allows invocation without granting access to the private schema.
create function public.last_letter_titles(actor text,ticket text,action text,target text,label_text text)
returns jsonb language sql security invoker set search_path=''
return last_letter.title_action(actor,ticket,action,target,label_text);
revoke all on function public.last_letter_titles(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.last_letter_titles(text,text,text,text,text) to anon,authenticated;
