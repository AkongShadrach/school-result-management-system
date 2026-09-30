export type GradeBand = {
  min: number;
  max: number;
  grade: string;
  remark: string;
};

export type SubjectScore = {
  ca1: number;
  ca2: number;
  misc: number;
  exam: number;
};

export type ResultCalculation = SubjectScore & {
  caTotal: number;
  total: number;
  grade: string;
  remark: string;
};

export const FRANK_GRADE_BANDS: GradeBand[] = [
  { min: 86, max: 100, grade: "A1", remark: "Excellent" },
  { min: 80, max: 85, grade: "B2", remark: "Very Good" },
  { min: 76, max: 79, grade: "B3", remark: "Good" },
  { min: 70, max: 75, grade: "C4", remark: "Credit" },
  { min: 66, max: 69, grade: "C5", remark: "Credit" },
  { min: 60, max: 65, grade: "C6", remark: "Credit" },
  { min: 46, max: 59, grade: "E7", remark: "Pass" },
  { min: 40, max: 45, grade: "E8", remark: "Pass" },
  { min: 0, max: 39, grade: "F9", remark: "Fail" },
];

export function calculateSubjectResult(
  score: SubjectScore,
  gradeBands: GradeBand[] = FRANK_GRADE_BANDS
): ResultCalculation {
  const values = [
    score.ca1,
    score.ca2,
    score.misc,
    score.exam,
  ];

  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error("Scores must be non-negative numbers.");
  }

  if (score.ca1 > 15) {
    throw new Error("CA1 cannot be greater than 15.");
  }

  if (score.ca2 > 15) {
    throw new Error("CA2 cannot be greater than 15.");
  }

  if (score.misc > 10) {
    throw new Error("Miscellaneous cannot be greater than 10.");
  }

  if (score.exam > 60) {
    throw new Error("Exam cannot be greater than 60.");
  }

  const caTotal =
    score.ca1 +
    score.ca2 +
    score.misc;

  const total = caTotal + score.exam;

  if (total > 100) {
    throw new Error("Grand total cannot be greater than 100.");
  }

  const band = gradeBands.find(
    (item) => total >= item.min && total <= item.max
  );

  if (!band) {
    throw new Error(
      `No grade band is configured for total score ${total}.`
    );
  }

  return {
    ...score,
    caTotal,
    total,
    grade: band.grade,
    remark: band.remark,
  };
}

export function calculateOverallAverage(
  results: ResultCalculation[]
) {
  if (!results.length) return 0;

  return (
    results.reduce((sum, result) => sum + result.total, 0) /
    results.length
  );
}