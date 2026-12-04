import { EditorialIcon, type EditorialIconName } from '../EditorialIcon';

type Walkthrough = {
  title: string;
  icon: EditorialIconName;
  video?: { src: string; captions: string; poster?: string };
};

const WALKTHROUGHS: readonly Walkthrough[] = [
  { title: 'Choose your persona', icon: 'person' },
  { title: 'Order a kit', icon: 'restore' },
  { title: 'Register and use your kit', icon: 'test' },
  { title: 'Log a check-in', icon: 'engage' },
  { title: 'Find your next test', icon: 'retest' },
];

export function WalkthroughVideos() {
  return (
    <section className="journey-section walkthrough" aria-labelledby="walkthrough-title">
      <h2 id="walkthrough-title">Video guides</h2>
      <ul className="walkthrough-grid">
        {WALKTHROUGHS.map(({ title, icon, video }) => (
          <li key={title}>
            <h3>{title}</h3>
            {video ? (
              <video className="walkthrough-frame" aria-label={title} controls preload="none" playsInline poster={video.poster}>
                <source src={video.src} />
                <track kind="captions" src={video.captions} srcLang="en" label="English" default />
              </video>
            ) : (
              <figure className="walkthrough-frame walkthrough-still">
                <EditorialIcon name={icon} />
                <figcaption>Video placeholder</figcaption>
              </figure>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
