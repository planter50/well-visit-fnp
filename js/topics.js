// Nine units of six lessons.
export const UNITS = [
  ['Foundations', ['history', 'exam', 'screen', 'vaccines', 'labs', 'pharm']],
  ['Heart and vessels', ['htn', 'lipid', 'cad', 'hf', 'murmur', 'vasc']],
  ['Lungs, eyes, ears, nose and throat', ['asthma', 'copd', 'pneum', 'eyes', 'ears', 'throat']],
  ['Skin and gut', ['rash', 'derm', 'lesions', 'gerd', 'abdomen', 'liver']],
  ['Kidneys and hormones', ['uti', 'kidney', 'malegu', 'dm', 'dmmeds', 'thyroid']],
  ['Blood, immunity and joints', ['metabolic', 'anemia', 'immune', 'back', 'injury', 'joints']],
  ['Brain and mind', ['headache', 'neuro', 'dementia', 'mood', 'behavior', 'substance']],
  ['Reproductive health and teens', ['gyn', 'contra', 'sti', 'preg', 'meno', 'teen']],
  ['Ages and practice', ['infant', 'growth', 'pedill', 'older', 'legal', 'practice']],
];
const SHORT = { history: 'History and risk', exam: 'Physical exam', screen: 'Screening', vaccines: 'Vaccines', labs: 'Tests and evidence', pharm: 'Prescribing', htn: 'Hypertension', lipid: 'Lipids', cad: 'Chest pain and rhythm', hf: 'Heart failure', murmur: 'Murmurs', vasc: 'Vascular disease', asthma: 'Asthma', copd: 'COPD and tobacco', pneum: 'Lung infections', eyes: 'Eyes', ears: 'Ears', throat: 'Nose and throat', rash: 'Skin infections', derm: 'Acne, eczema, psoriasis', lesions: 'Lesions and procedures', gerd: 'Reflux and ulcers', abdomen: 'Abdominal pain', liver: 'Liver', uti: 'Urinary tract', kidney: 'Kidney disease', malegu: 'Male genitourinary', dm: 'Diabetes', dmmeds: 'Diabetes drugs', thyroid: 'Thyroid', metabolic: 'Obesity and adrenal', anemia: 'Anemia and blood', immune: 'Immunity and allergy', back: 'Neck and back', injury: 'Joint injuries', joints: 'Arthritis and bone', headache: 'Headache', neuro: 'Stroke, nerve, seizure', dementia: 'Memory and movement', mood: 'Depression and bipolar', behavior: 'Anxiety, ADHD, sleep', substance: 'Substance use', gyn: 'Breast and gynecology', contra: 'Contraception', sti: 'STIs and vaginitis', preg: 'Pregnancy', meno: 'Menopause', teen: 'Teens', infant: 'Newborns and infants', growth: 'Growth and milestones', pedill: 'Childhood illness', older: 'Older adults', legal: 'Law and ethics', practice: 'Role and communication' };
export const TOPICS = UNITS.flatMap(([unit, ids], u) => ids.map((id, i) => ({ id, unit, u, i, well: `${u + 1}.${i + 1}`, name: SHORT[id] })));
export const topicName = id => SHORT[id] || id;
export const N = TOPICS.length;
export const DOMAINS = {
  as: { name: 'Assessment', n: 26, mid: .17 },
  dx: { name: 'Diagnosis', n: 25, mid: .17 },
  pl: { name: 'Planning', n: 29, mid: .19 },
  im: { name: 'Implementation', n: 50, mid: .33 },
  ev: { name: 'Evaluation', n: 20, mid: .14 },
};
