-- Short-lived presence per signed-in tab. No room codes or game snapshots.
create table last_letter.presence (
 player text not null references last_letter.players(player_id) on delete cascade,
 tab text not null check (tab ~ '^[0-9a-f]{32}$'),
 expires timestamptz not null,
 playing boolean not null,
 closed boolean not null default false,
 channel text check (channel ~ '^[0-9a-f]{32}$'),
 watch_for text,
 watch_pass uuid,
 watch_until timestamptz,
 primary key(player,tab)
);
create index presence_expires_idx on last_letter.presence(expires);
alter table last_letter.presence enable row level security;
revoke all on last_letter.presence from public,anon,authenticated;

create function last_letter.presence_action(actor text,ticket text,tab_id text,action text,arg text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 people jsonb;
 route text;
 proof uuid;
 viewer text;
 viewer_id text;
begin
 if ticket is null or ticket !~ '^[0-9a-f]{64}$' or tab_id is null or tab_id !~ '^[0-9a-f]{32}$'
  or not exists(select 1 from last_letter.players p where p.player_id=actor and p.credential=sha256(convert_to(ticket,'UTF8')))
 then return jsonb_build_object('error','Sign in with your registered profile.'); end if;
 if action='leave' then
  -- Keep a short marker so a delayed heartbeat cannot reopen a closed tab.
  insert into last_letter.presence(player,tab,expires,playing,closed)
   values(actor,tab_id,now()+interval '15 seconds',false,true)
   on conflict(player,tab) do update set expires=excluded.expires,closed=true,
    playing=false,channel=null,watch_for=null,watch_pass=null,watch_until=null;
  return '{}'::jsonb;
 elsif action='watch' then
  select p.channel into route from last_letter.presence p
   where p.player=arg and p.playing and p.channel is not null and p.expires>now()
   and exists(select 1 from last_letter.friends f where f.accepted and
    ((f.sender=actor and f.recipient=arg) or (f.sender=arg and f.recipient=actor)))
   order by p.expires desc limit 1;
  if route is null then return jsonb_build_object('error','That game is no longer available.'); end if;
  proof:=gen_random_uuid();
  update last_letter.presence set watch_for=route,watch_pass=proof,watch_until=now()+interval '30 seconds'
   where player=actor and tab=tab_id and not closed and expires>now();
  if not found then return jsonb_build_object('error','Refresh Friends and try again.'); end if;
  return jsonb_build_object('channel',route,'pass',proof);
 elsif action='verify' then
  -- Consume the one-time spectator pass only on the intended player's tab.
  update last_letter.presence v set watch_pass=null,watch_for=null,watch_until=null
   from last_letter.presence p,last_letter.players u
   where p.player=actor and p.tab=tab_id and p.playing and p.expires>now()
    and v.watch_for=p.channel and v.watch_pass::text=arg and v.watch_until>now() and v.expires>now()
    and u.player_id=v.player and exists(select 1 from last_letter.friends f where f.accepted and
      ((f.sender=actor and f.recipient=v.player) or (f.sender=v.player and f.recipient=actor)))
   returning u.handle,u.player_id into viewer,viewer_id;
  return jsonb_build_object('viewer',viewer,'id',viewer_id);
 elsif action in ('online','playing') then
  if action='playing' and arg<>'' and arg !~ '^[0-9a-f]{32}$' then return jsonb_build_object('error','Invalid channel.'); end if;
  delete from last_letter.presence where expires<=now();
  insert into last_letter.presence(player,tab,expires,playing,channel)
   values(actor,tab_id,now()+interval '15 seconds',action='playing',case when action='playing' then nullif(arg,'') end)
   on conflict(player,tab) do update set expires=excluded.expires,playing=excluded.playing,channel=excluded.channel
   where not presence.closed;
 else return jsonb_build_object('error','Unknown action.');
 end if;
 select coalesce(jsonb_object_agg(x.id,jsonb_build_object('state',x.state,'watch',x.watch)), '{}')
 into people from (
  select case when f.sender=actor then f.recipient else f.sender end as id,
   case when bool_or(p.playing) then 'playing' when count(p.player)>0 then 'online' else 'offline' end as state,
   bool_or(p.channel is not null) as watch
  from last_letter.friends f left join last_letter.presence p
   on p.player=case when f.sender=actor then f.recipient else f.sender end and not p.closed and p.expires>now()
  where f.accepted and actor in(f.sender,f.recipient)
  group by 1
 ) x;
 return jsonb_build_object('people',people,'inbox',last_letter.challenge(actor,ticket,'list','','')->'inbox');
end
$$;
revoke all on function last_letter.presence_action(text,text,text,text,text) from public,anon,authenticated;
grant execute on function last_letter.presence_action(text,text,text,text,text) to anon,authenticated;
create function public.last_letter_presence(actor text,ticket text,tab_id text,action text,arg text)
returns jsonb language sql security invoker set search_path=''
return last_letter.presence_action(actor,ticket,tab_id,action,arg);
revoke all on function public.last_letter_presence(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.last_letter_presence(text,text,text,text,text) to anon,authenticated;
