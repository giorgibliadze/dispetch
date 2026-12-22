import Image from "next/image";
import { ownPublicProfile } from "@/server/public-platform/profile";
import { publicCategories } from "@/server/public-platform/catalog";
import { Panel, ApiForm, choices, date } from "@/components/platform/server-ui";
import { availabilityValues } from "@/schemas/public-platform";
import { translator, type Locale } from "@/lib/platform-i18n";
import { PublicProfileEditor } from "./profile-editor";
import { PhotoUpload } from "./photo-upload";
export async function OwnPublicProfile({ language }: { language: Locale }) {
  const [profile, categories] = await Promise.all([
      ownPublicProfile(),
      publicCategories(),
    ]),
    t = translator(language);
  return (
    <>
      <Panel title={t("availability")}>
        <ApiForm
          endpoint="/api/driver/availability"
          method="PATCH"
          language={language}
          fields={[
            {
              name: "availability",
              value: profile.availability,
              options: choices(availabilityValues, language),
            },
          ]}
        />
      </Panel>
      <Panel title={t("publicDriverProfile")}>
        <p>
          {t("reviewStatus")}: {t(profile.publicReviewStatus)}
        </p>
        {profile.publicReviewedAt && (
          <p>
            {t("reviewedAt")}: {date(profile.publicReviewedAt, language)}
          </p>
        )}
        <PublicProfileEditor
          profile={profile}
          categories={categories}
          language={language}
        />
      </Panel>
      <Panel title={t("photos")}>
        <div className="suite-photos">
          {profile.photos.map((photo) => (
            <div key={photo.id} className="suite-photo">
              <h3>{t(photo.kind)}</h3>
              <Image
                src={`/api/media/${photo.imageId}`}
                width={600}
                height={400}
                unoptimized
                alt={t(photo.kind)}
              />
              <ApiForm
                endpoint={`/api/driver/photos/${photo.id}`}
                method="PATCH"
                language={language}
                label="hidePhoto"
                confirmation
                hidden={{ confirmed: true }}
              />
            </div>
          ))}
        </div>
        <PhotoUpload
          endpoint="/api/driver/photos"
          language={language}
          kind="PROFILE"
        />
        <PhotoUpload
          endpoint="/api/driver/photos"
          language={language}
          kind="TRANSPORTER"
        />
      </Panel>
    </>
  );
}
