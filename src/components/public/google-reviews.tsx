import { ExternalLink, PenLine, Star } from "lucide-react";
import { googleReviews } from "@/server/public-platform/google-reviews";
import { translator, type Locale } from "@/lib/platform-i18n";
import "./google-reviews.css";

function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span className="gr-stars" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={16}
          aria-hidden="true"
          className={value >= n - 0.25 ? "is-on" : undefined}
        />
      ))}
    </span>
  );
}

/** Rating and recent reviews from Google. Renders nothing until the integration is configured. */
export async function GoogleReviewsSection({ language }: { language: Locale }) {
  const data = await googleReviews(language);
  if (!data) return null;
  const t = translator(language),
    outOf = t("ratingOutOf"),
    format = new Intl.DateTimeFormat(language === "ka" ? "ka-GE" : language, {
      dateStyle: "medium",
    });
  return (
    <section
      className="doc-card google-reviews"
      aria-labelledby="google-reviews-title"
    >
      <header className="gr-head">
        <div>
          <span className="gr-eyebrow">{t("googleReviews")}</span>
          <h2 id="google-reviews-title">{t("reviewsHeading")}</h2>
          {data.rating !== null && (
            <p className="gr-summary">
              <strong>{data.rating.toFixed(1)}</strong>
              <Stars
                value={data.rating}
                label={`${data.rating.toFixed(1)} ${outOf}`}
              />
              <span>
                {data.count.toLocaleString(language)} {t("reviewsCount")}
              </span>
            </p>
          )}
        </div>
        <div className="gr-actions">
          <a
            className="ghost"
            href={data.mapsUri}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("allReviews")}
            <ExternalLink size={15} aria-hidden="true" />
          </a>
          <a
            className="primary"
            href={data.writeReviewUri}
            target="_blank"
            rel="noopener noreferrer"
          >
            <PenLine size={15} aria-hidden="true" />
            {t("leaveReview")}
          </a>
        </div>
      </header>
      {data.reviews.length > 0 && (
        <ul className="gr-list">
          {data.reviews.map((review) => (
            <li key={review.id}>
              <article className="gr-card">
                <header>
                  <span className="gr-avatar" aria-hidden="true">
                    {review.author.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    {review.authorUri ? (
                      <a
                        href={review.authorUri}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {review.author}
                      </a>
                    ) : (
                      <strong>{review.author}</strong>
                    )}
                    <Stars
                      value={review.rating}
                      label={`${review.rating} ${outOf}`}
                    />
                  </div>
                </header>
                <p>{review.text}</p>
                <footer>
                  {review.publishTime ? (
                    <time
                      dateTime={review.publishTime}
                      title={review.relativeTime || undefined}
                    >
                      {format.format(new Date(review.publishTime))}
                    </time>
                  ) : (
                    <span>{review.relativeTime}</span>
                  )}
                  {review.translated && (
                    <small>{t("translatedByGoogle")}</small>
                  )}
                </footer>
              </article>
            </li>
          ))}
        </ul>
      )}
      <p className="gr-attribution">
        <span translate="no">Google Maps</span>
      </p>
    </section>
  );
}
