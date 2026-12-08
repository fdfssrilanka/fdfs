# Daily data agent

Once a day a headless Claude Code session (`claude -p --chrome`) updates the site's data in its own clone
(`~/.fdfs-agent/repo`), reading the cinema sites, using your Chrome for pages that Cloudflare challenges, and pushes
`data/`, `public/showtimes.csv` and `public/images/` to `fdfssrilanka/fdfs`. The brief it follows is `prompt.md`;
the browser steps are `browser-snippets.md`. The GitHub Action in `.github/workflows/update-showtimes.yml` does the
scrape-only part at 06:00 Sri Lanka time; this agent runs an hour later and fills the gaps the Action cannot.

Needs: this Mac awake (a missed run starts on wake), Google Chrome open with the Claude extension signed in, and
`gh` logged in as `fdfssrilanka`.

```sh
# install (copies the runner out of the Desktop folder, which launchd cannot always read)
mkdir -p ~/.fdfs-agent ~/Library/Logs/fdfs-daily-agent
cp scripts/daily-agent/run.sh ~/.fdfs-agent/run.sh
sed "s|__HOME__|$HOME|g" scripts/daily-agent/com.fdfs.daily-agent.plist > ~/Library/LaunchAgents/com.fdfs.daily-agent.plist
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.fdfs.daily-agent.plist

# run now / test without pushing
launchctl kickstart gui/$(id -u)/com.fdfs.daily-agent
FDFS_DRY_RUN=1 zsh ~/.fdfs-agent/run.sh

# logs (one file per day; the agent's final report is the last block)
tail -f ~/Library/Logs/fdfs-daily-agent/$(TZ=Asia/Colombo date +%F).log

# stop / uninstall
launchctl bootout gui/$(id -u)/com.fdfs.daily-agent
rm ~/Library/LaunchAgents/com.fdfs.daily-agent.plist
```

BookMyShow (Lite, PVR, Regal, Cine City and other halls, plus ticket prices) is re-read in Chrome each run. Films and venues the importer
has no mapping for are skipped and listed in the report; add them to `scripts/scrapers/bookmyshow.ts` by hand.
