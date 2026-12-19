import { useRef } from "react";
import { sendGaEvent } from "../lib/ga4";
import "./ExplainerVideo.css";

type ExplainerVideoProps = {
  slug: string;
  heading?: string;
};

export default function ExplainerVideo({ slug, heading = "See how it works (45 sec)" }: ExplainerVideoProps) {
  const started = useRef(false);
  const base = `/videos/${slug}`;

  return (
    <figure className="explainer-video" data-explainer={slug}>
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
          onPlay={() => {
            if (started.current) return;
            started.current = true;
            sendGaEvent("video_play", { page_slug: slug });
          }}
        >
          <source src={`${base}/video.mp4`} type="video/mp4" />
          <track kind="captions" srcLang="en" label="English" src={`${base}/captions.vtt`} />
        </video>
      </div>
    </figure>
  );
}
