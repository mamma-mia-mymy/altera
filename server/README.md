# Optional AI service

A small private service that lets ALTERA write new scenes, affirmations and chat replies with Claude, and read text aloud with an online voice. It runs on Cloudflare Workers, which has a free tier. Claude usage is billed to your own Anthropic Console account, separately from a claude.ai plan.

**What's sent:** what you ask for or type in chat, your name, your identity note, and the names and progress of your goals and habits. If you choose the online voice, the words it reads are sent too, including ones you wrote. Your journal, check-ins, photos and birth details are never sent. The service itself saves nothing. Claude Opus 5.6 requires Anthropic to keep requests for 30 days.

## Set it up

You need a [Cloudflare account](https://dash.cloudflare.com/sign-up) and an API key from the [Claude Console](https://platform.claude.com/settings/keys). It's wise to set a monthly spending limit there first.

1. In `wrangler.jsonc`, change `ALLOWED_ORIGIN` to your GitHub Pages address, such as `https://your-name.github.io`. Leave out the repository name and any slash at the end.
2. In this `server` folder, run these one at a time:

   ```powershell
   npm install
   ```
   ```powershell
   npx wrangler login
   ```
   ```powershell
   npx wrangler deploy
   ```
   ```powershell
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
   ```powershell
   npx wrangler secret put PASSPHRASE
   ```

   The last two ask you to paste a value. For the passphrase, make up something long that you don't use anywhere else. It has to be at least 12 characters.
3. `wrangler deploy` prints an address ending in `workers.dev`. In ALTERA, open **Profile, AI service**, enter that address and your passphrase, and tap **Connect**.

If `npm install` or `wrangler` fails on Windows with a missing file, move the project to a shorter path such as `C:\altera` and try again.

## How it's protected

- The API key is a Cloudflare secret. It's never in the app, the repository or a reply.
- Every request needs your passphrase and has to come from your own site's address.
- It accepts 20 requests a minute at most, and limits how long each request and answer can be.
- If Claude declines a request for safety reasons, the API tries once more with another Claude model. That's the `fallbacks` setting in `src/index.ts`.
- To stop everything at once, delete the key in the Claude Console.
