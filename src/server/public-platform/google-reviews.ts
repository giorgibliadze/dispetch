import "server-only";
import type { Locale } from "@/lib/platform-i18n";

/**
 * Google rating and reviews from the official Places API (New), "Place Details".
 * https://developers.google.com/maps/documentation/places/web-service/place-details
 *
 * The API key never leaves the server. Restrict it in Google Cloud to the Places API
 * (New) and, where the host allows, to the server's outbound IP addresses.
 * Nothing is stored: each request reads Google's current data, as the Places terms require.
 */
export type GoogleReview = {
  id: string;
  author: string;
  authorUri: string | null;
  rating: number;
  text: string;
  translated: boolean;
  publishTime: string | null;
  relativeTime: string;
  uri: string | null;
};
export type GoogleReviews = {
  rating: number | null;
  count: number;
  mapsUri: string;
  writeReviewUri: string;
  reviews: GoogleReview[];
};

type PlaceText = { text?: string; languageCode?: string };
type PlaceReview = {
  name?: string;
  rating?: number;
  text?: PlaceText;
  originalText?: PlaceText;
  publishTime?: string;
  relativePublishTimeDescription?: string;
  googleMapsUri?: string;
  authorAttribution?: { displayName?: string; uri?: string };
};
type PlaceDetails = {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: PlaceReview[];
};

const placeIdPattern = /^[A-Za-z0-9_-]{10,300}$/;
const fieldMask = "rating,userRatingCount,googleMapsUri,reviews";

function config() {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim(),
    placeId = process.env.GOOGLE_PLACE_ID?.trim();
  if (!key || !placeId || !placeIdPattern.test(placeId)) return null;
  return { key, placeId };
}

export function googleReviewsConfigured() {
  return config() !== null;
}

const safeUri = (value: unknown) =>
  typeof value === "string" && /^https:\/\/[^\s"'<>]+$/.test(value)
    ? value
    : null;

/** Returns null when the integration is not configured or Google cannot be reached. */
export async function googleReviews(
  language: Locale,
): Promise<GoogleReviews | null> {
  const settings = config();
  if (!settings) return null;
  try {
    const response = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(settings.placeId)}?languageCode=${language}`,
      {
        headers: {
          "X-Goog-Api-Key": settings.key,
          "X-Goog-FieldMask": fieldMask,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) {
      console.error("Google Places request failed", response.status);
      return null;
    }
    const place = (await response.json()) as PlaceDetails;
    const reviews = (place.reviews ?? [])
      .filter((review) => review.text?.text && review.authorAttribution)
      .map((review, index): GoogleReview => ({
        id: review.name ?? String(index),
        author: review.authorAttribution?.displayName?.trim() || "Google",
        authorUri: safeUri(review.authorAttribution?.uri),
        rating: Math.max(0, Math.min(5, Math.round(review.rating ?? 0))),
        text: review.text?.text ?? "",
        translated: Boolean(
          review.originalText?.languageCode &&
          review.text?.languageCode &&
          review.originalText.languageCode !== review.text.languageCode,
        ),
        publishTime: review.publishTime ?? null,
        relativeTime: review.relativePublishTimeDescription ?? "",
        uri: safeUri(review.googleMapsUri),
      }));
    const mapsUri =
      safeUri(place.googleMapsUri) ??
      `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(settings.placeId)}`;
    return {
      rating: typeof place.rating === "number" ? place.rating : null,
      count: place.userRatingCount ?? 0,
      mapsUri,
      writeReviewUri: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(settings.placeId)}`,
      reviews,
    };
  } catch (error) {
    console.error("Google Places request failed", error);
    return null;
  }
}
