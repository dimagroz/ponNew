# PonNew Extension — Project Spec

> **How to edit this file:** Keep the user's paragraph wording. Add developer notes **under** each section — do not replace the user's text.


---------------------------------------------------------------------------------------
+++++++++++++++++++++++++++++++++
new feature, defualt description
+++++++++++++++++++++++++++++++++

first part is when adding in a link
we will add in a feature that will save the defualt description here is how it will work
the home tab when add tab is clicked, will run a function that will fetch the videos discription with a content script
for now just have this contnet script function empty and retun none

The form of each link will now contain an new key called defualt description
the home page will send this defualt description along with the full url to the back end following how it is currently hooked up.

if the defualt descption is None, after the url is stripped, but before it is fully stripped using url-sites.js it will pass it into a new function that will pull out the description if it is inside the url, using regrex to difrenate parts that are not words but just a string of numbers or letters. keep the regrex simple by saying between two slashes /sample-descrption/ or between a slash and end of string. if letters seperated by _ or - consider that the description

after the description is grabbed to save space for storage, replace the description in the url with an underscore _
and pass at on along the way

save this defualt descirption under the defualt descption key.
if the description has been passed down, just replace the decption embed in the url
if there are multiple descpritons found in the url, just skip ahead, and dont update the url or add to the defualt descpriton key. example of multiple exmaple.com/first_description/second-description/third_description
.



second part is when showing link in edit form on popup

just add in a check if there is nothing under description key, show the defualt description using the stand in text similar to how it is in the "add new" feature on the url box.


3rd part
when making the string in the backend with the query functions, have said functions use the default description if the description is missing

4th part
read the prefill desscirption setting toggle in backend
if its on do as above, if off, skip the above except for the part that replaces the desc of url with underscore _ and fills in the defualt decription key.


5th part
the key that the forms will be assoated to along with the shortened url that it will save, will come from the url with the removed description, as the description does not need ot be imbeded in the url for the url to work in any of the sites thise extension should be used for.


Maybe for later dont implement now part
this part is updating the defualt string from the url
everytime a get url of tab is run, have it also run a function that checks the defualt against the description pulled from the url and if it is diffrent, to update the default description. if a descitpion is not found in the url dont replace the defult url string

Developer note — implementation steps

Do not implement the later part that updates the default description when a tab URL is read again.

1. Content script
Add a content script function that returns the page description. For now leave the body empty and return `null`. Load that script with the existing content scripts in `manifest.json`. Home Add Tab asks the active tab for the description with `chrome.tabs.sendMessage`. If the tab does not answer, treat the description as `null`.

2. Add Tab send
In `features/forms/quick-add.js`, `addCurrentTab` already gets the current URL and calls `saveFormObj({ url })`. After the URL is known, ask the content script for the description, then send `{ url, defaultDescription }` through the same `ADD_FORM` path. `null` means the page gave no description.

3. Stored field
Add `defaultDescription` to the stored form. Put it through `formatDraft` and `formatForm` in `backend/add-edit/format-form.js` so a save keeps the field. `draftToForm` in `backend/add-edit/forms.js` still turns the URL into an id and deletes `url`. The id must be made from the URL after the description has been taken out.

4. Pull the description out of the URL
Add one backend function, used after `stripUrl` and before `makeIDfromURL` packs the site. It looks at the path for a segment between two `/` characters, or between a `/` and the end of the string. A segment counts as a description only when its words are letters joined by `_` or `-`. A segment that is only numbers or one unbroken string does not count.
- Exactly one match: return that phrase and the path with that phrase replaced by `_`.
- More than one match: return the path unchanged and no description. Example: `example.com/first_description/second-description/third_description`.
- No match: return the path unchanged and no description.

5. Save on add
In the add path, before `draftToForm` makes the id:
- If the form already has a `defaultDescription` from the page, keep that value. Still run the URL function and, when it finds exactly one description segment, replace that segment with `_`.
- If the page gave no description, use the phrase pulled from the URL as `defaultDescription`, and use the shortened path.
- If the URL function found more than one phrase, leave the URL as it is and do not set `defaultDescription`.
Then make the storage id from that shortened URL. The opened link uses the shortened URL. The description is not needed for the sites this extension opens.

6. Edit form stand-in
When the edit form opens and `description` is empty, show `defaultDescription` as stand-in text, the same way Add New shows the current tab in the URL box: placeholder text, not a saved value. If the user saves without typing a description, `description` stays empty. Do this only when Prefill description is on. The popup can read that setting with the existing settings message, or the backend can send `defaultDescription` on the show-form items and the form can decide from the setting.

7. List string
`linkString` in `backend/links/link-query.js` currently uses `form.description` when it is set. When `description` is empty and Prefill description is on, use `defaultDescription` in that same spot. When the setting is off, leave the string without a description. `linkString` in `features/link-list/link-records.js` builds the same kind of string on the frontend and should follow the same rule if that path is still used for the list text.

8. Prefill description setting
Read `getSettings("automatic")` and use `prefillDescription`. The setting is already stored under the `automatic` bunch.
- On: edit-form stand-in and list string use the default description when `description` is empty.
- Off: skip those two display steps. Still shorten the URL and still save `defaultDescription`.

9. What stays unchanged
Opening, hiding, and deleting a link keep using the stored id. That id now comes from the shortened URL. Do not rewrite links that are already saved. Do not update `defaultDescription` later from a new tab URL.

---------------------------------------------------------------------------------------