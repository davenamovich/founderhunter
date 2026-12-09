// Script: runHunterPipeline
// Autonomous discovery & pipeline progression run periodically or on demand
const mode = args?.mode || "cron";

if (mode === "clear") {
  await appKV.set("prospects_snapshot", []);
  const emptyMetrics = {
    discovered: 0,
    qualified: 0,
    pagesCreated: 0,
    emailsDrafted: 0,
    emailsSent: 0,
    dmsSent: 0,
    repliesReceived: 0,
    meetingsBooked: 0,
    customersAcquired: 0,
    conversionRate: "0.0%",
    updatedAt: Date.now()
  };
  await appKV.set("metrics_snapshot", emptyMetrics);
  await appKV.set("activity_snapshot", [{
    id: "act_" + Date.now().toString(36),
    type: "SYSTEM",
    message: "Pipeline cleared and reset to fresh state.",
    timestamp: new Date().toISOString()
  }]);
  return { ok: true, cleared: true, metrics: emptyMetrics };
}

let prospects: Prospect[] = await appKV.get<Prospect[]>("prospects_snapshot") || [];
let metrics = await appKV.get("metrics_snapshot") || {
  discovered: 0, qualified: 0, pagesCreated: 0, emailsDrafted: 0,
  emailsSent: 0, dmsSent: 0, repliesReceived: 0, meetingsBooked: 0,
  customersAcquired: 0, conversionRate: "0.0%", updatedAt: Date.now()
};
let activities = await appKV.get("activity_snapshot") || [];

// Update metrics based on current prospect states
metrics.discovered = prospects.length;
metrics.qualified = prospects.filter(p => (p.score || 0) >= 70).length;
metrics.pagesCreated = prospects.filter(p => p.pnrUrl || p.status === "PAGE_CREATED" || p.status === "READY_TO_SEND" || p.status === "CONTACTED" || p.status === "REPLIED" || p.status === "CONVERTED").length;
metrics.emailsDrafted = prospects.filter(p => p.outreach?.email).length;
metrics.emailsSent = prospects.filter(p => p.outreachStatus?.email === "SENT").length;
metrics.dmsSent = prospects.filter(p => p.outreachStatus?.xDm === "SENT" || p.outreachStatus?.linkedIn === "SENT").length;
metrics.repliesReceived = prospects.filter(p => p.status === "REPLIED" || p.status === "CONVERTED").length;
metrics.meetingsBooked = prospects.filter(p => p.status === "MEETING_BOOKED").length;
metrics.customersAcquired = prospects.filter(p => p.status === "CONVERTED").length;

const totalOutreach = metrics.emailsSent + metrics.dmsSent;
metrics.conversionRate = totalOutreach > 0 ? ((metrics.repliesReceived / totalOutreach) * 100).toFixed(1) + "%" : "0.0%";
metrics.updatedAt = Date.now();

await appKV.set("metrics_snapshot", metrics);

return {
  ok: true,
  count: prospects.length,
  metrics,
  activitiesCount: activities.length
};
