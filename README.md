# Liza Sv Photography

## Managing photos in Sanity

Open the existing **Homepage photos**, **Investment page photos**, **About page photos**, or **Contact page photos** document in Sanity Studio to choose images independently for each page. Edit the existing document rather than creating another one: the site reads the documents with IDs `homePage`, `investmentPage`, `aboutPage`, and `contactPage`.

The homepage has separate hero slideshow, gallery, portrait, banner, and approach photos. Gallery images may optionally link to a published Collection. Images can be reused across pages by selecting an existing asset. The Investment page has separate controls for the header and each offering; About and Contact have their own image fields. Empty fields retain the previous site imagery. The site's image URLs do not currently use Studio crop or hotspot settings.

Collections remain individual photoshoot galleries, with a cover image for the Portfolio page. To add photos in batches, drag multiple files onto **Additional gallery photos (bulk upload)**. These appear after the existing **Gallery photos**; reorder each list separately and add alt text to each image. The homepage's hero, gallery, and approach image lists also accept multiple dropped files. [Sanity's image documentation](https://www.sanity.io/docs/studio/image-type) describes batch uploads and reusable assets.

Publish the edited document in Sanity. The static website must then be rebuilt and deployed to show the changes. Existing Site Settings and Collection drafts are not migrated or published automatically.

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## Automatic Sanity deployments

The site is static, so published Sanity changes need a fresh build. The
`Deploy site` GitHub Actions workflow deploys on pushes to `main` and when it
receives a Sanity publish event. Draft edits do not trigger a deployment.

### One-time setup

1. In the GitHub repository, add Actions secrets named
   `CLOUDFLARE_API_TOKEN` and `PUBLIC_CF_ANALYTICS_TOKEN`. Create a
   Cloudflare API token with permission to deploy Workers (`Workers Scripts:
   Edit` and `Account Settings: Read`), and use your Cloudflare Web Analytics
   site token for `PUBLIC_CF_ANALYTICS_TOKEN`.
2. In [Sanity Manage](https://www.sanity.io/manage), open the project's
   **API → Webhooks** settings and create an enabled webhook with:
   - **URL:** `https://api.github.com/repos/GonEbal/liza-sv-photo/dispatches`
   - **Method:** `POST`
   - **Dataset:** `production`
   - **Filter:** `_type in ["collection", "siteSettings"]`
   - **Projection:** `{ "event_type": "sanity-publish" }`
   - **Drafts and versions:** disabled
   - **Headers:**
     - `Accept: application/vnd.github+json`
     - `Authorization: Bearer <fine-grained GitHub token>`
     - `X-GitHub-Api-Version: 2022-11-28`

   The GitHub token must be limited to this repository and have **Contents:
   Read and write** permission so Sanity can dispatch the event. Keep it only
   in the webhook header; do not share a webhook URL containing the header.

After the workflow is pushed to `main` and both credentials are configured,
publishing or unpublishing a collection or site settings document triggers a
build against the `production` Sanity dataset and deploys it to Cloudflare.
You can also run the workflow manually from the repository's **Actions** tab.

## Instagram feed

The shared footer loads recent posts through the Cloudflare Worker using the
[Instagram API with Instagram Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started).
It requires an Instagram professional account and a Meta Business app with
`instagram_business_basic` access. In the Meta app dashboard, connect
`@lizasvphoto`, generate an Instagram user access token, and obtain its
Instagram user ID as described in Meta's guide.

Store both values as Cloudflare Worker secrets, not in this repository or chat:

```sh
npx wrangler secret put INSTAGRAM_ACCESS_TOKEN
npx wrangler secret put INSTAGRAM_USER_ID
```

Meta dashboard tokens expire after 60 days; renew or replace the token before
expiry and update the Worker secret. The feed shows a link to Instagram if it
is unconfigured or unavailable. Astro's local dev server does not run the
Worker endpoint, so live posts require a configured Worker.

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
