interface MeetingPoint {
  name: string;
  /** The map link the admin pasted, when there is one. */
  url: string | null;
}

const COORDINATE_PATTERNS = [
  /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/,
  /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/,
  /[?&](?:q|query|ll|destination)=(-?\d{1,3}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/,
];

/** What to look for on the map: the exact spot when the link has coordinates, else its name. */
function findSearchText({ name, url }: MeetingPoint): string {
  if (url) {
    for (const pattern of COORDINATE_PATTERNS) {
      const match = pattern.exec(url);
      if (match) {
        return `${match[1]},${match[2]}`;
      }
    }
    try {
      const textInLink = new URL(url).searchParams.get("q");
      if (textInLink) {
        return textInLink;
      }
    } catch {
      // Not a readable link: fall back to the name below.
    }
  }
  return name;
}

/** The address of a small interactive Google map of the meeting point. It needs no API key. */
export function buildMapEmbedUrl(meetingPoint: MeetingPoint): string {
  const searchText = encodeURIComponent(findSearchText(meetingPoint));
  return `https://www.google.com/maps?q=${searchText}&z=16&output=embed`;
}

/** Where the "Open in Google Maps" button goes: the admin's link, or a search for the name. */
export function buildMapOpenUrl(meetingPoint: MeetingPoint): string {
  return (
    meetingPoint.url ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(meetingPoint.name)}`
  );
}
