# QuietWatch
A browser console snippet to watch Jellyfin content without leaving playback history

It dosn't log playback history, resume points or "Continue Watching" entries

# What it does

Jellyfin's web client sends periodic reports to the server when you watch something. This snippet intercepts and blocks all three. The video still streams normally, but the server never records that you watched it.

## How to use:

1. Open your Jellyfin web interface.
2. Open the browser console
3. Paste the contents of "quietwatch.js"

That's it.
