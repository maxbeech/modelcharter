import { GuidePage, guideMetadata } from "@/components/review/GuidePage";
import { getGuide } from "@/lib/review/guides";

// Static guide with the free checker embedded. Content: lib/review/guides.ts.
export const revalidate = 604800;

const guide = getGuide("business-associate-agreement")!;
export const metadata = guideMetadata(guide);

export default function Page() {
  return <GuidePage guide={guide} />;
}
