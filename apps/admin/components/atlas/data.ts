/** Copy deck and the sixteen workflows of the atlas. Every workflow has three plates: Capture, Orchestrate, Observe. */

export const BRAND = "LifeFlow AI";
export const ROLE = "Life admin, automated — Manila";
export const CITY = "Manila";
export const TIMEZONE = "Asia/Manila";
export const EMAIL = "bonjour@lifeflowai.studio";
export const ACCENT = "#F0421C";
export const INK = "#11100E";
export const PAPER = "#F3EFE6";

export type Template =
  | "bill" | "wordmark" | "letter" | "passbook" | "glow" | "calendar" | "rings" | "phone" | "ticket"
  | "stamp" | "cards" | "receipt" | "checklist" | "stripes" | "envelope" | "halftone" | "idcard" | "grid";

/** Plate names, used in captions and labels. */
export const PLATE_NAMES: Record<Template, string> = {
  bill: "The bill", wordmark: "Summary", letter: "Initial", passbook: "The record", glow: "Night reminder",
  calendar: "Due date", rings: "Countdown", phone: "Reminder", ticket: "Queue ticket", stamp: "Done stamp",
  cards: "The IDs", receipt: "Receipt", checklist: "Checklist", stripes: "Pattern", envelope: "Envelope",
  halftone: "Halftone study", idcard: "ID card", grid: "Trace",
};

/** The three stages of every workflow, in the order of its plates. */
export const STAGES = ["Capture", "Orchestrate", "Observe"] as const;

export type Workflow = {
  n: number; // 1..16
  title: string;
  area: string; // discipline
  kind: string; // the document it starts from
  cadence: string;
  source: string;
  steps: string[];
  colors: { g: string; k: string; p: string; s: string };
  plates: [Template, Template, Template];
  lede: string;
};

const A = ACCENT;
const w = (n: number, title: string, area: string, kind: string, cadence: string, source: string, steps: string, c: string, plates: string, lede: string): Workflow => {
  const [g, k, p, s] = c.split(" ").map((v) => (v === "A" ? A : v));
  return { n, title, area, kind, cadence, source, steps: steps.split(", "), colors: { g, k, p, s }, plates: plates.split(" ") as Workflow["plates"], lede };
};

