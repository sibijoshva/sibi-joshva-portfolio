# Sibi Joshva portfolio

Your website plus a private editor at `/admin`.

## Put it online (once, on a computer)

1. Install Node.js (the LTS version) from nodejs.org.
2. Download this repository, open a terminal inside it, and run these one at a time:

       npm install
       npx netlify-cli login
       npx netlify-cli deploy --prod

   For the last command choose **Create & configure a new project**. It prints your website address.
3. Set your editor password (8+ characters, not one you use elsewhere), then deploy again:

       npx netlify-cli env:set ADMIN_PASSWORD "choose-a-long-password"
       npx netlify-cli deploy --prod

4. On your phone, open `https://YOUR-SITE.netlify.app/admin/` and log in. Add it to your home screen.

No build command is needed. Netlify Drop (drag and drop) will **not** work, because it skips the server code that saves your edits.

## Editing from your phone

- Open a section, change something, press **Preview** to check it, then **Save**. Save updates the live site.
- **Cancel** drops unsaved changes. **Reset** loads the original content. **Undo last save** loads the version before your last save. Press Save after Reset or Undo.
- Images: press Upload or Replace, pick a shape, zoom and drag, then **Use image**. **Remove** takes it off.
- Videos: MP4, WebM or MOV up to 100 MB. MP4 (H.264) plays on the most phones. Keep the page open while it uploads.
- Links must start with `https://`, or `#edits`, `#work`, `#resume`, `#contact`, `#shop` to jump within the page.
- Files you stop using are deleted automatically after a day, once you save again.

## Change the password

Run step 3 again with a new password. This also logs out every device.

## Where things are

| What | Where |
| --- | --- |
| Design (colours, 3D, animation) | `public/style.css`, `public/site.js` |
| Original content | `public/content.default.json` |
| Editor | `public/admin/` |
| Login, saving, uploads | `netlify/functions/api.mjs` |
| Your saved edits and uploads | Netlify Blobs (kept between deploys) |

Deploying again does not overwrite your saved edits.

## Try it on your computer

    ADMIN_PASSWORD=test-password npm run dev

Open http://localhost:8888 and http://localhost:8888/admin/. (On Windows PowerShell: `$env:ADMIN_PASSWORD="test-password"; npm run dev`.)

## Limits

Netlify's free plan has a monthly usage allowance. Videos use most of it, so check Usage in Netlify if many people watch.
This project is set up for Netlify, not Vercel.
