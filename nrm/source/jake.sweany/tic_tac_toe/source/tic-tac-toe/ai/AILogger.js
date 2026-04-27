export class AILogger {
  #moveNumber;
  #steps;
  #finalized;

  createEntry(moveNumber) {
    this.#moveNumber = moveNumber;
    this.#steps = [];
    this.#finalized = false;
    return this;
  }

  addStep(text) {
    if (this.#finalized) {
      throw new Error('Cannot add steps to a finalized log entry');
    }
    this.#steps.push(text);
    return this;
  }

  finalize(chosenCell) {
    this.#finalized = true;
    return Object.freeze({
      moveNumber: this.#moveNumber,
      steps: [...this.#steps],
      chosenCell,
    });
  }
}
