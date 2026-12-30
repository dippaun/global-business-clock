# Global Business Clock

Live market clocks, working-hours status, lead reminders, a meeting planner, and a time converter for international trade. Leads stay in the browser. There is no account, no analytics, and no server-side lead storage.

The published site is a static app at https://dippaun.github.io/global-business-clock/.

## Run

```bash
npm install
npm test
npm run build
npm run preview
```

The production build is served under `/global-business-clock/`.

## Move leads from another copy

On the old copy, use Settings → Export backup. On this site, use Settings → Import backup. The backup file stays on your device.

## Extension

A web page cannot draw on other websites. Download `extension.zip` from the Extension page, unzip it, and load the folder unpacked in Chrome or Edge. Then open https://dippaun.github.io/global-business-clock/ once so markets and leads can sync.

The extension syncs only from that path. Other projects on `dippaun.github.io` are ignored. The strip reads the open page locally, with most weight on a footer address, and stores only the country result and its basis.

## GitHub Pages

Pushes to `main` run tests, build the site, and deploy it with GitHub Actions. In the repository settings, Pages should use GitHub Actions as the source.
