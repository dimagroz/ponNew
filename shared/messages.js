// Runtime message types. Loaded by the service worker, popups, and the content script.

const CHECK_PASSWORD = "check-password";
const GET_OPEN_TABS = "get-open-tabs";
const ADD_FORM = "add-form";
const GET_ALL_FORMS = "get-all-forms";
const IS_URL_ADDED = "is-url-added";
const UPDATE_FORM = "update-form";
const REMOVE_FORM = "remove-form";
const HIDE_FORM = "hide-form";
const GET_CURRENT_URL = "get-current-url";
const GET_FORM_BY_URL = "get-form-by-url";
const GET_CHOOSE_LISTS = "get-choose-lists";
const GET_PICKED_FORMS = "get-picked-forms";
const GET_STORAGE_FORMS = "get-storage-forms";
const IMPORT_FORMS = "import-forms";
const CLEAR_LINK_DATA = "clear-link-data";
const GET_UI_STATE = "get-ui-state";
const SAVE_STATE = "save-state";
const CLEAR_UI_STATE = "clear-ui-state";
const GET_USER_SETTINGS = "get-user-settings";
const SET_USER_SETTING = "set-user-setting";
const GET_INFO_DISMISSED = "get-info-dismissed";
const LOG_OFF = "log-off";
const SESSION_START = "session-start";
const GET_ADD_NEW_DRAFT = "get-add-new-draft";
const SAVE_ADD_NEW_DRAFT = "save-add-new-draft";
const DISCARD_ADD_NEW_DRAFT = "discard-add-new-draft";
const GET_EDITING_DRAFT = "get-editing-draft";
const SAVE_EDITING_DRAFT = "save-editing-draft";
const APPLY_EDITING_DRAFT = "apply-editing-draft";
const DISCARD_EDITING_DRAFT = "discard-editing-draft";
const DISCARD_DRAFTS = "discard-drafts";
const OPEN_PRIVATE_WINDOW = "open-private-window";
const GET_PRIVATE_WINDOW_STATE = "get-private-window-state";
const OPEN_URLS = "open-urls";
const HAS_PASSWORD = "has-password";
const SET_PASSWORD = "set-password";
const REMOVE_PASSWORD = "remove-password";
const IS_LOGGED_ON = "is-logged-on";
const GET_SKIP_STATE = "get-skip-state";
const SET_SEEKER = "set-seeker";
const SET_EDIT_SKIPS = "set-edit-skips";
const CLOSE_POPUPS = "close-popups";
const SKIP_STATE_CHANGED = "skip-state-changed";
const REFRESH_OPEN_LINK = "refresh-open-link";
//will later make these into enum types for JS with 0,1,2,3...
// Classic scripts keep these consts. Page modules only see names on window.