function generateQuestions(mode, count = 50) {
    const questions = [];
    let maxRange = mode === "hard" ? 100 : mode === "medium" ? 50 : 20;

    for (let i = 0; i < count; i++) {
        const num1 = Math.floor(Math.random() * maxRange) + 1;
        const num2 = Math.floor(Math.random() * maxRange) + 1;
        
        if (mode === "hard" && Math.random() > 0.5) {
            const mult2 = Math.floor(Math.random() * 9) + 2;
            questions.push({ id: i, text: `${num1} * ${mult2}`, answer: num1 * mult2 });
        } else if (mode === "medium" && Math.random() > 0.5) {
            let high = Math.max(num1, num2);
            let low = Math.min(num1, num2);
            questions.push({ id: i, text: `${high} - ${low}`, answer: high - low });
        } else {
            questions.push({ id: i, text: `${num1} + ${num2}`, answer: num1 + num2 });
        }
    }
    return questions;
}

module.exports = { generateQuestions };