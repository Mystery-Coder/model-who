export function scoreGuess(correct: boolean, questionsLeft: number) {
  return correct ? 500 + 100 * questionsLeft : 0;
}
