-- Last Letter public handles and consensual friendships. Private account data stays in the browser.
create schema if not exists last_letter;
revoke all on schema last_letter from public, anon, authenticated;
create table if not exists last_letter.players (
 player_id text primary key check (player_id ~ '^[0-9a-f]{32}$'),
 handle text not null,
 handle_key text generated always as (lower(handle)) stored unique,
 credential bytea not null unique
);
create table if not exists last_letter.friends (
 sender text not null references last_letter.players(player_id) on delete cascade,
 recipient text not null references last_letter.players(player_id) on delete cascade,
 accepted boolean not null default false,
 check(sender<>recipient),
 primary key(sender,recipient)
);
create unique index if not exists one_pair on last_letter.friends(least(sender,recipient),greatest(sender,recipient));
alter table last_letter.players enable row level security;
alter table last_letter.friends enable row level security;
revoke all on all tables in schema last_letter from public,anon,authenticated;

create or replace function public.last_letter_directory(actor text, ticket text, action text, value text default '')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 me text;
 candidate text;
 secret_hash bytea;
 results jsonb;
begin
 if actor is null or actor !~ '^[0-9a-f]{32}$' or ticket is null or ticket !~ '^[0-9a-f]{64}$'
    or action is null or value is null or length(value)>64 then
   return jsonb_build_object('error','Invalid request.');
 end if;
 secret_hash:=sha256(convert_to(ticket,'UTF8'));
 candidate:=trim(regexp_replace(normalize(value,NFKC),'[[:space:]]+',' ','g'));
 if action='claim' then
   if candidate !~ '^[[:alnum:]][[:alnum:]_ .-]{1,17}$' then
    return jsonb_build_object('error','Use 2–18 characters, starting with a letter or number.');
   end if;
   insert into last_letter.players(player_id,handle,credential) values(actor,candidate,secret_hash)
    on conflict do nothing;
 end if;
 select p.handle into me from last_letter.players p where p.player_id=actor and p.credential=secret_hash;
 if me is null then
  return jsonb_build_object('error',case when action='claim' then 'Username unavailable. Choose another or restore your latest backup.' else 'Restore the backup that contains your public username.' end);
 end if;
 if action='request' then
   insert into last_letter.friends(sender,recipient)
   select actor,p.player_id from last_letter.players p where p.player_id=value and p.player_id<>actor
   on conflict do nothing;
 elsif action='accept' then
   update last_letter.friends set accepted=true where sender=value and recipient=actor;
 elsif action='remove' then
   delete from last_letter.friends where (sender=actor and recipient=value) or (sender=value and recipient=actor);
 elsif action not in ('claim','list','search') then
   return jsonb_build_object('error','Unknown action.');
 end if;
 select coalesce(jsonb_agg(row_to_json(r)),'[]'::jsonb) into results from (
    select p.player_id as id,p.handle as name,
      case when f.accepted then 'friend' when f.sender=actor then 'sent' when f.recipient=actor then 'received' else 'available' end as status
    from last_letter.players p
    left join last_letter.friends f on (f.sender=actor and f.recipient=p.player_id) or (f.recipient=actor and f.sender=p.player_id)
    where p.player_id<>actor and
     (case when action='search' then length(candidate)>=2 and starts_with(p.handle_key,lower(candidate)) else f.sender is not null end)
    order by p.handle_key limit case when action='search' then 20 else null end
 ) r;
 return jsonb_build_object('handle',me,'players',results);
end
$$;
revoke all on function public.last_letter_directory(text,text,text,text) from public;
grant execute on function public.last_letter_directory(text,text,text,text) to anon,authenticated;
