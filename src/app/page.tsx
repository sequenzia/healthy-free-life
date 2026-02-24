import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <main className="flex flex-col items-center gap-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-primary">
          Metabolic Reboot
        </h1>
        <p className="max-w-md text-lg text-muted-foreground">
          Your personalized wellness journey starts here. Track your health
          metrics, receive coaching insights, and access your course content.
        </p>
        <div className="mt-4 flex gap-4">
          <Button size="lg">Get Started</Button>
          <Button variant="outline" size="lg">
            Learn More
          </Button>
        </div>
      </main>
    </div>
  );
}
