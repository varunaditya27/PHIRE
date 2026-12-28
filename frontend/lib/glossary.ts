// What a test measures, in one plain line. Definitions only: nothing here says what a result means for anyone.
// Written from the test descriptions on MedlinePlus (medlineplus.gov/lab-tests).

const WHAT: [pattern: RegExp, line: string][] = [
  [/a1c/i, "Average blood sugar over the past two to three months."],
  [/\bldl\b/i, "Often called bad cholesterol. It can build up in the walls of arteries."],
  [/\bhdl\b/i, "Often called good cholesterol. It helps clear cholesterol from the arteries."],
  [/total cholesterol|^cholesterol$/i, "All the cholesterol in the blood, LDL and HDL included."],
  [/triglycerid/i, "A type of fat in the blood."],
  [
    /(protein|albumin).*urine|urine.*(protein|albumin)/i,
    "Protein in the urine. Healthy kidneys keep most of it in the blood.",
  ],
  [/urine/i, ""],
  [/glucose|blood sugar/i, "Sugar in the blood when the sample was taken."],
  [/blood pressure/i, "The first number is the pressure when the heart beats, the second when it rests."],
  [/heart rate|pulse/i, "Heartbeats per minute."],
  [/egfr|glomerular/i, "An estimate of how well the kidneys filter the blood."],
  [/creatinine|\bbun\b|\burea\b/i, "Waste that the kidneys clear from the blood."],
  [/potassium/i, "A mineral that nerves, muscles and the heart need to work."],
  [/sodium/i, "A mineral that helps balance the body's fluids."],
  [/calcium/i, "A mineral that bones, nerves and muscles need."],
  [/h(a)?ematocrit/i, "How much of the blood is made up of red blood cells."],
  [/h(a)?emoglobin/i, "The protein in red blood cells that carries oxygen."],
  [/platelet/i, "Cells that help blood to clot."],
  [/\bwbc\b|white blood/i, "Cells that fight infection."],
  [/\brbc\b|red blood/i, "Cells that carry oxygen around the body."],
  [/ferritin/i, "How much iron the body has stored."],
  [/\btsh\b/i, "The hormone that tells the thyroid how much to make."],
  [/\bt[34]\b|thyroxine/i, "A hormone made by the thyroid."],
  [/\balt\b|sgpt/i, "An enzyme found mostly in the liver."],
  [/\bast\b|sgot/i, "An enzyme found in the liver, heart and muscles."],
  [/\balp\b|alkaline phosphatase/i, "An enzyme found in the liver and bones."],
  [/bilirubin/i, "A yellow substance made when red blood cells break down."],
  [/albumin/i, "A protein made by the liver."],
  [/vitamin d/i, "Helps the body absorb calcium."],
  [/\bb12\b/i, "Helps make red blood cells and keep nerves healthy."],
  [/\bcrp\b|c-reactive/i, "Rises when there is inflammation in the body."],
  [/\bbmi\b|body mass/i, "Weight compared with height."],
  [/spo2|oxygen sat/i, "How much oxygen the blood is carrying."],
];

export const whatIs = (name: string): string | null => WHAT.find(([pattern]) => pattern.test(name))?.[1] || null;
