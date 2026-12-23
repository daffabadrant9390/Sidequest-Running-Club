// Letters and digits that are hard to mix up when read aloud or typed: no 0/O, 1/l/I.
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const DIGITS = "23456789";
const TEMPORARY_PASSWORD_LENGTH = 16;

function pickRandomCharacters(allowedCharacters: string, count: number): string {
  const randomValues = new Uint32Array(count);
  crypto.getRandomValues(randomValues);
  return Array.from(randomValues, (randomValue) =>
    allowedCharacters.charAt(randomValue % allowedCharacters.length),
  ).join("");
}

/**
 * Makes a random password an admin can hand to a new person. It always has a letter and a digit,
 * so it passes the same rules as a password typed by hand.
 */
export function generateTemporaryPassword(): string {
  return (
    pickRandomCharacters(LETTERS, 1) +
    pickRandomCharacters(DIGITS, 1) +
    pickRandomCharacters(LETTERS + DIGITS, TEMPORARY_PASSWORD_LENGTH - 2)
  );
}
