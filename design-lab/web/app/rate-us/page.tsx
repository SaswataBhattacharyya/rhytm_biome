import { DemoStub } from '../../components/DemoStub';

export const metadata = { title: 'Rate us — Rhythm Biome' };

/** Rate us (`footer.rate_us`): general feedback entry. No feedback service is connected in this preview (Relay 12). */
export default function Page() {
  return (
    <DemoStub
      eyebrow="Feedback"
      title="Rate us"
      body="Tell us how Rhythm Biome is working for you. Product reviews are separate and come from eligible orders in your account."
      intent="Feedback isn’t connected yet, so nothing can be sent from this page. When it opens, you’ll rate your experience here and can leave without submitting."
    />
  );
}
