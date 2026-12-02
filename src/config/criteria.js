export const CRITERIA = [
    { id: 'planOutput', label: 'Plan Output Correctness', max: 25 },
    { id: 'aiIntegration', label: 'AI Integration & Handling Change', max: 25 },
    { id: 'wrongMessage', label: 'Catching the Wrong Message', max: 15 },
    { id: 'efficiency', label: 'Efficiency, Integrity & Decision Quality', max: 15 },
    { id: 'uxDesign', label: 'UI / UX', max: 10 },
    { id: 'presentationUnderstanding', label: 'Presentation & Understanding', max: 10 }
];

export const defaultScores = () =>
    Object.fromEntries(CRITERIA.map((c) => [c.id, 0]));

export const sanitizeScores = (scores = {}) =>
    Object.fromEntries(
        CRITERIA.map((c) => {
            const raw = Number(scores?.[c.id]) || 0;
            return [c.id, Math.round(Math.max(0, Math.min(c.max, raw)) * 10) / 10];
        })
    );

export const formatScore = (val) => {
    const num = Number(val) || 0;
    return num.toFixed(1);
};

export const calculateTotal = (scores = {}) => {
    const rawSum = CRITERIA.reduce((acc, c) => {
        const val = Math.max(0, Math.min(c.max, Number(scores[c.id]) || 0));
        return acc + val;
    }, 0);
    return Math.round(rawSum * 10) / 10;
};
