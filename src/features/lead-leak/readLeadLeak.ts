export type LeadLeakAnswers = {
  source: string;
  responseTime: string;
  owner: string;
  followUps: string;
  conversion: string;
};

export type LeadLeakRead = {
  headline: string;
  leak: string;
  summary: string;
  suggestions: string[];
};

const FEW_FOLLOW_UPS = new Set(["None", "One"]);
const STEADY_FOLLOW_UPS = new Set(["Two or three", "Four or more"]);
const FAST_RESPONSE = new Set(["Under 5 minutes", "Within 1 hour"]);

function ownerNote(owner: string): string {
  const name = owner.trim();
  return name
    ? `Name ${name} as the person who owns the next reply so an inquiry does not sit between people.`
    : "Name one person who owns the next reply so an inquiry does not sit between people.";
}

function conversionNote(conversion: string): string {
  const goal = conversion.trim();
  return goal
    ? `Ask for “${goal}” in the first or second message, instead of waiting for the other person to suggest it.`
    : "Decide what counts as a successful next step, and ask for that in the first or second message.";
}

export function readLeadLeak(answers: LeadLeakAnswers): LeadLeakRead {
  const nextDay = answers.responseTime === "Next day or later";
  const few = FEW_FOLLOW_UPS.has(answers.followUps);
  const inconsistent = answers.followUps === "No consistent process";
  const varies = answers.responseTime === "It varies";
  const sameDay = answers.responseTime === "Same business day";
  const fast = FAST_RESPONSE.has(answers.responseTime);
  const steady = STEADY_FOLLOW_UPS.has(answers.followUps);

  let leak: string;
  let suggestions: string[];

  if (nextDay || few) {
    leak = "follow-up speed and persistence";
    suggestions = [
      nextDay
        ? "Reply the same day, even if the first note only confirms you received the inquiry and says when you will follow up."
        : "A fast first reply still needs a second and third touch. One note is easy to miss.",
      few
        ? "Plan at least two or three follow-ups before you stop."
        : "Shorten the wait before the first reply. A next-day response is where a lot of inquiries go quiet.",
      ownerNote(answers.owner),
    ];
  } else if (varies || inconsistent || sameDay) {
    leak = inconsistent || varies ? "an inconsistent follow-up rhythm" : "the gap between a same-day reply and a clear next step";
    suggestions = [
      sameDay
        ? "Same-day is a workable start. A shorter first reply, when you can send one, keeps the conversation from cooling off."
        : "Pick a response window you can keep, and save a short first reply so it still goes out on a busy day.",
      inconsistent || varies
        ? "Replace a case-by-case habit with a simple sequence: first reply, one check-in, and one last note."
        : conversionNote(answers.conversion),
      ownerNote(answers.owner),
    ];
  } else if (fast && steady) {
    leak = "the handoff from a fast reply to a booked next step";
    suggestions = [
      "The first reply and the number of follow-ups are already in a healthy range. The next place to look is whether those messages ask for a clear next step.",
      conversionNote(answers.conversion),
      "Keep a simple list of open inquiries so a fast reply is followed by the later touches you already planned.",
    ];
  } else {
    leak = "follow-up consistency";
    suggestions = [
      "Reply to new inquiries the same day.",
      "Use a short, repeatable follow-up sequence instead of deciding from scratch each time.",
      ownerNote(answers.owner),
    ];
  }

  const source = answers.source.trim();
  const sourceNote = source ? ` Most new inquiries come from ${source}.` : "";

  return {
    headline: "Here's where your leads are slipping:",
    leak,
    summary: `From these answers, the biggest leak is ${leak}.${sourceNote} This is a practical read of what you told us, not a count of lost leads.`,
    suggestions: suggestions.slice(0, 3),
  };
}

export function formatLeadLeakSummary(answers: LeadLeakAnswers, read: LeadLeakRead): string {
  return [
    read.summary,
    ...read.suggestions.map((item, index) => `${index + 1}. ${item}`),
    `Source: ${answers.source || "not given"}`,
    `Response time: ${answers.responseTime || "not given"}`,
    `Follow-up owner: ${answers.owner || "not given"}`,
    `Follow-ups: ${answers.followUps || "not given"}`,
    `Successful conversion: ${answers.conversion || "not given"}`,
  ].join("\n");
}
