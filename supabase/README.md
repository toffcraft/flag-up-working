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
4. Create a shared room or join using its 10-character code. Rooms expire after 12 hours. Friends can enter the shared arena to see one another's movement.

Shared rooms currently support exploration. Capture the Flag, Duel and Free for All remain local matches against bots. Online competitive matches need a trusted match server for shared rules, validation and results. Leaderboard totals are player-reported and can be modified by clients.

For the home Discord button, set `discordInviteUrl` in `account-config.js` to your community's HTTPS `discord.gg` or `discord.com/invite/` link.

The room panel lists connected players and lets you copy the room code. If the connection drops, return to Online play and choose **Reconnect**. Signing out leaves the room automatically.