export const WORKFLOWS: Workflow[] = [
  w(1, "Electricity Bill", "Household", "Utility bill", "Monthly", "Photo of the paper bill", "Read amount, Confirm due date, Remind 3 days before", "#E4D6C2 #11100E A #C8B595", "bill checklist phone",
    "The bill arrives folded under the door. One photo, and LifeFlow reads the amount and the due date, asks you to confirm both, then reminds you three days before the cut-off."),
  w(2, "Passport Renewal", "Government", "Passport data page", "Every 10 years", "Expiry date on the passport", "Read expiry, Book appointment, List requirements", "#1B2A6B #0C1233 #9CC4E4 #E9E2D0", "passbook calendar ticket",
    "Passports expire quietly. LifeFlow notes the date from a photo of the data page and starts reminding nine months ahead, while appointment slots are still open."),
  w(3, "PhilHealth Premium", "Freelance", "Monthly premium", "Monthly", "Member data record", "Track due date, Log payment, File receipt", "#11100E #F3EFE6 #F2C230 A", "receipt rings stamp",
    "For freelancers nobody deducts it for you. A monthly task, a receipt filed against it, and a history that shows which months are covered and which are not."),
  w(4, "School Tuition", "Family", "Statement of account", "Quarterly", "Statement from the registrar", "Split installments, Remind each term, File receipts", "#D9A21B #2A1B0A #F3EFE6 #B5541D", "envelope cards stamp",
    "One statement of account, four installments. Each becomes its own task with its own reminder, so the second term never surprises the family budget."),
  w(5, "Income Tax Return", "Freelance", "BIR Form 1701", "Yearly · April", "Last year's return", "Gather receipts, Review totals, File before the deadline", "#F3EFE6 #11100E A #1E4D3A", "receipt checklist grid",
    "Every receipt photographed during the year lands in one folder. By March the checklist is already half done, and nothing is filed without your review."),
  w(6, "Vehicle Registration", "Vehicle", "OR / CR", "Yearly", "Last digit of the plate", "Work out the month, Book emission test, Renew", "A #11100E #F3EFE6 #6E1423", "idcard rings ticket",
    "Registration month follows the last digit of the plate. LifeFlow works it out, plans the emission test for the week before, and keeps the OR/CR photo at hand."),
  w(7, "Apartment Rent", "Household", "Lease contract", "Monthly", "The signed lease", "Read terms, Schedule rent, Flag the renewal", "#F2B8B0 #3B1F1A #1E4D3A #F3EFE6", "envelope stripes phone",
    "The lease is read once: rent, due day, renewal notice. After that it is a monthly reminder and one flag, sixty days before the contract ends."),
  w(8, "Maintenance Medicine", "Health", "Prescription", "Every 30 days", "The doctor's prescription", "Read dosage, Count refills, Remind before the last strip", "#15171C #F3EFE6 #B9A8E0 #8C1D33", "letter checklist glow",
    "A prescription becomes a refill rhythm. The reminder comes a week before the last strip, early enough to see the doctor if a new one is needed."),
  w(9, "SSS Salary Loan", "Finance", "Loan disclosure", "Monthly", "Disclosure statement", "Read schedule, Track balance, Remind each amortization", "#1E4D3A #0B1F17 #F2C230 #F3EFE6", "bill stripes grid",
    "Twenty-four amortizations, one schedule. Each payment ticks a row, and the balance you see is the one you have actually paid, never an estimate."),
  w(10, "Pag-IBIG Savings", "Finance", "Contribution record", "Monthly", "Member's data form", "Log contributions, Find the gaps, Keep the ledger", "#F3EFE6 #11100E #1F3FD8 #C9C2B2", "passbook letter grid",
    "Contributions add up quietly for decades. LifeFlow keeps the months in one ledger and points out the gaps before a housing loan application asks about them."),
  w(11, "Child Immunization", "Health", "Vaccine card", "By schedule", "A page of the baby book", "Read schedule, Book visits, Record each dose", "#C9D3D6 #1A2226 #F3EFE6 #5A7A8A", "halftone calendar stamp",
    "The baby book has a table of doses and ages. Photographed once, it becomes a calendar of health-centre visits, each one marked when it is done."),
  w(12, "Credit Card", "Finance", "Monthly statement", "Monthly", "The e-mailed statement", "Read minimum due, Remind, Confirm paid", "#F2C230 #11100E A #F3EFE6", "bill rings cards",
    "Statement date, due date, minimum. Forward the e-mail, confirm the numbers, and the reminder arrives with the amount already written in."),
  w(13, "NBI Clearance", "Government", "Clearance certificate", "Yearly", "The old clearance", "Read validity, Book online, Bring two IDs", "#9CC4E4 #10233A #F3EFE6 #1F3FD8", "idcard checklist ticket",
    "Jobs and visas ask for a clearance less than a year old. LifeFlow plans the renewal before the next application, not the night before it."),
  w(14, "Business Permit", "Work", "Mayor's permit", "Yearly · January", "Last year's permit", "Gather papers, Renew in January, File the new permit", "#1F3FD8 #0A1550 #F3EFE6 #9CC4E4", "envelope stripes stamp",
    "Every January the queue at city hall gets longer. The checklist of barangay clearance, tax receipts and forms is ready in December."),
  w(15, "Internet Plan", "Household", "Postpaid plan", "Monthly", "The billing e-mail", "Read due date, Remind, Track the lock-in", "#B9A8E0 #1D1338 #11100E #F3EFE6", "phone halftone wordmark",
    "A monthly bill and a lock-in period nobody remembers. Both are read from the first statement; the second gets a reminder on the day switching becomes free."),
  w(16, "Home Insurance", "Family", "Policy schedule", "Yearly", "The policy schedule", "Read coverage, Remind premium, Keep the policy", "#A9B8A0 #1C2A1E #F3EFE6 #1E4D3A", "passbook halftone wordmark",
    "A policy is forty pages and one date that matters. LifeFlow keeps the forty pages and makes sure the date is never missed."),
];

export const pad = (n: number) => String(n).padStart(2, "0");

export const PRACTICE = [
  { count: "(01)", name: "Capture", text: "Photos, PDFs and forwarded e-mails become structured records: amounts, dates, names, with the source kept beside them.", services: ["Photo", "PDF", "E-mail forward", "Manual entry"], strip: 0 },
  { count: "(02)", name: "Review", text: "Every inferred date and amount waits for your confirmation, with its uncertainty explained plainly. Nothing is assumed.", services: ["Confidence", "Source", "Edit", "Approve"], strip: 4 },
  { count: "(03)", name: "Remind", text: "Persistent reminders at the right distance from the deadline, in your timezone and your language.", services: ["Push", "E-mail", "English", "Filipino"], strip: 2 },
  { count: "(04)", name: "Trace", text: "A history of what actually happened: sent, delivered, done, or not. Never a false success.", services: ["Activity log", "Receipts", "Audit trail", "Export"], strip: 10 },
];

/** An illustrated history: the trace a week of LifeFlow leaves. Not live data. */
export const TRACE = [
  { when: "08:00", event: "Reminder sent", status: "Delivery receipt recorded", project: 0 },
  { when: "07:42", event: "Due date confirmed", status: "Reviewed by you", project: 3 },
  { when: "Tue", event: "Document read", status: "2 fields need review", project: 4 },
  { when: "Mon", event: "Task completed", status: "Marked done by you", project: 7 },
  { when: "Sun", event: "Reminder not delivered", status: "Device offline · sent by e-mail", project: 14 },
  { when: "Sat", event: "Workflow paused", status: "Waiting for a new document", project: 12 },
];

export const DOCUMENTS = ["Electricity", "Water", "Tuition", "Rent", "PhilHealth", "SSS", "Pag-IBIG", "Prescriptions"];
