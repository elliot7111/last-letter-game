-- One short-lived room invitation per direction on an accepted friendship.
alter table last_letter.friends add column sender_invite text, add column sender_until timestamptz,
 add column recipient_invite text, add column recipient_until timestamptz;

create function last_letter.challenge(actor text,ticket text,action text,target text,room text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 -- This directory uses browser tickets, independent of Supabase Auth.
 if actor is null or ticket is null or ticket !~ '^[0-9a-f]{64}$' or not exists(
   select 1 from last_letter.players where player_id=actor and credential=sha256(convert_to(ticket,'UTF8'))
 ) then return jsonb_build_object('error','Sign in with your registered profile.'); end if;
 if action='send' and room ~ '^[A-HJ-NP-Z2-9]{8}$' then
   update last_letter.friends set
    sender_invite=case when sender=actor then room else sender_invite end,
    sender_until=case when sender=actor then now()+interval '10 minutes' else sender_until end,
    recipient_invite=case when recipient=actor then room else recipient_invite end,
    recipient_until=case when recipient=actor then now()+interval '10 minutes' else recipient_until end
   where accepted and ((sender=actor and recipient=target) or (sender=target and recipient=actor));
   if not found then return jsonb_build_object('error','Confirm your friendship first.'); end if;
 elsif action='dismiss' then
   update last_letter.friends set sender_invite=null,sender_until=null
    where sender=target and recipient=actor and sender_invite=room;
   update last_letter.friends set recipient_invite=null,recipient_until=null
    where recipient=target and sender=actor and recipient_invite=room;
 elsif action is distinct from 'list' then return jsonb_build_object('error','Invalid challenge.'); end if;
 return jsonb_build_object('inbox',coalesce((select jsonb_agg(jsonb_build_object(
   'id',p.player_id,'name',p.handle,'room',case when f.sender=actor then f.recipient_invite else f.sender_invite end))
   from last_letter.friends f join last_letter.players p on p.player_id=case when f.sender=actor then f.recipient else f.sender end
   where f.accepted and ((f.sender=actor and f.recipient_until>now()) or (f.recipient=actor and f.sender_until>now()))),'[]'::jsonb));
end
$$;
revoke all on function last_letter.challenge(text,text,text,text,text) from public;
grant execute on function last_letter.challenge(text,text,text,text,text) to anon,authenticated;
create function public.last_letter_challenge(actor text,ticket text,action text,target text,room text)
returns jsonb language sql security invoker set search_path=''
return last_letter.challenge(actor,ticket,action,target,room);
revoke all on function public.last_letter_challenge(text,text,text,text,text) from public;
grant execute on function public.last_letter_challenge(text,text,text,text,text) to anon,authenticated;
