// Law changes that are already enacted, keyed by the date they start. Each build applies every change whose date
// has arrived, so a page never needs a hand edit on the day; it only needs a build on or after that date.
// `set` replaces whole fields. `replace` swaps exact phrases inside a longer text field and fails the build if the
// phrase is gone, so a research edit can't silently disable a change. Sources are in each state's `sources` list.

export interface DatedChange {
  abbr: string;
  effective: string; // ISO date
  set?: Record<string, string | number>;
  replace?: Record<string, [from: string, to: string][]>;
}

export const datedChanges: DatedChange[] = [
  {
    abbr: "GA",
    effective: "2027-01-01",
    set: {
      limit_individual: 25000,
      limit_business: 25000,
      recent_changes:
        "HB 999 (2026, Act 707) raised the magistrate court limit from $15,000 to $25,000 for cases filed on or after January 1, 2027. It also rewrote the filing-fee statute (O.C.G.A. § 15-10-80) effective July 1, 2026.",
    },
    replace: { limit_notes: [["does not exceed $15,000", "does not exceed $25,000, for cases filed on or after January 1, 2027"]] },
  },
  {
    abbr: "WI",
    effective: "2027-01-01",
    set: {
      limit_individual: 15000,
      limit_business: 15000,
      recent_changes:
        "2025 Wis. Act 105 raised the general limit and the replevin limit from $10,000 to $15,000 on January 1, 2027. Injury and other tort claims stay at $5,000. The small claims filing fee rose from $94.50 to $124 on November 1, 2026.",
    },
    replace: { limit_notes: [["$10,000 (rising to $15,000 on January 1, 2027)", "$15,000 since January 1, 2027"]] },
  },
  {
    abbr: "SC",
    effective: "2027-01-01",
    set: {
      filing_fee_min: 105,
      filing_fee_max: 105,
      filing_fee_notes:
        "Uniform statewide: $65 summons/complaint fee (§ 8-21-1010(A)(6)) + $40 assessment (§ 22-3-340) = $105 since January 1, 2027 (it was $70). Service costs (sheriff/constable, process server, or certified mail) are extra and vary by county.",
      recent_changes:
        "2026 Act No. 155 (H.4813), effective January 1, 2027: the summons-and-complaint fee rose from $45 to $65 and the filing assessment from $25 to $40, so the total went from $70 to $105. The execution fee went from $10 to $20, and landlord-tenant proceedings from $20 to $40. The $7,500 limit did not change.",
    },
  },
  {
    abbr: "RI",
    effective: "2027-01-01",
    set: {
      filing_fee_min: 75,
      filing_fee_max: 75,
      filing_fee_notes:
        "Flat $75 since January 1, 2027 (§ 10-16-4), which includes the processing fee and technology surcharge that used to be added. 3.25% card fee if paying by credit card. Service by sheriff or constable is paid separately. Small claims execution fee $20.",
      recent_changes:
        "P.L. 2026, ch. 323, effective January 1, 2027: the cost to file went from $75.75 to a flat $75, and the counterclaim cap rose from $2,500 to $5,000. A defendant filing a compulsory counterclaim must waive appeal on it in writing. A defendant's appeal costs $75, and a plaintiff may appeal a counterclaim ruling for $75. The $5,000 limit dates from July 3, 2021.",
    },
    replace: {
      limit_notes: [["Counterclaims are capped at $2,500", "Counterclaims are capped at $5,000"]],
      appeal: [["Plaintiff gives up the right to appeal by filing a written waiver with the claim (§ 10-16-4(b)).", "Plaintiff gives up the right to appeal by filing a written waiver with the claim (§ 10-16-4(b)), but may appeal a ruling on a counterclaim ($75)."]],
    },
  },
];

/** Build date in US Eastern time, where the first of these courts open. FC_TODAY=YYYY-MM-DD previews another day. */
export const buildDate: string =
  (typeof process !== "undefined" && process.env.FC_TODAY) ||
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export const inEffect = (iso: string) => iso <= buildDate;

export function applyDated<T extends { abbr: string }>(row: T, changes: DatedChange[] = datedChanges): T {
  const out = { ...row } as Record<string, unknown>;
  for (const c of changes) {
    if (c.abbr !== row.abbr) continue;
    for (const [field, pairs] of Object.entries(c.replace ?? {})) {
      let text = String(out[field] ?? "");
      for (const [from, to] of pairs) {
        if (!text.includes(from)) throw new Error(`dated-changes: ${c.abbr}.${field} no longer contains "${from}"`);
        text = text.replaceAll(from, to);
      }
      if (inEffect(c.effective)) out[field] = text;
    }
    if (inEffect(c.effective)) Object.assign(out, c.set);
  }
  return out as T;
}
