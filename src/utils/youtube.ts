export interface ParsedYouTubePreview {
  embedUrl: string | null;
  channelUrl: string;
  videoId: string | null;
  playlistId: string | null;
  isChannelUploadsEmbed: boolean;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Bare 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && id.length >= 6 ? id : null;
    }

    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const vParam = url.searchParams.get('v');
      if (vParam) return vParam;

      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function extractChannelUploadsPlaylistId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'channel' && parts[1]?.startsWith('UC') && parts[1].length > 4) {
      return `UU${parts[1].slice(2)}`;
    }
    const listParam = url.searchParams.get('list');
    if (listParam) return listParam;
  } catch {
    return null;
  }

  return null;
}

export function resolveYouTubePreview(channelUrl: string, videoUrl?: string): ParsedYouTubePreview {
  const cleanChannel = channelUrl.trim()
    ? channelUrl.trim().startsWith('http')
      ? channelUrl.trim()
      : `https://${channelUrl.trim()}`
    : 'https://www.youtube.com';

  // Prefer explicit videoUrl; also check if user pasted a video URL into channelUrl directly
  const explicitVideoId = videoUrl ? extractYouTubeVideoId(videoUrl) : null;
  const channelAsVideoId = extractYouTubeVideoId(cleanChannel);
  const videoId = explicitVideoId || channelAsVideoId;

  if (videoId) {
    return {
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
      channelUrl: cleanChannel,
      videoId,
      playlistId: null,
      isChannelUploadsEmbed: false,
    };
  }

  const playlistId = extractChannelUploadsPlaylistId(videoUrl || '') || extractChannelUploadsPlaylistId(cleanChannel);
  if (playlistId) {
    return {
      embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistId}`,
      channelUrl: cleanChannel,
      videoId: null,
      playlistId,
      isChannelUploadsEmbed: true,
    };
  }

  return {
    embedUrl: null,
    channelUrl: cleanChannel,
    videoId: null,
    playlistId: null,
    isChannelUploadsEmbed: false,
  };
}
