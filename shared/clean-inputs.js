// Shared input cleanup. Chips and form formatting both call this.


class CleanInputs {
  static parseString(text, characters = new Set([","])) {
    if (!(characters instanceof Set)) throw new Error("Parse characters are required");

    const parts = [];
    let current = "";

    for (const char of String(text ?? "")) {
      if (characters.has(char)) {
        const trimmed = current.trim();
        if (trimmed) parts.push(trimmed);
        current = "";
        continue;
      }
      current += char;
    }

    const trimmed = current.trim();
    if (trimmed) parts.push(trimmed);
    return parts;
  }

  static cleanText(value) {
    return String(value ?? "").trim();
  }

  static cleanLabel(value) {
    const trimmed = CleanInputs.cleanText(value);
    if (!trimmed || trimmed.toLowerCase() === "none") return "";
    return trimmed;
  }

  static cleanLabels(value, characters) {
    const pieces = Array.isArray(value) ? value : [value];
    const labels = [];

    for (const piece of pieces) {
      if (piece == null || piece === "") continue;
      for (const part of CleanInputs.parseString(piece, characters)) {
        const label = CleanInputs.cleanLabel(part);
        if (label && !labels.includes(label)) labels.push(label);
      }
    }

    return labels;
  }

}
globalThis.CleanInputs = CleanInputs;

