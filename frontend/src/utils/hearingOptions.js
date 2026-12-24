export const HEARING_PURPOSE_OPTIONS = [
  { value: "mention", label: "Mention" },
  {
    value: "case_management",
    label: "Case management / court directions",
  },
  {
    value: "pre_trial_conference",
    label: "Pre-trial conference",
  },
  {
    value: "hearing_of_motion",
    label: "Hearing of motion / application",
  },
  {
    value: "preliminary_objection",
    label: "Hearing of preliminary objection",
  },
  { value: "bail_application", label: "Bail application" },
  { value: "arraignment", label: "Arraignment / plea taking" },
  { value: "trial", label: "Trial / taking of evidence" },
  { value: "hearing", label: "General hearing" },
  { value: "examination_in_chief", label: "Examination-in-chief" },
  { value: "cross_examination", label: "Cross-examination" },
  { value: "re_examination", label: "Re-examination" },
  {
    value: "address",
    label: "Adoption of final written addresses",
  },
  { value: "ruling", label: "Ruling" },
  { value: "judgment", label: "Judgment" },
  { value: "appeal", label: "Appeal" },
  { value: "settlement", label: "Settlement / ADR" },
];

export const HEARING_OUTCOME_OPTIONS = [
  { value: "adjourned", label: "Adjourned" },
  { value: "adjourned_sine_die", label: "Adjourned sine die" },
  { value: "part_heard", label: "Part-heard; further evidence" },
  { value: "no_sitting", label: "Court did not sit" },
  { value: "not_reached", label: "Matter not reached" },
  { value: "mention_only", label: "Mention only" },
  { value: "service_ordered", label: "Further service / proof of service ordered" },
  { value: "application_granted", label: "Application granted" },
  { value: "application_refused", label: "Application refused" },
  {
    value: "preliminary_objection_upheld",
    label: "Preliminary objection upheld",
  },
  {
    value: "preliminary_objection_overruled",
    label: "Preliminary objection overruled",
  },
  { value: "addresses_adopted", label: "Written addresses adopted" },
  { value: "ruling_reserved", label: "Ruling reserved" },
  { value: "ruling_delivered", label: "Ruling delivered" },
  { value: "judgment_reserved", label: "Judgment reserved" },
  { value: "judgment_delivered", label: "Judgment delivered" },
  { value: "settled", label: "Settled" },
  {
    value: "terms_of_settlement_adopted",
    label: "Terms of settlement adopted",
  },
  { value: "withdrawn", label: "Withdrawn / discontinued" },
  { value: "struck_out", label: "Struck out" },
  { value: "dismissed", label: "Dismissed" },
  { value: "decided", label: "Decided" },
  { value: "hearing_of_witness", label: "Witness heard" },
  { value: "cross_examination", label: "Cross-examination" },
  { value: "other", label: "Other" },
];

export const isAdjournedOutcome = (outcome) =>
  typeof outcome === "string" &&
  /\badjourn(?:ed|ment)?(?:\b|[_-])/i.test(outcome);
