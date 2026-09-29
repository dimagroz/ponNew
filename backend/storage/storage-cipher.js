// Caesar cipher — same shift as version 1 shuffle/scramble.


// Shuffle

function shuffle(thisThing, sc = true) {
  if (typeof thisThing === "object") {
    if (Array.isArray(thisThing)) {
      for (let i = 0; i < thisThing.length; i++) {
        thisThing[i] = shuffle(thisThing[i], sc);
      }
    } else if (thisThing === null) {
      return thisThing;
    } else {
      for (const key in thisThing) {
        const newKey = shuffle(key, sc);
        thisThing[newKey] = shuffle(thisThing[key], sc);
        if (newKey !== key) delete thisThing[key];
      }
    }
  } else if (typeof thisThing === "string") {
    return scramble(thisThing, sc);
  }
  return thisThing;
}

// Helper functions

function scramble(string, sc) {
  const key = [5, 18, 7, 15, 15, 2, 10];
  let scrambledStr = "";
  for (let i = 0; i < string.length; i++) {
    let ccode = sc
      ? string.charCodeAt(i) + key[i % key.length]
      : string.charCodeAt(i) - key[i % key.length];
    if (string.charCodeAt(i) <= 126 && ccode > 126) ccode = ccode - 95;
    else if (ccode < 32) ccode = ccode + 95;
    scrambledStr += String.fromCharCode(ccode);
  }
  return scrambledStr;
}
