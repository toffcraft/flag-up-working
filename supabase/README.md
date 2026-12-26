# Flagfall account setup

Flagfall keeps an automatic local save in the browser. Optional account sign-in and cloud backup use Supabase Auth and the `player_saves` table.

## Enable cloud accounts

1. Create a Supabase project.
2. Open the Supabase SQL Editor and run [schema.sql](schema.sql).
3. In the Supabase project settings, copy the Project URL and the **publishable** browser key.
4. Edit `account-config.js` in the repository:
   - Set `supabaseUrl` to the Project URL.
   - Set `supabasePublishableKey` to the `sb_publishable_...` key.
   - Do **not** use a secret key or the legacy service-role key in this public website.
5. In Supabase Authentication URL Configuration, add your deployed Flagfall page URL to the allowed redirect URLs and set the Site URL to that page.
6. Commit the config file and reload Flagfall. Open **Account** in the menu to create an account or sign in.

New accounts may require email confirmation, depending on your Supabase Auth settings. Once signed in, local progress is uploaded automatically after save events. The Account panel also offers manual upload and restore controls.

## Security notes

- The browser uses only the public publishable key. Row Level Security protects every cloud-save row.
- A signed-in user can read or change only the row whose `user_id` matches their authenticated Supabase user ID.
- Never commit a Supabase secret/service-role key to this repository.
- Local browser saves continue working when cloud account configuration is blank or unavailable.

## Online rooms and leaderboards

After completing the account setup above:

1. Run [online.sql](online.sql) in the Supabase SQL Editor after [schema.sql](schema.sql).
2. Enable Realtime and turn off **Allow public access** in Realtime settings. The room client uses private channels with the included authorization policies.
3. In **Online play**, sign in, choose a public name and save it. Public names and reported totals appear on the home leaderboard. Email addresses are never included in the leaderboard.
4. Run [lobbies.sql](lobbies.sql) in the same project to enable the three permanent public lobbies. The lobby list refreshes every six seconds while open. Each signed-in account can reserve one of ten seats per lobby, with a maximum of one public seat across all lobbies. The game renews seats every 15 seconds. Seats expire after 60 seconds without renewal.
5. Choose a public lobby by map or create a private room and share the room number. Private codes expire after 12 hours. Enter the arena together and press **Start match**.

Online free-for-all uses a peer host for casual matches. Hit reports come from players' browsers and results are unranked. Room availability depends on Supabase and a working network connection.

For the home Discord button, set `discordInviteUrl` in `account-config.js` to your community's HTTPS `discord.gg` or `discord.com/invite/` link.

The room panel lists connected players and lets you copy the room code. If the connection drops, return to Online play and choose **Reconnect**. Signing out leaves the room automatically.

## Play as guest

1. Apply [guests.sql](guests.sql) in the project SQL Editor after the save schema. This additional database policy excludes anonymous sessions from player saves. Keep the existing online room policies.
2. Enable **Allow anonymous sign-ins** in Supabase Authentication settings. Keep public Realtime access off. Public lobby selection also requires the lobbies migration above.
3. In a signed-out browser tab, select **Online → Play as guest**. Choose a public lobby or create or join a private room. Use **End guest session** to disconnect.

The guest client keeps authentication in memory only. Reloading loses access to that identity. Supabase retains an anonymous Auth record, and room reservations and invite codes expire separately. The game never registers a guest leaderboard profile or writes guest match results, playtime or rewards to disk or the cloud. Local offline play keeps its existing save behavior.
