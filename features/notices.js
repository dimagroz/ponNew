function getErrors() {
  return sendBackgroundMessage({ type: GET_ERRORS });
}

function clearErrors() {
  return sendBackgroundMessage({ type: CLEAR_ERRORS });
}

export { getErrors, clearErrors };
