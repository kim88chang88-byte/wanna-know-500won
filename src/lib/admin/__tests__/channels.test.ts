import { describe, expect, it } from "vitest";
import { channelOf } from "../channels";

describe("channelOf", () => {
  it.each([
    ["utm:insta_profile", "instagram"],
    ["utm:reels1", "instagram"],
    ["web:instagram.com", "instagram"],
    ["utm:yt_channel", "youtube"],
    ["web:youtube.com", "youtube"],
    ["utm:threads1", "threads"],
    ["web:threads.net", "threads"],
    ["utm:kakao", "kakao"],
    ["web:naver.com", "naver"],
    ["web:t.co", "x"],
    ["friend", "friend"],
    ["direct", "direct"],
    ["web:example.com", "other"],
    ["utm:newsletter", "other"],
  ])("%s → %s", (src, id) => expect(channelOf(src)).toBe(id));
});
