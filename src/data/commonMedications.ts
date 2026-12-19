export interface CommonMedicationOption {
  name: string;
  brandName?: string;
  commonStrength: string;
  commonAmountPerDose: string;
}

/**
 * Offline reference list of common medications to speed up typing.
 * Typical strength/amount values are conveniences only — users should always
 * verify against their prescription label.
 */
export const COMMON_MEDICATIONS: CommonMedicationOption[] = [
  { name: 'Acetaminophen', brandName: 'Tylenol', commonStrength: '500 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Albuterol', brandName: 'ProAir / Ventolin', commonStrength: '90 mcg', commonAmountPerDose: '2 puffs' },
  { name: 'Alendronate', brandName: 'Fosamax', commonStrength: '70 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Allopurinol', brandName: 'Zyloprim', commonStrength: '100 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Amlodipine', brandName: 'Norvasc', commonStrength: '5 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Apixaban', brandName: 'Eliquis', commonStrength: '5 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Aspirin', brandName: 'Bayer Low Dose', commonStrength: '81 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Atorvastatin', brandName: 'Lipitor', commonStrength: '20 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Calcium Carbonate', commonStrength: '500 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Carvedilol', brandName: 'Coreg', commonStrength: '12.5 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Clopidogrel', brandName: 'Plavix', commonStrength: '75 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Diltiazem', brandName: 'Cardizem', commonStrength: '120 mg', commonAmountPerDose: '1 capsule' },
  { name: 'Donepezil', brandName: 'Aricept', commonStrength: '5 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Duloxetine', brandName: 'Cymbalta', commonStrength: '30 mg', commonAmountPerDose: '1 capsule' },
  { name: 'Empagliflozin', brandName: 'Jardiance', commonStrength: '10 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Escitalopram', brandName: 'Lexapro', commonStrength: '10 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Famotidine', brandName: 'Pepcid', commonStrength: '20 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Finasteride', brandName: 'Proscar', commonStrength: '5 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Furosemide', brandName: 'Lasix', commonStrength: '20 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Gabapentin', brandName: 'Neurontin', commonStrength: '300 mg', commonAmountPerDose: '1 capsule' },
  { name: 'Glipizide', brandName: 'Glucotrol', commonStrength: '5 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Hydrochlorothiazide', commonStrength: '25 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Ibuprofen', brandName: 'Advil / Motrin', commonStrength: '200 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Insulin Glargine', brandName: 'Lantus', commonStrength: '100 units/mL', commonAmountPerDose: '10 units' },
  { name: 'Levothyroxine', brandName: 'Synthroid', commonStrength: '50 mcg', commonAmountPerDose: '1 tablet' },
  { name: 'Lisinopril', brandName: 'Zestril', commonStrength: '10 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Losartan', brandName: 'Cozaar', commonStrength: '50 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Melatonin', commonStrength: '3 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Meloxicam', brandName: 'Mobic', commonStrength: '15 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Memantine', brandName: 'Namenda', commonStrength: '10 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Metformin', brandName: 'Glucophage', commonStrength: '500 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Metoprolol', brandName: 'Lopressor / Toprol', commonStrength: '25 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Montelukast', brandName: 'Singulair', commonStrength: '10 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Omeprazole', brandName: 'Prilosec', commonStrength: '20 mg', commonAmountPerDose: '1 capsule' },
  { name: 'Pantoprazole', brandName: 'Protonix', commonStrength: '40 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Potassium Chloride', commonStrength: '20 mEq', commonAmountPerDose: '1 tablet' },
  { name: 'Prednisone', commonStrength: '10 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Rivaroxaban', brandName: 'Xarelto', commonStrength: '20 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Rosuvastatin', brandName: 'Crestor', commonStrength: '10 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Sertraline', brandName: 'Zoloft', commonStrength: '50 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Simvastatin', brandName: 'Zocor', commonStrength: '20 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Spironolactone', brandName: 'Aldactone', commonStrength: '25 mg', commonAmountPerDose: '1 tablet' },
  { name: 'Tamsulosin', brandName: 'Flomax', commonStrength: '0.4 mg', commonAmountPerDose: '1 capsule' },
  { name: 'Vitamin B12', commonStrength: '1000 mcg', commonAmountPerDose: '1 tablet' },
  { name: 'Vitamin D3', commonStrength: '1000 IU', commonAmountPerDose: '1 softgel' },
  { name: 'Warfarin', brandName: 'Coumadin', commonStrength: '5 mg', commonAmountPerDose: '1 tablet' },
];

export function searchCommonMedications(
  query: string,
  limit = 6
): CommonMedicationOption[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const startsWith: CommonMedicationOption[] = [];
  const contains: CommonMedicationOption[] = [];

  for (const med of COMMON_MEDICATIONS) {
    const nameLower = med.name.toLowerCase();
    const brandLower = med.brandName?.toLowerCase() ?? '';

    if (nameLower.startsWith(normalized) || brandLower.startsWith(normalized)) {
      startsWith.push(med);
    } else if (nameLower.includes(normalized) || brandLower.includes(normalized)) {
      contains.push(med);
    }
  }

  return [...startsWith, ...contains].slice(0, limit);
}
