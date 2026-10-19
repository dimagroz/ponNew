function getErrors() {
  return sendBackgroundMessage({ type: GET_ERRORS });
}

function clearErrors() {
  return sendBackgroundMessage({ type: CLEAR_ERRORS });
}

function infoDismissed() {
  return sendBackgroundMessage({ type: GET_INFO_DISMISSED });
}

function dismissInfo() {
  return sendBackgroundMessage({ type: DISMISS_INFO });
}

export { getErrors, clearErrors, infoDismissed, dismissInfo };
