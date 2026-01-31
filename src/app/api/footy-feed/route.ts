import { NextResponse } from "next/server";

export const runtime = "nodejs";

type FootyItem = {
  id: string;
  text: string;
  createdAt: string;
  authorName: string;
  authorUsername: string;
  likeCount: number;
  retweetCount: number;
  url: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  isVideo?: boolean;
};

export async function GET() {
  // Reddit provides public JSON feeds. We aggregate a few football subs.
  // Use 'new' instead of 'hot' for more dynamic content, and add cache-busting
  const url = new URL("https://www.reddit.com/r/soccer+premierleague+football/new.json");
  url.searchParams.set("limit", "20");
  url.searchParams.set("raw_json", "1");
  // Cache busting - Reddit ignores unknown params but it makes the URL unique
  url.searchParams.set("_", Date.now().toString());

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(url.toString(), {
      cache: "no-store",
      signal: controller.signal,
      headers: {
        // Slightly friendlier UA for Reddit
        "User-Agent": "futbet-fantasy/1.0 (by u/anonymous)",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
      },
    });

    clearTimeout(timeout);

    if (!res.ok) {
      const text = await res.text().catch(() => "Unknown error");
      return NextResponse.json(
        {
          ok: false,
          error: `Reddit API error (${res.status})`,
          details: text.slice(0, 300),
        },
        { status: 500 }
      );
    }

    type RedditPostData = {
      id?: string;
      name?: string;
      title?: string;
      author?: string;
      created_utc?: number;
      ups?: number;
      num_comments?: number;
      permalink?: string;
      url?: string;
      is_video?: boolean;
      media?: {
        reddit_video?: {
          fallback_url?: string;
          hls_url?: string;
        };
      };
      secure_media?: {
        reddit_video?: {
          fallback_url?: string;
          hls_url?: string;
        };
      };
      preview?: {
        images?: Array<{
          source?: { url?: string };
          resolutions?: Array<{ url?: string }>;
        }>;
      };
      thumbnail?: string;
    };

    const data = (await res.json()) as {
      data?: { children?: { data: RedditPostData }[] };
    };

    const items: FootyItem[] =
      data.data?.children?.map(({ data: d }) => {
        const createdUtc = typeof d.created_utc === "number" ? d.created_utc * 1000 : Date.now();
        const permalink: string = d.permalink ?? "/";
        const urlOnReddit = `https://www.reddit.com${permalink}`;

        // Extract video URL if available
        const isVideo = d.is_video === true;
        let videoUrl: string | undefined;
        let thumbnailUrl: string | undefined;

        if (isVideo) {
          // Try reddit_video from secure_media or media
          const redditVideo =
            d.secure_media?.reddit_video ?? d.media?.reddit_video;
          if (redditVideo?.fallback_url) {
            videoUrl = redditVideo.fallback_url;
          } else if (redditVideo?.hls_url) {
            videoUrl = redditVideo.hls_url;
          }
        }

        // Extract thumbnail/preview image
        if (d.thumbnail && d.thumbnail !== "self" && d.thumbnail !== "default") {
          thumbnailUrl = d.thumbnail.startsWith("http")
            ? d.thumbnail
            : `https://${d.thumbnail}`;
        } else if (d.preview?.images?.[0]?.source?.url) {
          // Decode HTML entities in Reddit preview URLs
          thumbnailUrl = d.preview.images[0].source.url
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">");
        }

        // Check if URL is a video link (streamable, etc.)
        const postUrl = d.url ?? "";
        if (
          !isVideo &&
          !videoUrl &&
          (postUrl.includes("streamable.com") ||
            postUrl.includes("youtube.com") ||
            postUrl.includes("youtu.be") ||
            postUrl.includes("v.redd.it") ||
            postUrl.includes(".mp4") ||
            postUrl.includes(".webm"))
        ) {
          videoUrl = postUrl;
        }

        return {
          id: String(d.id ?? d.name ?? Math.random().toString(36).slice(2)),
          text: String(d.title ?? ""),
          createdAt: new Date(createdUtc).toISOString(),
          authorName: `u/${d.author ?? "unknown"}`,
          authorUsername: d.author ?? "unknown",
          likeCount: typeof d.ups === "number" ? d.ups : 0,
          retweetCount: typeof d.num_comments === "number" ? d.num_comments : 0,
          url: urlOnReddit,
          videoUrl,
          thumbnailUrl,
          isVideo: isVideo || !!videoUrl,
        };
      }) ?? [];

    return NextResponse.json(
      { ok: true, tweets: items },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (e) {
    const message =
      e instanceof Error
        ? e.name === "AbortError"
          ? "Reddit request timed out."
          : e.message
        : "Unknown error calling Reddit.";
    return NextResponse.json(
      {
        ok: false,
        error: message,
      },
      { status: 500 }
    );
  }
}

