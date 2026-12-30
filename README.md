<div align="center">
  <img src="public/jvl-logo.png" alt="JVL logo" width="120" />
  <h1>JVL Schedule</h1>
  <p>Find a match time that works for both teams, wherever their players live.</p>
</div>

> 🚧 **Work in progress.** See the [roadmap](#roadmap) for what already works.

## About

JVL Schedule is a web app for a [Just Volleyball](https://store.steampowered.com/app/5037200/just_volleyball/) league. Players from different countries mark when they can play, and the app suggests times when both teams have enough players available.

## Roadmap

### Done

- [x] Discord login
- [x] Editable in-game display name
- [x] Teams and invite links
- [x] Rounds and matches managed by admins
- [x] Availability grid in each player's local time
- [x] Availability limited to the league's playing hours
- [x] Suggested match times and captain approval
- [x] Export a round as an image
- [x] League calendar with filters by round and team
- [x] Home page with the next match and pending tasks
- [x] Vice Captain and Court Captain roles that can propose and accept times

### Match results

- [x] Record the score of each set
- [x] Forfeits and double forfeits
- [x] League points calculated from each result
- [x] Set scores and winner in the league calendar
- [x] Show results in the exported round image

### Standings

- [x] Table with matches, wins, losses, sets, difference and points
- [x] Break ties by the point difference of each team's last match
- [x] Qualified, play-in and eliminated cutoffs editable by admins
- [ ] Add the results of the rounds played before the app

### Seasons

- [x] Seasons managed by admins, with one current season
- [x] Separate standings and cutoffs for each season
- [x] Browse past seasons in the standings and the league calendar
- [x] Withdraw teams without changing their opponents' results
- [x] Prevent deleting teams that already have results

### Officials and media

- [x] Official and media roles assigned by admins
- [x] Sign up for matches, with up to 2 officials and 2 media per match
- [x] Prevent players from officiating their own team's matches
- [x] Warn about overlapping matches when signing up
- [x] Let officials record the score of their matches
- [x] Discord, Twitch and YouTube stream links added by media
- [x] Featured matches chosen by admins and officials

### Player cards

- [x] Card library where card makers upload drafts and admins publish them
- [x] Packs built from the library with their own chances
- [x] Interactive cards that tilt and shine by rarity
- [ ] Daily pack and packs gifted by admins
- [ ] Collection with numbered copies and missing cards
- [ ] Form where players send the details for their card
- [ ] Pack opening animation
- [ ] Packs earned by playing, officiating and streaming matches
- [ ] Codes and card trades

### Ideas for later

- [ ] Propose up to 3 times per match
- [ ] Player statistics for each match
- [ ] Tournament with draft system including rated players

## Tech stack

| Tool                                         | Used for                               |
| -------------------------------------------- | -------------------------------------- |
| [Next.js](https://nextjs.org) (App Router)   | Pages and server logic                 |
| [TypeScript](https://www.typescriptlang.org) | Type safety                            |
| [Tailwind CSS](https://tailwindcss.com)      | Styles                                 |
| [Supabase](https://supabase.com)             | PostgreSQL database and authentication |

## Getting started

You need Node.js 20.9 or later, a Supabase project and a Discord application.

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/CrhistopherG/jvl-schedule.git
   cd jvl-schedule
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in your Supabase project URL
   and publishable key. Never use the secret key here.

3. In the Supabase SQL Editor, run the files in `supabase/migrations` in
   numerical order.

4. Set up Discord login:
   - In Discord, add `https://<your-project>.supabase.co/auth/v1/callback`
     as an OAuth2 redirect.
   - In Supabase, enable the Discord provider with your client ID and secret.
   - In Supabase, add `http://localhost:3000/auth/callback` to the allowed
     redirect URLs.

5. Start the app and open <http://localhost:3000>:

   ```bash
   npm run dev
   ```

## Deployment

1. Import the repository in [Vercel](https://vercel.com/new).
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   as environment variables.
3. In Supabase, add `https://<your-domain>/auth/callback**` to the allowed
   redirect URLs.

## Project structure

```text
app/                  Pages, routes and server actions
components/           Reusable UI components
lib/supabase/         Supabase clients for browser and server
supabase/migrations/  Database schema and security policies
proxy.ts              Refreshes the user session
```

## License

Released under the [MIT License](LICENSE).

This is a community project and is not affiliated with the developers of
Just Volleyball.
