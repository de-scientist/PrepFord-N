import type { NclexPathwayId } from "@/lib/frontend-data/types";

export interface DailyClinicalQuestion {
  id: string;
  pathway: NclexPathwayId;
  clientNeedCode: string;
  subjectLabel: string;
  stem: string;
  options: { id: string; label: string; text: string }[];
  correctOptionId: string;
  rationale: string;
  clinicalTakeaway: string;
}

const RN_DAILY_QUESTIONS: DailyClinicalQuestion[] = [
  {
    id: "qotd-rn-cardio-01",
    pathway: "NCLEX_RN",
    clientNeedCode: "PHYS_ADAPT",
    subjectLabel: "Medical-Surgical · Cardiovascular",
    stem: "A client with acute decompensated heart failure develops pink, frothy sputum, bibasilar crackles, and an SpO2 of 86% on room air. Which nursing action should the RN take FIRST?",
    options: [
      { id: "a", label: "A", text: "Obtain a 12-lead electrocardiogram and draw serum troponin." },
      { id: "b", label: "B", text: "Place the client in High-Fowler position with legs dependent and apply supplemental oxygen." },
      { id: "c", label: "C", text: "Administer oral digoxin 0.25 mg after checking the apical pulse." },
      { id: "d", label: "D", text: "Initiate a 500 mL 0.9% sodium chloride IV bolus." },
    ],
    correctOptionId: "b",
    rationale:
      "Pink, frothy sputum and severe hypoxemia indicate acute pulmonary edema. Placing the client upright with legs dependent reduces venous return (preload) while supplemental oxygen immediately addresses alveolar hypoxia.",
    clinicalTakeaway:
      "In acute pulmonary edema, prioritize airway/oxygenation and preload reduction (High-Fowler position + O2) before diagnostics or oral medications.",
  },
  {
    id: "qotd-rn-pharm-02",
    pathway: "NCLEX_RN",
    clientNeedCode: "PHARM",
    subjectLabel: "Pharmacology · Electrolytes",
    stem: "A client receiving IV furosemide for fluid overload has a serum potassium of 2.9 mEq/L and reports muscle weakness. Which prescribed order should the RN question?",
    options: [
      { id: "a", label: "A", text: "Administer potassium chloride 20 mEq IV in 100 mL over 1 hour." },
      { id: "b", label: "B", text: "Place the client on continuous cardiac telemetry." },
      { id: "c", label: "C", text: "Administer digoxin 0.25 mg IV push now." },
      { id: "d", label: "D", text: "Recheck basic metabolic panel in 4 hours." },
    ],
    correctOptionId: "c",
    rationale:
      "Hypokalemia (K+ < 3.5 mEq/L) markedly increases myocardial sensitivity to digoxin and precipitates life-threatening ventricular dysrhythmias. The RN must hold digoxin and clarify the order.",
    clinicalTakeaway:
      "Always verify serum potassium before administering digoxin; hypokalemia is a classic trigger for digoxin toxicity.",
  },
  {
    id: "qotd-rn-safe-03",
    pathway: "NCLEX_RN",
    clientNeedCode: "SAFE_CARE",
    subjectLabel: "Management of Care · Delegation",
    stem: "Which client care task is most appropriate for the RN to delegate to an experienced Unlicensed Assistive Personnel (UAP) on a medical-surgical unit?",
    options: [
      { id: "a", label: "A", text: "Assess lung sounds for a client 2 hours post-thoracentesis." },
      { id: "b", label: "B", text: "Obtain routine vital signs and record intake/output for a stable client 2 days post-cholecystectomy." },
      { id: "c", label: "C", text: "Teach a newly diagnosed diabetic client how to self-administer insulin glargine." },
      { id: "d", label: "D", text: "Evaluate the patency of an arteriovenous fistula before hemodialysis." },
    ],
    correctOptionId: "b",
    rationale:
      "UAPs can perform routine, non-invasive data collection (vital signs, I&O) for stable clients. Assessment, teaching, and clinical evaluation remain RN responsibilities.",
    clinicalTakeaway:
      "Remember the RN scope rule: Do not delegate Assessment, Teaching, or Evaluation (EAT) to UAPs.",
  },
];

