import { buildSiteLinks, FALLBACK_SITE_LINKS } from "./site-links";

const FULL_SETTINGS = {
  contactEmail: "hello@sidequest.test",
  whatsappNumber: "+6281234567890",
  whatsappChannelUrl: "https://whatsapp.com/channel/abc",
  instagramHandle: "sidequest_jkt",
  threadsHandle: "sidequest_jkt",
  stravaClubUrl: "https://www.strava.com/clubs/sidequest",
  footerLine: "Run free.",
};

describe("buildSiteLinks", () => {
  it("builds every link from the settings", () => {
    expect(buildSiteLinks(FULL_SETTINGS)).toEqual({
      instagramHandle: "sidequest_jkt",
      instagramUrl: "https://www.instagram.com/sidequest_jkt",
      threadsUrl: "https://www.threads.net/@sidequest_jkt",
      whatsappChannelUrl: "https://whatsapp.com/channel/abc",
      whatsappChatUrl: "https://wa.me/6281234567890",
      stravaClubUrl: "https://www.strava.com/clubs/sidequest",
      contactEmail: "hello@sidequest.test",
      footerLine: "Run free.",
    });
  });

  it("keeps the club Instagram account and leaves the rest out when nothing is set", () => {
    expect(FALLBACK_SITE_LINKS).toEqual({
      instagramHandle: "sidequestrunners",
      instagramUrl: "https://www.instagram.com/sidequestrunners",
      threadsUrl: null,
      whatsappChannelUrl: null,
      whatsappChatUrl: null,
      stravaClubUrl: null,
      contactEmail: null,
      footerLine: null,
    });
  });
});
