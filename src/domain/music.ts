export interface YouTubeLink {
  videoId?: string
  listId?: string
}

const ID = /^[A-Za-z0-9_-]{2,64}$/
const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']

/** Reads the video and playlist IDs out of a YouTube or YouTube Music link. */
export function parseYouTubeLink(text: string): YouTubeLink | null {
  let url: URL
  try {
    url = new URL(text.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null

  let video: string | null | undefined
  if (url.hostname === 'youtu.be') {
    video = url.pathname.slice(1)
  } else if (HOSTS.includes(url.hostname)) {
    const [, first, second] = url.pathname.split('/')
    video =
      url.searchParams.get('v') ??
      (first === 'shorts' || first === 'live' || first === 'embed' ? second : null)
  } else {
    return null
  }

  const list = url.searchParams.get('list')
  const link: YouTubeLink = {}
  if (video && video !== 'videoseries' && ID.test(video)) link.videoId = video
  if (list && ID.test(list)) link.listId = list
  return link.videoId || link.listId ? link : null
}

/** Built only from checked IDs, never from the pasted text. */
export function embedUrl({ videoId, listId }: YouTubeLink): string {
  const base = `https://www.youtube-nocookie.com/embed/${videoId ?? 'videoseries'}`
  return listId ? `${base}?list=${listId}` : base
}