const PN_DAILY_QUESTIONS: DailyClinicalQuestion[] = [
  {
    id: "qotd-pn-pharm-01",
    pathway: "NCLEX_PN",
    clientNeedCode: "PHARM",
    subjectLabel: "Pharmacology · Medication Safety",
    stem: "Before administering a scheduled dose of digoxin 0.125 mg PO to an older adult client, the LPN/LVN notes an apical pulse of 54 beats/min. What is the priority action?",
    options: [
      { id: "a", label: "A", text: "Administer the medication with food to reduce GI upset." },
      { id: "b", label: "B", text: "Hold the dose and notify the registered nurse or prescribing provider." },
      { id: "c", label: "C", text: "Recheck the radial pulse in 2 hours and then give half the dose." },
      { id: "d", label: "D", text: "Encourage the client to ambulate in the hall to raise the heart rate." },
    ],
    correctOptionId: "b",
    rationale:
      "For an adult client, digoxin should be held if the apical pulse is below 60 beats/min, and the RN/provider must be notified promptly to evaluate for bradycardia or digoxin toxicity.",
    clinicalTakeaway:
      "Count the apical pulse for 1 full minute before giving digoxin; hold if < 60 bpm in adults.",
  },
  {
    id: "qotd-pn-safe-02",
    pathway: "NCLEX_PN",
    clientNeedCode: "SAFE_CARE",
    subjectLabel: "Coordinated Care · Infection Control",
    stem: "A client is admitted with confirmed pulmonary tuberculosis. Which infection-control precaution should the LPN/LVN reinforce?",
    options: [
      { id: "a", label: "A", text: "Place the client in a negative-pressure airborne isolation room and wear an N95 respirator." },
      { id: "b", label: "B", text: "Use standard precautions and a surgical mask within 3 feet of the client." },
      { id: "c", label: "C", text: "Assign the client to a shared room with a client who has influenza." },
      { id: "d", label: "D", text: "Wear sterile gloves only when emptying the urinary catheter bag." },
    ],
    correctOptionId: "a",
    rationale:
      "Pulmonary tuberculosis is transmitted via airborne droplet nuclei and requires Airborne Precautions: a negative-pressure (AIIR) room with door closed and a fit-tested N95 respirator.",
    clinicalTakeaway:
      "Airborne precautions (MTV: Measles, Tuberculosis, Varicella) require negative-pressure rooms and N95 respirators.",
  },
  {
    id: "qotd-pn-phys-03",
    pathway: "NCLEX_PN",
    clientNeedCode: "BASIC_CARE",
    subjectLabel: "Basic Care & Comfort · Mobility",
    stem: "The LPN/LVN is reinforcing crutch-walking instructions for a client with a right lower-extremity cast using a 3-point gait. Which client action indicates correct understanding?",
    options: [
      { id: "a", label: "A", text: "Supports body weight on the axillary pads while swinging both legs forward." },
      { id: "b", label: "B", text: "Advances both crutches and the affected right leg together, then steps forward with the unaffected left leg." },
      { id: "c", label: "C", text: "Steps down stairs first with the unaffected left leg followed by the crutches." },
      { id: "d", label: "D", text: "Keeps elbows locked straight at 180 degrees while bearing weight." },
    ],
    correctOptionId: "b",
    rationale:
      "In a 3-point gait (non-weight-bearing on affected leg), both crutches and the affected leg advance together, followed by the unaffected leg. Weight is borne on the hands, never the axillae.",
    clinicalTakeaway:
      "Crutch safety: bear weight on hands with elbows flexed ~30 degrees, 2–3 fingerbreadths below the axilla.",
  },
];

/**
 * Deterministically selects the Question of the Day for a given UTC/local date key (YYYY-MM-DD)
 * and NCLEX pathway so every learner on the same pathway sees the same daily question.
 */
export function selectQuestionOfTheDay(
  pathway: NclexPathwayId,
  dateKey: string = new Date().toISOString().slice(0, 10)
): DailyClinicalQuestion {
  const pool = pathway === "NCLEX_PN" ? PN_DAILY_QUESTIONS : RN_DAILY_QUESTIONS;
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}
