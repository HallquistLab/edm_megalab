import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { currentEasternDate, formatSessionDate } from "../lib/dates";

// Keep the static homepage current between deployments, using Emory's date.
function refreshUpcomingMeetings() {
  const today = currentEasternDate();
  const cards = [...document.querySelectorAll<HTMLElement>("[data-home-session]")];
  const nextIndex = cards.findIndex((card) => (card.dataset.date ?? "") >= today);
  cards.forEach((card, index) => {
    card.hidden = index !== nextIndex;
  });
  document
    .querySelectorAll<HTMLElement>("[data-home-preview-session]")
    .forEach((row, index) => {
      row.hidden = nextIndex === -1 || index < nextIndex || index >= nextIndex + 3;
      row.classList.toggle("meeting-row-next", index === nextIndex);
      const label = row.querySelector<HTMLElement>(".next-meeting-label");
      if (label) label.hidden = index !== nextIndex;
    });
  const empty = document.querySelector<HTMLElement>("[data-home-no-upcoming]");
  if (empty) empty.hidden = nextIndex !== -1;
  const preview = document.querySelector<HTMLElement>("[data-home-preview]");
  if (preview) preview.hidden = nextIndex === -1;
}

refreshUpcomingMeetings();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshUpcomingMeetings();
});
window.setInterval(refreshUpcomingMeetings, 60_000);

type ActivePoll = {
  title: string;
  meeting_slot: string;
  closes_at: string;
  max_approvals: number;
};

const banner = document.querySelector<HTMLElement>("[data-home-poll]");
const pollName = document.querySelector<HTMLElement>("[data-home-poll-name]");
const pollMeta = document.querySelector<HTMLElement>("[data-home-poll-meta]");

function friendlyDeadline(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

async function showActivePoll() {
  if (!isSupabaseConfigured || !supabase || !banner) return;

  const { data, error } = await supabase
    .from("polls")
    .select("title,meeting_slot,closes_at,max_approvals")
    .eq("status", "open")
    .gt("closes_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return;

  const poll = data as ActivePoll;
  if (pollName) pollName.textContent = poll.title;
  if (pollMeta) {
    pollMeta.textContent = `Session date: ${formatSessionDate(poll.meeting_slot)} · Choose up to ${poll.max_approvals} · Closes ${friendlyDeadline(poll.closes_at)}`;
  }
  banner.hidden = false;
}

void showActivePoll();
