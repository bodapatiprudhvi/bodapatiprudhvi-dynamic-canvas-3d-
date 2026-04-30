import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setTasks, setLoading, upsertTask, removeTask, sortTasksByPriority, type Task, type TaskStatus } from "@/store/tasksSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Plus, Trash2, LogOut, Clock, AlertTriangle, CheckCircle2, Circle, PlayCircle, Sparkles } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
});

const CATEGORIES = ["general", "work", "personal", "urgent", "study"];

function Dashboard() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAppSelector((s) => s.auth);
  const { items, loading } = useAppSelector((s) => s.tasks);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");
  const [, setTick] = useState(0);

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [user, authLoading, navigate]);

  // Recompute priorities every 30s (no manual refresh)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  // Initial load + realtime subscription
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    dispatch(setLoading(true));
    supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) toast.error(error.message);
        else dispatch(setTasks((data || []) as Task[]));
      });

    const channel = supabase
      .channel(`tasks:${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `user_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            dispatch(removeTask((payload.old as { id: string }).id));
          } else {
            dispatch(upsertTask(payload.new as Task));
          }
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user, dispatch]);

  const sorted = useMemo(() => sortTasksByPriority(items), [items]);
  const visible = sorted.filter((t) => filter === "all" || t.status === filter);

  const stats = useMemo(() => {
    const overdue = sorted.filter((t) => t.status !== "completed" && new Date(t.deadline).getTime() < Date.now()).length;
    const high = sorted.filter((t) => t.status !== "completed" && t.priority_score >= 700).length;
    const done = sorted.filter((t) => t.status === "completed").length;
    return { overdue, high, done, total: sorted.length };
  }, [sorted]);

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  if (authLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>;
  }

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border/50 glass sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
            <div className="h-7 w-7 rounded-lg bg-gradient-hero shadow-glow" />
            Nebula
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden md:inline">{user.email}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-1" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 md:py-12">
        {/* Title row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-bold">
              Your <span className="text-gradient">workspace</span>
            </h1>
            <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Live updates · auto-prioritized · {stats.total} task{stats.total === 1 ? "" : "s"}
            </p>
          </div>
          <NewTaskDialog />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <StatCard icon={AlertTriangle} label="Overdue" value={stats.overdue} accent="destructive" />
          <StatCard icon={Clock} label="High priority" value={stats.high} accent="warning" />
          <StatCard icon={CheckCircle2} label="Completed" value={stats.done} accent="success" />
          <StatCard icon={Circle} label="Total" value={stats.total} accent="primary" />
        </div>

        {/* Filters */}
        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)} className="mb-6">
          <TabsList className="bg-secondary/50">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="in_progress">In progress</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Task list */}
        {loading ? (
          <div className="text-center py-16 text-muted-foreground">Loading tasks…</div>
        ) : visible.length === 0 ? (
          <div className="text-center py-16 glass rounded-2xl">
            <Sparkles className="h-10 w-10 text-accent mx-auto mb-3" />
            <p className="text-muted-foreground">No tasks here yet. Create one to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function StatCard({ icon: Icon, label, value, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; accent: "destructive" | "warning" | "success" | "primary" }) {
  const colorMap = {
    destructive: "text-destructive",
    warning: "text-warning",
    success: "text-success",
    primary: "text-primary",
  } as const;
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted-foreground uppercase tracking-wide">{label}</span>
        <Icon className={`h-4 w-4 ${colorMap[accent]}`} />
      </div>
      <div className="text-2xl font-bold font-display">{value}</div>
    </div>
  );
}

function TaskCard({ task }: { task: Task }) {
  const isOverdue = task.status !== "completed" && new Date(task.deadline).getTime() < Date.now();
  const isHigh = task.priority_score >= 700 && task.status !== "completed";

  async function updateStatus(status: TaskStatus) {
    const { error } = await supabase.from("tasks").update({ status }).eq("id", task.id);
    if (error) toast.error(error.message);
  }
  async function del() {
    const { error } = await supabase.from("tasks").delete().eq("id", task.id);
    if (error) toast.error(error.message);
    else toast.success("Task deleted");
  }

  const deadline = new Date(task.deadline);
  const hoursLeft = (deadline.getTime() - Date.now()) / 36e5;
  const deadlineLabel = isOverdue
    ? `Overdue by ${Math.abs(Math.round(hoursLeft))}h`
    : hoursLeft < 24
      ? `${Math.round(hoursLeft)}h left`
      : deadline.toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div
      className={`glass rounded-xl p-4 md:p-5 transition-smooth border ${
        isOverdue ? "border-destructive/50 shadow-[0_0_30px_-10px_oklch(0.65_0.24_25/0.5)]" : isHigh ? "border-warning/40" : "border-border/40"
      } ${task.status === "completed" ? "opacity-60" : ""}`}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={() => updateStatus(task.status === "completed" ? "pending" : "completed")}
          className="mt-0.5 shrink-0"
          aria-label="Toggle complete"
        >
          {task.status === "completed" ? (
            <CheckCircle2 className="h-5 w-5 text-success" />
          ) : task.status === "in_progress" ? (
            <PlayCircle className="h-5 w-5 text-accent" />
          ) : (
            <Circle className="h-5 w-5 text-muted-foreground" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h3 className={`font-semibold ${task.status === "completed" ? "line-through" : ""}`}>{task.title}</h3>
            <Badge variant="outline" className="text-xs">{task.category}</Badge>
            {isOverdue && <Badge className="bg-destructive text-destructive-foreground text-xs">Overdue</Badge>}
            {isHigh && !isOverdue && <Badge className="bg-warning text-background text-xs">High</Badge>}
          </div>
          {task.description && <p className="text-sm text-muted-foreground mb-2">{task.description}</p>}
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {deadlineLabel}</span>
            <span>· priority {task.priority_score}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Select value={task.status} onValueChange={(v) => updateStatus(v as TaskStatus)}>
            <SelectTrigger className="h-8 w-[140px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={del}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function NewTaskDialog() {
  const { user } = useAppSelector((s) => s.auth);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const { error } = await supabase.from("tasks").insert({
      user_id: user.id,
      title: String(fd.get("title")),
      description: String(fd.get("description") || ""),
      category: String(fd.get("category") || "general"),
      deadline: new Date(String(fd.get("deadline"))).toISOString(),
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Task created");
      setOpen(false);
    }
  }

  // Default deadline: 24h from now, formatted for datetime-local
  const defaultDeadline = new Date(Date.now() + 24 * 36e5).toISOString().slice(0, 16);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-gradient-hero text-primary-foreground font-semibold shadow-glow">
          <Plus className="h-4 w-4 mr-1" /> New task
        </Button>
      </DialogTrigger>
      <DialogContent className="glass border-border/60">
        <DialogHeader>
          <DialogTitle className="font-display">Create a task</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="t-title">Title</Label>
            <Input id="t-title" name="title" required placeholder="Ship the prototype" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-desc">Description</Label>
            <Textarea id="t-desc" name="description" rows={3} placeholder="Optional details…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="t-cat">Category</Label>
              <Select name="category" defaultValue="general">
                <SelectTrigger id="t-cat"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-deadline">Deadline</Label>
              <Input id="t-deadline" name="deadline" type="datetime-local" required defaultValue={defaultDeadline} />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={busy} className="bg-gradient-hero text-primary-foreground font-semibold shadow-glow">
              {busy ? "Creating…" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
