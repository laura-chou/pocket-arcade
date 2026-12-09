export {
  PLAYER_MAX_LENGTH,
  createSubmissionId,
  escapeHtml,
  isValidPlayerName,
  isValidSubmissionId
} from "../../../shared/js/validation.js";

export const getCharacterId = (character) => {
  const id = Number(character);
  return [1, 2, 3, 4].includes(id) ? id : 1;
};
