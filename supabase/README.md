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
