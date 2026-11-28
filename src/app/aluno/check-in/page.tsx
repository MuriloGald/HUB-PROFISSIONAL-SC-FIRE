import { CheckInFlow } from "@/components/features/turmas/check-in-flow";

export default async function CheckInPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;

  return (
    <div className="relative min-h-dvh bg-background flex items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top,rgba(251,146,60,0.16),transparent_60%)]">
      <CheckInFlow token={token ?? ""} />
    </div>
  );
}
