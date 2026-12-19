import { useEffect, useRef } from "react";
import { attachExplainerPlayer } from "../../public/videos/explainer-player.js";
import "./ExplainerVideo.css";

type ExplainerVideoProps = {
  slug: string;
  heading?: string;
};

export default function ExplainerVideo({ slug, heading = "See how it works (45 sec)" }: ExplainerVideoProps) {
  const figureRef = useRef<HTMLElement>(null);
  const base = `/videos/${slug}`;

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    return attachExplainerPlayer(figure);
  }, [slug]);

  return (
    <figure className="explainer-video" data-explainer={slug} ref={figureRef}>
      <figcaption className="explainer-video-heading">{heading}</figcaption>
      <div className="explainer-video-frame">
        <video
          controls
          playsInline
          preload="none"
          poster={`${base}/poster.jpg`}
          width={1920}
          height={1080}
          aria-label={heading}
        >
          <source src={`${base}/video.mp4`} type="video/mp4" />
          <track kind="captions" srcLang="en" label="English" src={`${base}/captions.vtt`} />
        </video>
        <button type="button" className="explainer-sound" data-explainer-sound>
          Tap for sound
        </button>
      </div>
    </figure>
  );
}
