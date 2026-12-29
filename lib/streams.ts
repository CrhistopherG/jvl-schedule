const SITES = [
  {
    name: "Discord",
    pattern:
      /^https:\/\/(((www|ptb|canary)\.)?discord\.com\/(channels|invite|events)\/|discord\.gg\/)\S+$/,
  },
  {
    name: "Twitch",
    pattern: /^https:\/\/((www|m|clips)\.)?twitch\.tv\/\S+$/,
  },
  {
    name: "YouTube",
    pattern: /^https:\/\/(((www|m)\.)?youtube\.com|youtu\.be)\/\S+$/,
  },
];

export function streamSite(url: string) {
  return SITES.find((site) => site.pattern.test(url))?.name ?? null;
}

export function needsServer(url: string) {
  return /^https:\/\/[^/]+\/(channels|events)\//.test(url);
}

export function cleanStreamUrl(text: string) {
  const link = text.trim();
  try {
    const url = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`);
    url.protocol = "https:";
    return url.href;
  } catch {
    return link;
  }
}