/** Carries a file dropped on the home page to the tool page the visitor picks. */
let pending: File | null = null;

export const handOff = (file: File) => {
  pending = file;
};

export const takeHandedOff = () => {
  const file = pending;
  pending = null;
  return file;
};
