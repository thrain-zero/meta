# UID relay

**Import from UID** reads player profiles from [Enka.Network](https://enka.network). Web pages on other sites are not allowed to read it directly, so this small Cloudflare Worker passes the request on. It stores nothing except a short-lived cache, and it needs no keys or passwords.

The live site uses `https://meta-uid.meta-genshin.workers.dev`. After changing `worker.js`, paste it into that Worker (**Edit code**) and deploy again.

## Set up your own (about 5 minutes, free)

1. Create a free account at [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up). No card is needed.
2. In the dashboard, open **Workers & Pages** and create a Worker from the "Hello World" starter. Name it `meta-uid` and deploy it.
3. Choose **Edit code**, delete what is there, paste everything from [`worker.js`](worker.js), and deploy again.
4. Copy the Worker's address. It looks like `https://meta-uid.<your-name>.workers.dev`.
5. Put that address between the quotes in [`apps/frontend/src/app/uidRelay.ts`](../apps/frontend/src/app/uidRelay.ts) and commit. The site republishes by itself.

Opening the Worker's address in a browser shows "Not allowed". That is correct: it only answers the site.

If the site moves to another address, add that address to `allowedOrigins` in `worker.js` and deploy it again.

While that address is empty, Import from UID still works, but players copy their profile data over by hand.
