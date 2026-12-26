import type { CSSProperties } from "react";
import type { ServicePhoto } from "./service-photos";
import { Btn } from "./ui";
import "./service-photo-hero.css";

/** Hero of every /services/[slug] page: one photo fills the first screen, the service name set large on it. */
export default function ServicePhotoHero({
  title,
  accent,
  lead,
  cta,
  photo,
}: {
  title: string;
  accent?: string;
  lead: string;
  cta: string;
  photo?: ServicePhoto;
}) {
  const long = `${title} ${accent ?? ""}`.length >= 28;
  return (
    <section className="photo-hero">
      {photo && (
        <picture>
          {photo.phoneSrc && <source media="(max-width: 900px)" srcSet={photo.phoneSrc} />}
          <img
            src={photo.src}
            alt={photo.alt}
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className={`photo-hero-img${photo.side ? " photo-hero-img--side" : ""}`}
            style={{ "--at": photo.at, "--phone-at": photo.phoneAt } as CSSProperties}
          />
        </picture>
      )}
      <div className="photo-hero-copy">
        <h1 data-cms-entry="title" className={`photo-hero-title${long ? " photo-hero-title--long" : ""}`}>
          {title}
          {accent && <> <span>{accent}</span></>}
        </h1>
        <div className="photo-hero-row">
          <p data-cms-entry="summary">{lead}</p>
          <Btn href="/contact" className="w-fit">{cta}</Btn>
        </div>
      </div>
    </section>
  );
}
