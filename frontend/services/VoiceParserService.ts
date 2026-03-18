export type ParsedVoiceAnswers = {
  completed: string;
  blockers: string;
  time: string;
  next: string;
};

const keywords = {
  completed: ["किया", "kiya", "completed", "worked", "काम किया"],
  blockers: ["problem", "issue", "दिक्कत", "dikhat", "block", "रुकावट"],
  time: ["hour", "hours", "घंटे", "ghante", "hrs", "hr"],
  next: ["next", "tomorrow", "कल", "kal", "plan", "planning"],
};

export function parseVoiceToAnswers(text: string): ParsedVoiceAnswers {
  const result: Partial<ParsedVoiceAnswers> = {};
  const input = text.toLowerCase();

  // Completed
  if (keywords.completed.some((k) => input.includes(k))) {
    result.completed = text;
  }

  // Blockers
  if (input.includes("no problem") || input.includes("कोई दिक्कत नहीं")) {
    result.blockers = "None";
  } else if (keywords.blockers.some((k) => input.includes(k))) {
    result.blockers = text;
  }

  // Time (regex)
  const timeMatch = text.match(/(\d+)\s*(hour|hours|घंटे|hrs|hr)/i);
  if (timeMatch) {
    result.time = timeMatch[0];
  }

  // Next plan
  if (keywords.next.some((k) => input.includes(k))) {
    result.next = text;
  }

  return {
    completed: result.completed || "",
    blockers: result.blockers || "",
    time: result.time || "",
    next: result.next || "",
  };
}

