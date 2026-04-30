import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ThreeHero } from "@/components/ThreeHero";
import { Button } from "@/components/ui/button";
import { useAppSelector } from "@/store/hooks";
import { Sparkles, Zap, Activity, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { user, loading } = useAppSelector((s) => s.auth);
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* 3D background */}
      <div className="absolute inset-0">
        <ThreeHero />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/20 to-background pointer-events-none" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-12 py-6">
        <div className="flex items-center gap-2 font-display text-xl font-bold">
          <div className="h-8 w-8 rounded-lg bg-gradient-hero shadow-glow" />
          Nebula
        </div>
        <Link to="/auth">
          <Button variant="ghost" className="text-foreground hover:bg-white/5">
            Sign in
          </Button>
        </Link>
      </nav>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-5xl px-6 pt-16 md:pt-28 pb-32 text-center">
        <div className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-medium text-muted-foreground mb-8">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          Real-time, dynamically prioritized
        </div>
        <h1 className="font-display text-5xl md:text-7xl font-bold leading-[1.05] tracking-tight">
          Productivity that
          <br />
          <span className="text-gradient">moves with you</span>
        </h1>
        <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          A real-time task system that knows what's urgent — automatically. Smart prioritization, live updates, zero refresh.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/auth">
            <Button size="lg" className="bg-gradient-hero text-primary-foreground shadow-glow hover:opacity-90 h-12 px-8 text-base font-semibold">
              Get started <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Feature pills */}
        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { icon: Zap, title: "Smart priority", desc: "Tasks reorder themselves as deadlines approach." },
            { icon: Activity, title: "Real-time sync", desc: "Updates land in under a second across every device." },
            { icon: Sparkles, title: "Beautiful 3D", desc: "A workspace that feels alive, not static." },
          ].map((f) => (
            <div key={f.title} className="glass rounded-2xl p-6 text-left shadow-elegant">
              <f.icon className="h-6 w-6 text-accent mb-3" />
              <h3 className="font-semibold mb-1">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
