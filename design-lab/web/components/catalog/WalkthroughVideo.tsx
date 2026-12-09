import { WALKTHROUGHS } from '@rb-lab/shared';
import { EditorialIcon, type EditorialIconName } from '../EditorialIcon';

/**
 * The five video guide slots (shared with the app's How it works guide).
 * Relay 31: each slot has a stable anchor (`#guide-register`, with
 * `#guide-return` on the same slot) for the contextual links shown during kit
 * registration and sample return. Approved footage adds `video` with its
 * caption track; until then each slot shows its placeholder.
 */
type Video = { src: string; captions: string; poster?: string };
const VIDEOS: Partial<Record<(typeof WALKTHROUGHS)[number]['id'], Video>> = {};

export function WalkthroughVideos() {
  return (
    <section className="journey-section walkthrough" id="video-guides" aria-labelledby="walkthrough-title">
      <h2 id="walkthrough-title">Video guides</h2>
      <ul className="walkthrough-grid">
        {WALKTHROUGHS.map(({ id, title, icon, anchors }) => {
          const video = VIDEOS[id];
          return (
          <li key={id} id={`guide-${id}`}>
            {anchors.filter((a) => a !== id).map((a) => <span key={a} id={`guide-${a}`} className="walkthrough-anchor" aria-hidden="true" />)}
            <h3>{title}</h3>
            {video ? (
              <video className="walkthrough-frame" aria-label={title} controls preload="none" playsInline poster={video.poster}>
                <source src={video.src} />
                <track kind="captions" src={video.captions} srcLang="en" label="English" default />
              </video>
            ) : (
              <figure className="walkthrough-frame walkthrough-still">
                <EditorialIcon name={icon as EditorialIconName} />
                <figcaption>Video placeholder</figcaption>
              </figure>
            )}
          </li>
          );
        })}
      </ul>
    </section>
  );
}
