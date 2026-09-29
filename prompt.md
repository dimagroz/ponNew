# PonNew Extension — Project Spec

> **How to edit this file:** Keep the user's paragraph wording. Add developer notes **under** each section — do not replace the user's text.

---

## Core rules (always follow)

**Your words:**

this is a manifest v3 chrome browser extension  
It will be made from html/css/js only  
make sure to follow clean orginized web develpment standerds  
Also make sure to follow clear UI design that will make it easy for user to follow  
At first I need 3 tabs on the main popup up top that user can click between  
: Choose, Add New, Settings  
if the user clicks on the tab they are in it will go back to the starting home popup  
Give me seperate html/css/js files for each tab. and ofcourse a main css/html/js that will call the code for these tabs once clicked into it.  
do not put html into the js files  
And to keep things orginized create seperate folders for each tab

**Dev notes (done):**

- Top tab is now **Show** (renamed from Choose), plus **Add New** and **Settings**
- Separate folders: `tabs/home`, `tabs/show`, `tabs/add-new`, `tabs/settings`
- Main shell: `popup.html`, `popup.css`, `popup.js`

---

## Next Part

**Your words:**

add a clickble x on top right corner, that when clicked will close the popup  
push all tabs left to make room

**Dev notes (done):** Implemented in main popup shell.

---

## Add New tab

**Your words:**

After that refer to Add New tab in refrence Items html to make me a simmilar form  
but just make sure it expends with more text typed  
the Desceritition and names are only onews that should be able to expand down  
Do not use the built in html form type.

**Dev notes (done):** See `tabs/add-new/`. URL expand/collapse behavior added. `onAddClick()` and `onClearClick()` are empty placeholders for now.

---

## Show Tab

**Your words:**

I want two smaller buttons side by side on top left bellow the main tab names.  
they will be: Show All, Choose  
Underneath this will open up two diffrent pages simmilar to how clicking the top buttons does

**Dev notes (done):** See `tabs/show/show.html`, `show.js`, sub-views `show-all/` and `choose/`.

---

## Done Step — Show All view

**Your words (summary from earlier steps):**

- Title: All links
- List of links with + / - / x behavior
- Expandable table under each link
- Only one expanded at a time

**Dev notes (done):**

- Uses shared feature: `features/link-list/`
- `displayLinks(array)` in `show-all.js` calls `LinkListFeature.render(...)`
- `onLinkRemoveClick(itemData)` empty function ready for later

---

## Done Step — Choose view (filter table)

**Your words:**

ok the table under Choose doesnt get bigger then that size, and if more items are added it scrolls down in that columb only. Now put the scroll bar on the left side of its columb but only when eveything doesnt fit. Add 5 more names and 5 more ctagores to deminstrate this. Make sure to make sure these itmes are added in the same Javas script array method as done before

**Dev notes (done):**

- Fixed column height, per-column scroll, left scrollbar when needed
- `displayChooseLists(categories, names)` with 15 items each

---

## Next Step

**Your words:**

the clickable link feature that takes in array and then shows the link with the expandble table, and x, make that a feature in its own file in a new features folder with its own html/css/js that will be callable by both show All and Choose tabs  
The way the Choose tab will work is that underneeth the table it will show links with those chosen catagories/names. I will implement that javascript feature later, but for now just give me a clear and show picked button for the table and then once I click show it shows picked it loads the sample links and scrolls down to the start of the links.  
The choose link will be displayed like this. it will display the slelcted catogry followed by a link undeneath. and same for the name  
for the choose in the JS have it take a an array that holds two elemnt arrays. these elements are the [catogery or name, link] for link just give me a test link with /catogory or name

**Dev notes:**

**Done now:**

- Shared feature created: `features/link-list/` (`link-list.html`, `link-list.css`, `link-list.js`)
- API: `LinkListFeature.render(container, itemsArray, { onRemoveClick })`
- Accepts:
  - `string[]` (Show All style — URL only)
  - `[label, url][]` (Choose style — label above link)
- Empty handler: `onLinkRemoveClick(itemData)` in `show-all.js` (x behavior later)
- Default empty handler in feature: `LinkListFeature.onRemoveClick()`

**Still to do:**

- Wire Choose tab: **Show picked** button, sample `[label, link]` array, scroll to links section
- Real x/remove behavior and storage (later)

---

## Open questions (need product clarification)

> We will answer these later. Do not block current work.

**Your words:** (none — this section is dev-generated)

**Dev notes:**

### Shared link-list feature

- ~~What should **`x`** do?~~ → For now: call `onLinkRemoveClick(itemData)` only; behavior added later.
- Should detail table columns stay placeholder (`Field`, `Value`)?
- iframe vs script include for feature loading?

### Show All vs Choose link lists

- Show All: flat URL strings — confirmed for now
- Choose: `[label, link]` pairs — supported by feature `normalizeItem()`

### Choose — Show picked

- Filter logic: OR, AND, or separate sections?
- Empty selection behavior?
- One link per checkbox vs combinations?

### Add New / Settings / storage

- Deferred until later (user confirmed)





Next step
ok now I want you to figure out a good ui way to have any option on the same level as the show and choose tab buttons. this option will allow user to just open one link at a time or select multiple links at once then click open to open them alll at once. Give me your idea bellow for now

**Dev notes (proposal — not built yet):**

### Recommended layout (Show sub-nav row)

Keep **Show All** and **Choose** on the left. On the **same row, right side**, add:

1. **Open mode** — small segmented control, same size/style as sub-tab buttons:
   - **One** — click a link → open that link immediately (current single-link behavior).
   - **Many** — links become selectable; user picks several, then clicks **Open**.

2. **Open button** — sits next to the mode control.
   - Hidden or disabled in **One** mode.
   - In **Many** mode: enabled when at least one link is selected; label e.g. `Open (3)` when 3 are selected.

```
[ Show All ] [ Choose ]              One | Many   [ Open (2) ]
──────────────────────────────────────────────────────────────
                    (iframe: link list)
```

### Selection behavior in **Many** mode

- Add a small **checkbox** on each **link row only** (not on category/name group labels in Choose).
- Row click or checkbox toggles selection; selected rows get a light highlight (e.g. `#eff6ff` background).
- Optional later: **Select all** / **Clear** in the list area — not on the sub-nav row, to keep that bar compact.

### **One** mode

- No checkboxes; link URL click opens one tab.
- **+** / **−** / **x** unchanged.

### Why this fits

- Same visual language as existing sub-tab buttons (no new control type to learn).
- Mode is always visible on Show tab — works for both Show All and Choose without duplicating UI in each iframe.
- **Open** only appears when it’s needed (Many mode), so the bar stays clean in One mode.

### Implementation sketch (when you approve)

- Controls live in `tabs/show/show.html` + `show.css` + `show.js` (parent of iframe).
- Parent holds `openMode` (`one` | `many`) and sends it to iframe via `postMessage` (or URL query on iframe load).
- Shared `link-list` feature gets options: `{ openMode, onLinkClick, onSelectionChange }`.
- **Open** in parent asks iframe for selected URLs and calls `chrome.tabs.create` for each (MV3).

### Open questions for you

- In **Many** mode, should clicking the link text still open immediately, or only select until **Open** is pressed? (Recommend: only select in Many mode; only **Open** opens tabs.)
- Max tabs to open at once? (e.g. cap at 10 with a message?)
- Should **Choose** remember selection when switching to Show All and back?



I just want something on the same level as the show all and choose, that switching betwean chow all and choose wont effect. Something like a toggle, or button, the toggle could be defualt that when the user clicks the link it opens it up, and then when toggled, it could switch to open multiple. then when the user clicks a link it just turns a diffrent color which shows it has been selected. and next to the toggle apears like a button that says open n links. Put this in your own words, and give me your ideas/fill in details.

**Dev notes (refined proposal — your direction):**

### In your words (summary)

You want one **persistent control** on the Show sub-nav row (next to Show All / Choose) that stays the same when switching views. **Default:** clicking a link opens it. **Toggled on:** multi-select — clicking a link only **highlights** it as selected, and an **Open n links** button appears beside the toggle to open all selected at once.

### Concrete UI (recommended)

**Right side of sub-nav:**

| Control | Default (single) | Multi mode |
|--------|-------------------|------------|
| Toggle | Off — label e.g. **Multi** or **Select multiple** | On |
| Link click | Opens link in new tab | Toggles selection (highlight only) |
| Extra button | Hidden | **Open 3 links** (disabled when n = 0) |

- Toggle: compact switch or two-state pill (**Single** / **Multi**), same height as Show All / Choose buttons.
- **Open n links**: only visible when Multi is on; `n` = count of selected links in the current iframe list.
- Selection: light background on row (e.g. `#dbeafe`), optional thin blue left border — no extra checkbox needed if whole row click selects ( **+** / **x** clicks should not toggle selection).

### What stays the same when switching Show All ↔ Choose

- Toggle state (Single vs Multi)
- Selection list can **clear on view switch** (simplest) OR **keep per-view** (more complex) — recommend **clear on switch** unless you say otherwise.
- **Open n links** count always reflects **only the visible view’s** selected links.

### Behavior details to fill in

1. **Single mode (default):** click link URL → `chrome.tabs.create`. **+** / **−** / **x** unchanged.
2. **Multi mode:** click link row (URL area) → toggle highlight; **Open n links** opens all highlighted URLs in new tabs.
3. **Toggle off again:** hide **Open n links**, clear highlights (or keep until next Multi session — recommend clear).
4. **Choose grouped list:** selection is per **link row** only, not category/name labels.
5. **Empty selection:** button shows **Open 0 links** and is disabled, or hide until n ≥ 1 (recommend disabled with gray style).

### Placement sketch

```
[ Show All ] [ Choose ]     [ ] Select multiple     [ Open 3 links ]
```

(Switch off → no Open button; link click opens. Switch on → Open button visible.)

### Open questions (short)

- Clear selection when switching Show All ↔ Choose? (Recommend: yes.)
- Cap max tabs per **Open** click? (Recommend: optional later.)
- Should **Open n links** stay visible but disabled at n = 0, or hidden until n ≥ 1?

Next step
Once a link is open the 


Next step
Okay now for the x part. make it a hidden element that only apears when the link is alerady open in the tab. to achive this just put all the current shown links into a set and then check the links of each tab and see if they are in this set. And if they have the x apear when hovering over it. When clicked it closes the tab. if multiple duplicate tabs are close all the duplicates. all links that are open should apear a diffrent color. if a link that is open is clicked on it takes you to that tab. Also is there a way to actauly highlit the tab in the browser when scrlling over a link that is open in the popup?

**Dev notes (technical spec — not built yet):**

> **Incomplete note above:** “Once a link is open the …” — needs finishing (behavior after open?).

### Goal

Extend link-list / Show tab so each row reflects **live browser tab state** for that URL: visual “open” styling, focus tab on click, close tab(s) via **x**, optional tab-bar highlight on hover.

### Data model

1. **Displayed links set** — when rendering or refreshing, collect every URL currently shown in the active iframe list (Show All flat list; Choose = picked links section only, or all visible link rows — confirm scope).
2. **Normalize URLs** before compare (same helper as open):
   - e.g. prepend `https://` if missing
   - optional: lowercase host, strip trailing `/`, decode — so `www.testlink.com/foo` matches `https://www.testlink.com/foo`
3. **Open tabs map** — query browser tabs, build `normalizedUrl → tabId[]` (array supports duplicates).

### Sync / refresh (no storage for now)

- On popup Show tab load, iframe load, list re-render, and optionally on a short interval while popup is open (e.g. 1–2s) or on `chrome.tabs.onUpdated` / `onRemoved` if a background listener is added later.
- Flow: `chrome.tabs.query({})` → filter tabs whose normalized URL is in **displayed links set** → update each `.link-item` DOM state.

### Per link row UI states

| State | Visual | **x** button | Click URL (single mode) | Click URL (multi mode) |
|-------|--------|--------------|-------------------------|-------------------------|
| Not open | default link color | hidden (even on hover) | `chrome.tabs.create` | toggle selection highlight |
| Open (1+ tabs) | distinct “open” color (e.g. green/teal text or background) | show **x** on row hover only | `chrome.tabs.update(tabId, { active: true })` + `chrome.windows.update(windowId, { focused: true })` — focus **one** tab (e.g. most recently active match) | same selection behavior; open-state color stacks with selection highlight (define CSS precedence) |

### **x** close behavior

- Only rendered/visible when row `is-open` **and** user hovers that row (CSS: `.link-item.is-open:hover .link-row__remove`).
- On click: collect **all** `tabId`s for that URL from the map → `chrome.tabs.remove(tabIds)` (closes every duplicate).
- After close: refresh open-tab map + row styling.

### Implementation placement (sketch)

- **`features/link-list/`** — row classes `is-open`, open-tab sync hook, click handlers branch on open vs not.
- **`link-list-host.js` or new `link-tab-sync.js`** — messaging to parent/background for `tabs.query` / `tabs.update` / `tabs.remove` (iframes cannot use all tab APIs reliably; parent `show.js` or MV3 service worker).
- **`manifest.json`** — already has `"tabs"`; may need `"background"` service worker if sync runs outside popup lifetime.

### Tab highlight on hover (your question)

**Yes, partially.** Chrome exposes **`chrome.tabs.highlight({ windowId, tabs: [indices] })`**, which highlights matching tab(s) in the tab strip without necessarily switching to them.

- On `mouseenter` link row (if open): resolve matching tab(s), call `highlight` with those tab **indices** in their window.
- On `mouseleave`: restore previous highlight (Chrome has no “unhighlight” API — common pattern: re-highlight the currently active tab’s index, or skip leave handler).
- **Limitations:** no strong “glow” beyond tab-strip selection; cross-window duplicates need per-window highlight calls; performance — debounce hover events.

**Alternative (stronger but aggressive):** activate tab on hover — usually too disruptive; not recommended unless you ask for it.

**Correction (after testing):** that was wrong. `chrome.tabs.highlight` does not just outline a tab, it *selects* it, and selecting a tab switches the window to it. Hovering a link in All links was jumping you to the tab. There is no Chrome API that outlines a tab without selecting it, so the hover highlight was removed. Clicking an open link still jumps to its tab, which is intended.

### Edge cases to decide later

- Multiple duplicates: click-to-focus uses **most recent** tab vs **first** match?
- Link open in another window: focus that window or only current window tabs?
- Choose: sync open state for picked links only vs entire page?
- URL mismatch (redirects, query strings): strict equality vs hostname+path only?


Next part
For the toggle, hide the text and just show it hovering over the toggle switch. this will add more space.
after the choose button I want a down arrow that user can click and then choose rating or newest in drop down. dont acaulty show which option is chosen on the tab to avoid clutter. make the down arrow apear cliclbe as before. And a simple one character down arrow.

**Dev notes (summary — not built yet):**

### Toggle (Select multiple)

- Hide **Select multiple** label by default — show only the switch/pill.
- On **hover** over the toggle control, reveal the label text (tooltip-style or inline).
- Goal: free horizontal space on the Show sub-nav row.

### Sort menu (after Choose)

- Place a **single-character down arrow** (e.g. `▼`) immediately **after** the Choose button.
- Click arrow → small dropdown: **Rating** | **Newest**.
- Do **not** show the active sort on the bar (arrow stays the same; no “Rating” label visible).
- Arrow styled like other sub-nav controls (clickable look: border, hover, cursor).
- Sort logic deferred — UI only for now unless wired later.


will work on the table that opens up when you press +  sign next to each link

I want the table to look not have columbs but instead look like a pleasing way to display data to a non technical person
I want it to dispaly the info I listed bellow. Make this its own feature that is called by the link-list. this same feature will also later be called on the home page. And for now just make a function that I can later call and pass is this info as an map object. for now just make one dummy object to pass in. I also dont want the keys to b displayed to the user just the values.

rating
Desription
Names
Catogries
website name


Above is Done

Now lets move on to the home page, think like ui deveoper for popular browser extensions. find the best way to organize and order these things on the homepage as well
On the home page I want the title of the extnsion
A switch feature that lets enable disable the skipping of parts of videos(will add that feature later)
a refresh button to block page elelments(will add feature later)
a minimazble table that stays same size, that will take array of strings to show users infromation I will later add, such as a video torial link, update notes...
the link-details feature box. I will use that to display info when on an added site
a clickale extnesion version hyper link. it will take me to my github

**Dev notes (proposal — not built yet):**

### In simple terms

Build out the **Home** tab as a clean extension landing page — like popular browser extensions (compact header, clear actions, info below).

### Suggested layout (top → bottom)

1. **Extension title** — e.g. “PonNew” (from manifest or static for now).
2. **Quick actions row** — two controls side by side:
   - **Skip video parts** — on/off switch (placeholder; no logic yet).
   - **Refresh / block elements** — button (placeholder; blocks page elements later).
3. **Info panel** — **minimizable** box, **fixed size** when open (scroll inside if needed):
   - Takes `string[]` later (tutorial link, update notes, etc.).
   - Collapsed = header bar only; expanded = list of lines.
4. **Link details box** — reuse **`LinkDetailsFeature`** (same as **+** expand on links):
   - Shows site info when user is on an added site (dummy/placeholder data for now).
5. **Footer** — clickable **version** link → GitHub repo URL (placeholder URL ok for now).

### Architecture sketch

- Files: `tabs/home/home.html`, `home.css`, `home.js`
- Reuse: `features/link-details/` (css + js), maybe a small `features/info-panel/` or inline in home for the minimizable string list
- Placeholder handlers: switch toggle, refresh button, version link href
- No storage / real skip-block logic yet

### Open questions

- GitHub URL for version link?
- Info panel: default expanded or collapsed?
- Link details on home: always visible or only when on a “known” site?


Now lest do the settings page
on the top of the setting page I want these settings that will be switches
ther are in this order
Under "autamticly", (but come up with a better word)
a switch that I will later make hide ads when page is opened
a switch that when set, links will open in private window
a switch that when set will close the private browser when exctenion is xed out of. and also next to it when switched on, hold x key to close, will be ungrayed out.

Next buttons that will take you to all storage

next two buttons that will allow to download all storage and upload a file back

and then a Add pasowrd button, I will implelemtn that later

and then impllement a slider that will allow the user to choose between 3 window sizes of the extension, small medium large. implement this part.

And then an info section that can be minimized that will display the info that is dsiplayed on the home page, and read me sction that can be minimized as well.

**Dev notes (summary — build popup size now; rest UI placeholders):**

### In simple terms

Build a **Settings** tab: automatic-behavior toggles at the top, storage/password buttons in the middle, a **popup size** control (**implement now**), and two collapsible sections at the bottom (**Info** and **Read me**) using the same kind of content as Home.

### Section heading (instead of “automaticly”)

Use **Automatic** or **Automatic behavior** — short and normal for extensions.

### Layout (top → bottom)

1. **Automatic behavior**  
   - **Hide ads on page open** — switch (logic later).  
   - **Open links in private window** — switch (logic later).  
   - **Close private window when popup closes** — switch (logic later).  
     - On the same row: **Hold X to close** — only active when that switch is on; **grayed out** when off.

2. **Storage**  
   - **View all storage** — button (logic later).  
   - **Download storage** — button (logic later).  
   - **Upload storage** — button (logic later).

3. **Add password** — button (logic later).

4. **Popup size** — **implement now**  
   - Slider or **Small | Medium | Large** control.  
   - Resizes the extension popup (`popup.html` / `#popup`).  
   - Parent `popup.js` may need to apply size when Settings iframe sends a message.

5. **Info** — collapsible; same lines as Home info panel.

6. **Read me** — collapsible; separate readme-style text block.

### Build now vs later

| Item | Now | Later |
|------|-----|-------|
| Popup size | Yes | — |
| Switches, storage, password | UI only | Behavior |
| Info / Read me | UI + placeholder text | Real data |

### Open questions

- Pixel sizes for small / medium / large?  
- Should size change instantly without reloading the popup?


Next changes:
All changes here will be made inside the current inner window that is under Current Site. I believe this window is both used in the show tab and main page. That is fine.
renamae Block to Filter and have a reload image on the left sisde of the button similuar to what is at the top of browser ot reload page
rename current site to Current Tab and right after it have a clickable text. so Current Tab(quick add). make sure to give it an id as I will need to access it.
in the current site window, on the bottom left, make it like this:
"edit: content(slider) skips(slider)"   "Hide(slider)" on the right side

make sure the skips slider buttons here disapers when "skip parts" toggled on at the top of the popup. after the toggle dispars when it apaers it will apear in the off state
and make sure if one of the sliders in the current site window is on the other one is grayed out. (start with both off)
when the skips toggle is turned on, make a textbox apear that spans that spans the length of this cur window
when showing this window in the Show tab, make sure the skips toggle button is hidden

**Dev notes (done):**

The **Block → Filter** change is on the top Home buttons, not inside the Current Site box.

**Outside the Current Site box**

Rename **Block** to **Filter**. Put a reload icon on the left of that button, like the browser refresh button.

Rename the heading **Current site** to **Current Tab**. Right after it, add clickable text so it reads **Current Tab (quick add)**. Give that clickable text an id.

**Inside the Current Site box** (same box on Home and Show)

On the bottom left, show **edit:** then a **Content** switch and a **Skips** switch. Put a **Hide** switch on the right.

When **Skip parts** at the top of the popup is on, hide the **Skips** switch in this box. When that switch comes back, it starts off.

Only one of these switches can be on at a time. If one is on, the others are grayed out. Start with all of them off.

When skip is turned on, show a text box that stretches the full width of this box.

On the **Show** tab, hide the skip toggle in this box.


next part
When I click the content part, for now I want to see how it would look like if that inner window then turned into the Add New window with the text in the Example site filled into the fields. Later I will make this into an edit feature.
Still keep the last line slider. so maybe embed the Add new window inside the Curreent Tab window so it replaces the page description

**Dev notes (done):**

When **content** is turned on, the Current Tab description is replaced by the **Add New** form. Example Site values are filled into the fields. The slider row stays at the bottom. Turning **content** off shows the description again.


Next Step
Bellow is for the Settings tab

remove the setting header

Do this

Automaticly, (just call it that)
(toggle) filter by Delete/Hide (make it origaly Hide but if you click on Hide it turns to Delete and so forth)
(toggle) Open (toggle) Close Private Window (make this in one line like this)
(toggle) hide removed Videos (add)

Storage
View, Save, Add File, Sinc Storage (just add the sinc Storage button )

Security,
Add Password (keep as is)

PopUpSize(keep as is)

Info

About (change from Read Me)

**Dev notes (done):**

Removed the Settings header. Automaticly section: filter-by Hide/Delete word toggle, Open and Close Private Window on one line, hide removed Videos. Storage adds Sync Storage. Security heading around Add Password. Read me renamed to About.

Now
utilizing our current file strucutre and the service worker
all me to hardcode a boolean in the service worker
if its True
load to the main page when starting up my extension
if its false
first load up a password page
if I enter the password "letmein" it then loads the main page
the password popup should be a small popup that just has room for password, a textbox

**Dev notes (done):**

The service worker picks the popup file **before** the icon is clicked, so the first paint is already the right page and size.

Hardcoded `OPEN_MAIN_ON_START` on line 1 of `background.js`. **True** = `popup.html`. **False** = `password.html`.

The manifest default popup is `password.html` (the safe locked page). The service worker calls `chrome.action.setPopup()` before an icon click to choose the correct first page. There is no wrong-sized page shown and then replaced during startup.

Password page is a small popup with one password box. `letmein` is checked in the service worker. On success, the current password popup goes to the main page and a session-only unlock is saved. Later icon clicks in the same browser session open the main popup directly.

Reload the extension after changing `OPEN_MAIN_ON_START`; otherwise Chrome can continue running the previous service-worker code.


now, I want to test out an experminet with a content script
give me a seprate contant script in its own content script folder
make sure its active on all webpages
in this content it will let me hard code an id that it will then look for in the html dom tree.
if it finds that element and detrimines its a video it will make the play bar from timestamp 10 seconds to 100 seconds an orange color.

**Dev notes (done):**

Added `content-script/video-range-marker.js` and `video-range-marker.css`. Change `TARGET_VIDEO_ID` at the top of the JavaScript file to the id you want to find.

The manifest loads the content script on all normal webpages. It verifies that the matching element is an HTML `<video>`, waits for its duration, and draws an orange timeline overlay from 10 seconds through 100 seconds (or through the end of a shorter video).

Native browser video controls do not expose individual timestamp ranges for CSS styling, so this uses a non-clickable visual overlay aligned with the native timeline. It follows page scrolling and resizing.


Now we reached a major steping stone

I we are going to start integrating my previus extension with this new UI that we have made.
make this new extension version 2.0 in manifest
version one is the one with the old UI but I want to integrate the functionality into the new version
first integrate the functionality to add in links using the Add new tab. and then the functionality to be being able to pull up those links just under show all
ignore the functianily in Add new where user is able to click '-' to hide text boxes. I will not be transfering that ability over for now
I want to see clearly what is my copied code. whenver possible put something like
#-------------------------------------------------------------- above and below functions copied over
and if entire files, put a comment up top says copeid over from this path in old extesnion

first explain to me in your wods bellow the above, and what files and functionality you will transfer over.

**Dev notes (plan — not built yet):**

### In my words

The new extension is currently a UI shell with fake data. Version 1 is the opposite: no UI worth keeping, but a complete working data layer. This step keeps the new UI exactly as it looks and puts the version 1 brain behind it.

Two slices only for now:

1. **Add New tab actually saves.** Typing a URL, names, categories, rating, and description and pressing **Add** writes a real record into Chrome storage, the same record format version 1 used.
2. **Show All actually lists what was saved.** The `www.testlink.com/testlink1..15` placeholders go away and the list is built from storage.

The `-` buttons that hid form fields in the old Add page are skipped, as you said.

Manifest goes to **2.0**.

### The one thing that has to be translated

The old form and the new form are the same five fields with different names. Everything else follows from this mapping:

| New UI field | Old form key | Notes |
|---|---|---|
| URL | `link` | run through `buildUrl` before saving |
| Names | `pons` | old side is an array, new side is one comma string |
| Categories | `cats` | same array/string split |
| Rating | `rating` | new UI shows `/10` |
| Description | `comment` | |

Version 1 stores each record under a key derived from the URL (`hk_` + checksum), keeps a master `allSyms` list, and keeps two reverse indexes (`cats` and `pons`) that map a category or name to the records using it. That index is what makes the Choose tab possible later, so I want to bring it over now rather than invent a simpler store and redo it.

### Files I copy from version 1

**`version 1 extension/background.js`** — the data layer, the bulk of the work. Functions coming over:

- Storage wrapper: `myStorage`, `doStorage`, `makeInput`, `inner`
- Key routing: `syncKeys` / `localKeys` / `moveKeys`, `decideStore`, `breakUpKeys`, `getUserSettings`, `setDefualt`
- Key hashing: `getHash`, `addUpStr`, `hashCode`
- Obfuscation: `shuffle` / `scramble`
- Writing: `addNewForm`, `addCats`, `addToCats`, `editStorage`
- Reading: `getForms`, `getFormIds`, `getAllCats`, `getCatsDic`
- Deleting and hiding: `removeForms2`, `remCats`, `removeVal`, `hideForm`

**`version 1 extension/jsCommons/CommonFuncs.js`** — only the URL helpers: `stripUrl`, `buildUrl`, `getUrlObj`, `strToArr`.

Not copied: `Classes.js`, `DropDown.js`, all of `jsPopUps/`, all of `htmlPopUps/`, `curr_css/`. That is old UI, and the new UI already replaces it. `getUnion` and the login/incognito/sync-storage functions stay behind for now and come over when Choose, Settings, and password get wired up.

### Where the copied code lands

Version 1 used ES module `import`. The new service worker is a plain MV3 worker. Rather than convert the old code, `background.js` will pull the copied files in with `importScripts()`, which keeps them intact and keeps the copy markers honest:

- `legacy/v1-storage.js` — copied storage and record functions
- `legacy/v1-url.js` — copied URL helpers

Both get a header comment naming the original path, and each copied function keeps a `#----------------` banner above and below it.

### New code I write (not copied)

- `manifest.json` — version `2.0`, register the legacy scripts.
- `background.js` — new message handlers on top of the copied layer: add a record, list all records, check whether a URL is already added, remove a record.
- `features/add-item/add-item.js` — **Add** and **Clear** stop being empty stubs; prefill the URL with the current tab; show "already added" in the status line.
- `tabs/add-new/add-new.js` — pass the real handlers in.
- `tabs/show/show-all/show-all.js` — replace `EXAMPLE_LINKS` with a storage read.
- `features/link-details/link-details.js` — the expanded `+` panel shows the record's real rating, description, names, categories, and site name instead of `getDummyDetails()`.

### Your answers

1. Keep the scrambling. Focus this pass on making the UI do something real; the backend gets modernized later.
2. Start with empty storage and test by adding and viewing new links.

**Dev notes (done):**

Manifest is now version **2.0**.

Copied code lives in `legacy/`, nothing copied is mixed into new files:

- `legacy/v1-url.js` — from `version 1 extension/jsCommons/CommonFuncs.js`, the four URL helpers.
- `legacy/v1-storage.js` — from `version 1 extension/background.js`, the storage and record layer.

Both files start with a header naming the original path and end with an "end of copied code" banner. Two changes were needed to make the copied code run: `export` keywords removed, and `getHash` now calls the local `getUrlObj` instead of `Common.getUrlObj`. Both are commented in place.

`background.js` pulls them in with `importScripts()` and adds five new messages: add a record, list all records, check if a URL is added, remove a record, get the current tab URL. The field translation (`url→link`, `names→pons`, `categories→cats`, `description→comment`) lives in `toStoredForm` / `toPopupForm` there.

Add New now saves for real. It prefills the URL with the current tab, the line above the URL box says **No link yet / New link / Already added**, and the line under the buttons confirms **Saved.** Adding a URL that already exists is refused rather than duplicated, which is version 1's behavior.

Show All now reads storage instead of the fake `testlink` list. Empty storage shows a short message. The `+` panel shows that record's real rating, description, names, categories, and site name. The `x` deletes the record when the link is not open in a tab.

Not wired yet: Choose, the edit form inside the `+` panel (its Add button will just report "already added"), Settings, and the `-` hide-field buttons you said to skip.

### Recommendations — clear ways to simplify the backend later

Moved to `recommendations.md`. Revisit at the end. Do not change storage machinery until then.

Next: transfer the rest of the functionality first, change the logic afterwards.

**Dev notes (done — Choose tab):**

`getUnion` is now copied into `legacy/v1-storage.js` alongside the rest, same banners.

The Categories and Names columns are built from storage instead of the Beethoven/Mozart sample lists, using version 1's `getAllCats`, which already sorts by how many links use each label and pushes "None" to the bottom. Empty columns say "Nothing saved yet".

**Show picked** sends the checked labels to `getUnion` and renders whatever comes back, grouped exactly the way version 1 grouped it: links that share the same combination of labels appear under one heading like `Rock, Beethoven`. Checking nothing shows everything, which is also version 1's behavior. The `+` panel and the `x` work the same as in Show All.

New shared file `features/link-list/link-records.js` holds the popup-side message names, the `sendMessage` wrapper, and the record-to-details mapping, so Show All and Choose no longer carry two copies of the same code.

next step( these are done)
you see how add new has a class that is able to make the drop downs for items seen previusly, and how when you press enter or , it moves over the text to the right side, when then the user can x it out. Using my class that has that functionality, implement that part.
Also implement the url field part, that it has shadow text, and also how user is able to see text above the url such as Adding for Current Tab

**Dev notes (done — Names / Categories dropdown):**

This is the `ShowMenu` class from `version 1 extension/jsCommons/DropDown.js`. It was rewritten rather than copied, because version 1 wired it to fixed element ids (`ponsLi`, `chosenPons`, `catsLi`, `chosenCats`) that the new markup does not have. The behavior is the same:

- The Names and Categories boxes show a dropdown of everything already saved, pulled from `getAllCats`, sorted the same way as the Choose tab.
- Typing filters the list. Clicking an entry moves it to the right as a chip and takes it out of the list.
- Enter or a comma moves whatever is typed over to the right as chips, splitting on commas. Enter on an empty box still moves to the next field.
- Clicking a chip removes it and the entry returns to the dropdown.
- `none` never appears as a suggestion, and an empty field still saves as `None`, same as version 1.
- Text typed but not committed is still picked up on Add, which is what version 1's `addfinalCats` did.
- The menu shows only while the box is clicked into and either the pointer is inside the box or menu, or something is typed. Hovering the chips or the empty space beside the box does not count, and scrolling away closes it.

Suggestions are requested once per page rather than once per form, since Show All draws a hidden form inside every link row.

**Still open on the URL field:** the current tab URL is filled in as real text, not shadow placeholder text, and the line above the box reads **No link yet / New link / Already added** rather than version 1's **Adding for Current Tab / Tab Added / this url has been added**. Say the word and I will switch it to the version 1 wording and use a true placeholder.


next steps
lets implement edit
make it so user can edit link as well(this is a new functionaly I want to add)
make another form like I have in my old version with edit and use that for edit content
there will be no save button, it will be saved if user toggles the switch back off
there will be a cancel, and delete button though.
make the edit funciality work

**Dev notes (done — edit):**

The **content** toggle in a link's `+` panel is now a real editor. Turning it on swaps the details for an edit form built from the same `AddItemFeature`, in a new `mode: "edit"`, which mirrors version 1's `popUpEdit.html`:

- The URL shows as a plain line instead of an input, because version 1's edit page showed it as a label and the record key is derived from it.
- Names and Categories keep the dropdown and chips, pre-filled with the record's current values.
- The Add and Clear buttons are replaced by **Cancel** and **Delete**.

There is no save button. Turning the toggle back off is what saves. **Cancel** turns the toggle off with saving suppressed, using a `skipEditSave` flag the toggle handler checks and clears. **Delete** removes the record outright.

Saving reuses version 1's approach from `updateForm`: `removeForms2` on the old record, then `addNewForm` with the new values, so the category and name indexes rebuild themselves. That is the new `ponnew-update-form` message in `background.js`.

The details panel does not own the list it sits in, so after a save or delete it fires a `ponnew-records-changed` event on the document. Show All and Choose both listen and reload, which is why an edited link's row and the Choose columns update straight away.

**Worth knowing:** because an update deletes and re-adds, a failure partway through the copied `remCats` (recommendation 3 above) could drop the record. Fixing that is part of the backend simplification pass, not this one.


next steps
now lets implement the hide feature. when hide is turned on, make sure it saves in backend that hide is turned on and just the way it works in my last version code, make sure that hidden links dont show up in show

**Dev notes (done — hide):**

The **Hide** toggle now calls version 1's `hideForm`, already sitting in `legacy/v1-storage.js`, through a new `ponnew-hide-form` message. Nothing new was written for the storage side. That function does what it always did: hiding runs `remCats` to pull the record out of the `cats` and `pons` indexes and flips `hideForm` to true on the record, and unhiding runs `addCats` to put it back. The link itself is never deleted, so its rating, names, and description survive being hidden.

Because Choose and **Show picked** are built out of those two indexes, hidden links disappear from them for free, exactly as in version 1. Show All is the one place that reads `allSyms` directly, so it filters `hideForm` records out itself.

The toggle reads its starting position from the record, so a hidden link opens with **Hide** already on. The existing exclusivity rule then greys out **content** and **skips**, which lines up with version 1 hiding the edit button on a hidden form.

The toggle does not fire `ponnew-records-changed`, unlike edit and delete. Reloading the list would yank the row out from under the toggle that was just clicked. The row stays put and simply is not in the next fetch, so it is gone the next time Show All loads.

**Where you unhide:** Home's Current Tab still shows a hidden record, since it looks the record up by URL rather than through the lists. Sitting on that page and switching **Hide** back off brings the link back. Version 1 also had the All Storage page listing hidden links with a `(hidden) show` button. There is no equivalent page here yet, so a link hidden while you are not on it is only reachable by visiting it again.


next steps
look at how in show version one makes the link string to display that is clickable on. make that that, but just dont include the 3 dots at the end

**Dev notes (done — link line):**

Rows in Show All and Choose used to print the raw URL. They now print version 1's line from `addFormStr` in `Classes.js`: rating, then the comment followed by a colon, then names, then categories, then the site name in brackets, cut off at 38 characters. The `..` version 1 stuck on the end when it ran over is left off, as asked.

The line is built in `LinkRecords.toLinkItem`, next to `toLinkDetails`, since both turn a stored record into something the UI shows. Rows can now be handed to the list as `{ url, text, title }` objects instead of plain URL strings; plain strings still work, so the demo page is untouched.

Version 1's `pons !== 'None'` check only caught the exact spelling, and used lowercase `'none'` for categories. The shared `dropPlaceholder` is used instead, so any casing is dropped.

Turning **content** on used to scroll the whole page to the bottom, which was right on Home, where the panel is the last thing there, but wrong in Show All, where it flew past the row being edited to the end of the list. It now scrolls the details panel itself into view with `block: "end"`, so it stops with the bottom of the panel — the edit line under the form — at the bottom of the window. An 8px `scroll-margin-bottom` keeps it off the edge.

Because the URL is no longer on the row, hovering shows it: version 1 put the full untruncated line in the tooltip and fell back to the URL when a record had nothing written on it, and that is kept. A quick-added link therefore reads just `(youtube)` with the URL on hover.


next steps
for user simplicity make it so hovering on left of show tab you can catch more then just that one character to pull up the "+", make it 3 character on the left
next make it so you can only edit one piece at a time. if you click on another edit toggle, it will save whatever is in the previous one. so you can only ever have one instance of something being edited.

**Dev notes (done — `+` catch area, one editor at a time):**

The `+` button is invisible until the pointer is on it, so it has to be found by feel. It keeps its 18px box, but a `::before` on it now stretches the area that counts as hovering it out to 30px, roughly three characters of the line. Nothing about how it looks changed.

For editing, `link-details.js` keeps one `openEditPanel` between all the panels on the page. Turning **content** on closes whichever one was open first, through the same `closeEditView` that Cancel uses, so the earlier form saves on its way out. Two forms can no longer be open at once.

The close intent moved off `panel.dataset.skipEditSave` and onto a `panel.editCloseIntent` object, because there are now two things to say rather than one: whether to save, and whether to reload the lists afterwards. A switch between rows saves without reloading, since a reload would rebuild the list and throw away the form that was just opened. Toggling off by hand still reloads as before.

Instead of a reload, that row redraws its own clickable line from the values that were just saved, running them back through `LinkRecords.toLinkItem`. So the line updates on the spot while everything else on the page waits for the next load.

`openEditPanel` is checked for `isConnected` before use, since a reload replaces every panel and would otherwise leave it pointing at a detached one.


next steps
if the plus sign gets minimized at all save it. later we will implement saved states so if you close out or switch between tabs when user returns back to tab it will give them back the same state.

**Dev notes (done — save on collapse):**

Minimizing the `+` now saves whatever is in the open editor, including when a different row's `+` is opened and this one has to close to make room. It does not turn the **content** toggle off. The form stays in edit mode, just hidden, so expanding the same row again is still the same editor. The clickable line updates the same lazy way as when switching editors.

That is also the shape later saved-states can sit on: collapsing is a save, not a cancel, and the panel keeps its toggle positions. Restoring those across a closed popup or a tab switch is not in this pass.

The collapse save left the editor open, and a tab switch unloaded the iframe before the write landed. Both of those are gone.

next steps
if tabs are switched save as well and make sure the state is now is not in editing when returning back

**Dev notes (done — save on leave, never return mid-edit):**

Leaving an editor now always saves and turns **content** off. That happens when the `+` is collapsed, when Show switches between All and Choose, when the popup tabs change, and when the popup is closed. `flushOpenEdit` reads the form and sends `ponnew-update-form` before the iframe `src` is replaced, so the write is not killed by the unload. `pagehide` is a backup for anything that tears the page down without going through those click handlers.

Coming back is a fresh page, so the form is details, not edit. Expanding a collapsed row is the same: the toggle is already off.

next step.

When you click out of extension or it closes, using my current save state method, save the exact current state and take me back to the tab, and scroll pos. If I am in editing leave it in editing
If I x out of the info section in the main page, dont show it again ever

you might need to add a bit more things to save which toggles are curently on and so forth.
if there is a better way of doing save states let me know as well.
make sure the functioanlity allows me to add more items to the save state as I make them

**Dev notes (done — named UI state):**

Version 1 stored a positional array under the popup filename. That is not used. The new UI is one shell with iframes, and a list of anonymous values cannot grow without breaking old saves.

`features/ui-state/ui-state.js` talks to three background messages: get, patch, and clear. Patch merges a named object in `chrome.storage.session`. `scroll` is deep-merged so one page does not wipe another. Adding a key later is `UiState.patch({ newKey: value })` and a read of that key on restore. `UiState.clear()` drops the session object and is the hook for the later X-out / logout path, which should open Home and not restore other tabs.

`infoDismissed` is the one lasting preference. It lives in `chrome.storage.local`, so closing Chrome does not bring the Home info panel back. Clear does not touch it.

On click-away or close, the popup snapshots first (tab, scroll, expanded row, edit toggles, Choose checks) and then flushes the form, so an in-progress edit is both saved and still open when the icon is clicked again. Switching tabs inside the popup still saves the record and comes back not editing.

Restored on reopen: top tab, Show All / Choose, scroll, which `+` is open, content / skips / hide, Home Skip parts, Choose's checked labels and picked list. Reload the extension once so the service worker picks up the new messages.

A hidden row is written again on close (`flushHidden`) so a click-away cannot beat the original hide message. Updating a record now keeps `hideForm`, because the old delete-and-re-add path was resetting it to false. Restore will not reopen a hidden `+`. Hide only affects Show All and Choose. Home's Current Tab still shows a hidden record, with **Hide** already on, so it can be turned back off there.

Turning **content** on writes `editing` / `editUrl` / `expandedUrl` immediately, so a click-away (soft close) does not depend on reading a dying iframe. Soft close flushes the form but keeps that editing flag. The top-right **x** is the hard close for now: it clears `editing`, so the next open is not mid-edit. Switching tabs inside the popup still leaves edit mode.

**UI rule:** two visual updates in a row is a pop-in. One click should land on the end state. Save and list reloads stay off-screen. See `.cursor/rules/no-ui-popin.mdc`.

**Dev notes (tried — jumping scrollbar, not done):**

Scroll is saved per page in session UI state and in `sessionStorage`. On load we turn off the browser's own scroll restore and set `scrollTop` ourselves.

We hid each page until that scroll was set, then showed it. A CSS class was too late, so the hide is now in the first `<style>` in `<head>`. `visibility: hidden` stops the browser from applying scroll until the page is shown, so the bar still appears at the top and then jumps. `opacity: 0` was tried so scroll could be set while the page was still invisible.

Tab switches keep the current iframe on screen and load the next one off-screen (`features/ui-state/frame-swap.js`). The swap happens only after the new page says it is ready.

The popup itself does not scroll. The only bar is the iframe under Show / Add New / Settings. That outer popup bar is fixed. The thumb still jumping is left for later.


next part(this part done for now)
implement newset feature
under show I have an option rating or newest
you see how it currently sorts by rating after sorting by catogries/names
newest will sort by the order the video was added instead
how can I do this so if a link is removed, everything after it would shift down to fill its place, but also to sort based on when the links are addded. I dont want it to push something to the top just cause its been edited. first lets discuss with the data sturcutres that we currently have here a good way to get this done. I am not worried about time complexity here, since delete can take a bit longer, and a user will average out around 200 links at once

**Dev notes (done — Newest vs Rating):**

No timestamps. `allSyms` already is add-order: `addNewForm` pushes, `removeForms2` drops that id and keeps the rest in place (array → Set → array, Set keeps insertion order). Chrome `storage.get` does not keep that order, so after a fetch we sort against `allSyms` ourselves.

**Rating** is still `b.rating - a.rating`, same as version 1. **Newest** is later `allSyms` index first. Choose still groups by names/categories first; only the sort inside each group changes. Hide is still a filter, not a sort.

Edit used to delete-and-re-add, which `push`ed the id to the end and made an edit look newest. `updateStoredForm` now remembers the index, removes, and `addNewForm(..., atIndex)` splices it back. A new add still goes on the end.

The ˅ menu writes `sortMode` into session UI state. Show All and Choose read it on load and listen for `ponnew-show-sort`, so switching the menu rebuilds the list once in the new order. Reload the extension once so the service worker has the new `getForms` / `getUnion` / `addNewForm` signatures.



next part
under settings lets take care of storage
for now using my method from version one lets implement the Add file, and save fucntianlity. basicily this is to put data to file and uload from data. Also let me know if there is a better way of doing this
next view storage. similar to how I have, I want to be able to view all storage
have this storage open up its own window, still place this window under the 3 tabs
in this window I want to have all the functainlity as I do under the all storage section of my version one.
if you have a diffrent way to format it, try it out.
and have a back button to go back to the settings page too.

**Agreed before coding:**

Save / Add File use version 1's readable text file (magic header, labeled fields, dashed separators), not JSON, so old `ponzta_file.txt` backups still import. Merge on upload: skip URLs that are already saved, then show a status line like version 1 (`All links added`, or the rejected URLs, or `incorrect or missing fileCode`).

Delete All wipes link data only (`allSyms`, forms, cats, pons). Password, settings, and `infoDismissed` stay. A second click confirms before that wipe.

**Save without `downloads` permission:** the page builds the text in memory as a `Blob`, `URL.createObjectURL` turns that into a temporary local URL, a hidden `<a download="ponzta_file.txt">` is clicked so the browser's normal save/download runs, then the object URL is revoked. No `chrome.downloads` API and no extra manifest permission.

**Dev notes (done — Settings storage):**

Save writes version 1's `ponzta_file.txt` (header `v1_t5s9a1e6xm`, `url` / `names` / `cats` / `rating` / `descript` / `skips` / `hidden`). Hidden links and skip ranges are included. Add File parses that same text, merges with `addNewForm`, and prints `All links added`, `rejected links` plus the URLs, `incorrect or missing fileCode`, or `File size too large`.

View is its own page under the Settings tab (`tabs/settings/storage/`), not a nested iframe. Back returns to Settings. `settingsView` is in session UI state, so a click-away on View reopens View.

The list shows every record, including hidden (muted, with Show). Each row is a checkbox, the same 38-character line as Show, and Hide/Show in place. Delete checked removes the selected ids. Delete all links asks for a second click (`Click again to confirm`) and only clears link data, not password or settings.

Reload the extension once so the service worker has `get-storage-forms` / `import-forms` / `clear-link-data`.

**Dev notes (done — one owned private window):**

The Home **Private** button asks the service worker to open or focus a single incognito window whose id is stored in `chrome.storage.session` (`ponnew-private-window-id`). It never picks some other incognito window. If that window is closed, the id is dropped and the next click creates a new one. If the popup is already in that window, Private is disabled.

Settings **Open links in Private Window** writes `userSettings.autoPrivate`. Link clicks and Open selected then go through `ponnew-open-urls`: off → tabs in the current window; on → create the owned private window if needed, otherwise add tabs there and focus it.

Manifest is `incognito: spanning` so one service worker can own that window from both sides. Allow the extension in Incognito (`chrome://extensions` → PonNew → Allow in Incognito) or Chrome will refuse to create the window.

**Dev notes (done — password, private close, log-off):**

Settings password is version 1’s flow without the add/remove/cancel state machine: no password → **Add Password** (two matching boxes + Set); password set → **Remove Password** (no old password) and **Change Password**. Stored as `userPswd` with the same `hashCode`. **x** sets `loggedOn` false; next icon click is `password.html` if a password exists, else the main popup. Unlock is Enter only.

**Close Private Window** on **x** closes the tracked window only if it is incognito. Log-off also runs when that tracked window is closed, and on screen lock (`idle` `locked`) but not on the wake-up `locked` Chrome fires after sleep. After 60s idle the open popup is closed (version 1 `closePopUps`), so it is gone before suspend rather than after resume. A new browser window closes the popup on the old window (click-away, not **x**).

**Dev notes (done — skip overlay, first content-script pass):**

Site layout lives in `content-script/sites.json`: `sites[]` → `host` / `path` → `parts.seek` (`video`, `seekBar`, `seekContainer`, `color`, `opacity`). Add another site by copying that object. The overlay is drawn on the page’s own seek bar, not a fake one.

The content script (`content-script/video-only-mode.js`) bails after one check if: the extension is logged off (password set and `loggedOn` false), the stripped URL is not in that JSON, or **Skip parts** is off. No 100ms poll in those cases. Logged off or Skip parts off also stops a run that already started. Skip parts on waits for the video/bar, then polls; turning it off stops that.

**Skip parts** (`userSettings.skipParts`) is lasting and survives log-off. It is the master switch: overlay, playback skip, and the edit-skips control. **Edit skips** is one session flag (`ui.skipsOn`), shared across popup tabs and video pages, cleared on log-off and when Skip parts is turned off. **Content** edit is still per-link (`editUrl`); it is not shared, but it can be on at the same time as edit skips.

Timestamps are stored on the saved link’s form object in lasting storage. That object is keyed by `symId` (`getHash` of the built URL) and holds `link`, `pons`, `cats`, `rating`, `comment`, `hideForm`, `symId`, and `seeker`. `seeker` is the skip list, same shape as version 1: `[[[startSeconds, "mm:ss"], [endSeconds, "mm:ss"]], ...]`. Written with `ponnew-set-seeker` (content script after draw/remove, or popup chip click). They travel with that form in `ponzta_file.txt` (`skips:`). Only saved links get ranges; unsaved pages do not persist. Overlapping ranges merge (sort by start, glue if they touch). Shorter than 0.5s is ignored.

Draw: hold **C** and drag on the bar, or two quick presses then drag. Two full clicks on orange remove that range. Chips under edit skips (`[start-end]`) remove the same way. While edit skips is on, playback only jumps if current time is at the start of a range; with edit skips off, anywhere inside the range jumps to the end.


------------------------------------------------
bellow this line untill further notice we are going to be building out chrome storage from blank file.
create a new chrome storage folder. for now only make edits in there on the code. you can continue to edit prompt.md too.

First of give me a good plan on the architecutre behind this sync storage that deals with the chrome storage rate limts/ qoutas, and is reliable

its fine if the extension is synced only apon login and log of

Your Response Bellow:

**Plan — Chrome storage (local working copy, sync snapshot on login / log-off)**

Hard limits we have to design around (`chrome.storage.sync`):

- **100 KB total** (`QUOTA_BYTES` = 102,400), measured as JSON of every value plus key length.
- **8 KB per key** (`QUOTA_BYTES_PER_ITEM` = 8,192). One object with all links will fail as soon as it grows.
- **512 keys max.**
- **120 writes / minute**, **1,800 / hour**. Fine if we only write on login/log-off; fatal if every skip-range edit hits sync.
- **Local** is ~10 MB and has no 8 KB item cap. That is the working store.

**Rule:** local is what the app reads and writes during a session. Sync is only a snapshot of that working copy, taken on extension **log-off** and applied on **login**. Chrome still replicates `storage.sync` in the background; we just do not touch it on every save.

```
  login  →  read sync snapshot (if complete) → write into local
  session → all CRUD on chrome.storage.local only
  log-off → pack local → chunk to ≤8 KB → write sync, then mark complete
```

**What goes in the snapshot:** link forms (including `seeker`), `allSyms` order (or derive it from an array), settings (Skip parts, private, sort, …). **What stays out of the blob:** `userPswd` as its own small sync key so another device can unlock before links load; session UI (`skipsOn`, which tab, scroll) stays in `chrome.storage.session` and is not synced.

**Chunking (the 8 KB problem):** one JSON payload, split into `c0`, `c1`, … strings, each `JSON.stringify(chunk).length + key.length < 8192` (leave a little headroom). Short keys. A **manifest** key holds `{ v, generation, chunks, bytes, hash, status }`. Write chunks first, **manifest last** with `status: "complete"`. If log-off crashes mid-write, login sees `status !== "complete"` (or a stale generation) and keeps the previous good snapshot / local. Never use one `hk_*` key per link in sync — that is hundreds of writes and quota noise.

**100 KB ceiling:** ~200 links with skip ranges can exceed this. Measure with `getBytesInUse` before commit. If over quota, do not write a partial snapshot; leave the last complete one and surface that Save-to-file is the backup. Optional later: compress the payload before chunking (Caesar does not shrink it).

**Conflicts (two machines):** last **complete log-off** wins on the next login, unless local is newer than the snapshot (crash before log-off) — then keep local and push on this log-off. No merge of individual links in v1 of this rewrite; merge is how indexes rot.

**Login/log-off only** keeps us far under write-rate limits (a handful of `set`s, twice per session). During the session, skip edits, Add, Hide all hit local and stay fast.

**New code lives in `chrome-storage/` only** until this rewrite replaces `legacy/v1-storage.js`. Same logical record per link; indexes can be rebuilt from the forms in memory (see `recommendations.md`). Wire-up to the rest of the extension comes after the folder can round-trip a snapshot.

Say if this snapshot-on-lock model is what you want, then we start the folder.


My updates

Here are the full notes with the decisions you've made incorporated.

Chrome storage.sync Synchronization Plan
1. Storage limits

Use Chrome storage.sync as the cross-device storage layer.

Current relevant limits:

Total storage: 102,400 bytes (~100 KB)
Maximum per item: 8,192 bytes
Maximum items: 512
Write limits apply to set(), remove(), and clear() operations.
One set() call can contain many keys, so multiple blocks can be written in one operation.
2. Main data storage

The extension's main data will be converted into a serialized string.

URLs will be optimized/compressed manually because they are expected to consume most of the storage.

The goal is to keep the resulting data ASCII-based where practical.

ASCII characters use 1 byte in UTF-8.
This makes storage size predictable.
No general-purpose compression is necessary initially.
3. Split data into blocks

The serialized data will be divided into consecutive blocks.

Target approximately 85% of the per-item limit:

8,192 × 0.85 ≈ 6,963 bytes

So each data block will target roughly 6.9 KB.

Keys will be sequential:

data_0
data_1
data_2
data_3
...

The 85% target leaves room for key/serialization overhead and avoids operating right at Chrome's limit.

4. Settings

Settings will be stored separately using individual keys.

For example:

setting_darkMode
setting_notifications
setting_autoSync
...

The extension expects fewer than 50 settings, and the settings themselves are expected to be very small.

This means there is no reason to include settings inside the large data blocks.

Advantages:

Individual settings can be updated independently.
No need to rebuild the main dataset when one setting changes.
Keeps the main data structure simpler.
5. Metadata

Store metadata describing the main dataset:

checksum
characterCount
blockCount

Example:

checksum:       <64-bit hash>
characterCount: 89432
blockCount:     13
Checksum

Use a 64-bit non-cryptographic hash.

Purpose:

Detect incomplete synchronization.
Detect missing blocks.
Detect blocks from different versions being mixed.
Detect other accidental inconsistencies.

It does not need to be cryptographically secure because this isn't a security mechanism.

8 bytes is preferred over 4 bytes because it gives a much lower accidental collision probability while adding only 4 bytes.

6. Total-storage safety limit

Don't attempt to use the full 102,400 bytes.

Target approximately 90% total utilization:

102,400 × 0.90 = 92,160 bytes

The extension should calculate the resulting storage requirement before syncing.

If the data would exceed the chosen limit, don't push the new dataset to storage.sync.

The ~95% threshold discussed earlier can also be used as an absolute cutoff, but ~90% is a safer normal target.

Remember that total usage includes:

Data blocks
Block key names
Checksum
Metadata
Settings
Other keys stored by the extension
7. Writing the data

Whenever possible, put the complete dataset into a single:

chrome.storage.sync.set(...)

call.

For example:

data_0
data_1
data_2
...
data_12
checksum
characterCount
blockCount
setting_1
setting_2
...

Multiple keys inside one set() call count as one write operation, while the size of all the stored data still counts toward the total storage quota.

8. Loading synchronized data

When the extension starts or needs to retrieve synchronized data:

Read metadata
      ↓
Read blockCount
      ↓
Retrieve data_0 ... data_N
      ↓
Reassemble blocks
      ↓
Check characterCount
      ↓
Calculate 64-bit hash
      ↓
Compare with stored checksum

If everything matches:

VALID
 ↓
Use synchronized data

If anything doesn't match:

INVALID
 ↓
Discard synchronized snapshot
 ↓
Keep existing local data
 ↓
Tell user:
"Data could not be synced. Please try again."
9. Why the checksum is important

Because the blocks are separate keys, there's a possibility that a device could temporarily receive a mixture of old and new blocks.

For example:

data_0 → NEW
data_1 → OLD
data_2 → NEW

The checksum of the reconstructed data won't match the metadata checksum.

Therefore:

Never trust the synchronized blocks until the complete dataset passes validation.

10. Conflict strategy

Don't implement complicated conflict resolution initially.

Assumption:

Users are unlikely to actively use the extension on two computers simultaneously.
Occasional synchronization inconsistency is acceptable.
If an inconsistent snapshot is detected, reject it and ask the user to retry.

This keeps the implementation much simpler than building a full versioning/merge system.

11. Expected capacity

At approximately 90% total utilization:

~92 KB available

After accounting for metadata, settings, keys, etc., target roughly:

~90,000 ASCII characters

If an average stored item is approximately 200 characters:

90,000 / 200 ≈ 450 items

So a reasonable design target is approximately:

~450 items

rather than trying to guarantee the absolute maximum.

Overall architecture
                chrome.storage.local
                       │
                       │
                       ▼
                Main extension data
                       │
                       ▼
                  Serialize
                       │
                       ▼
                 Optimize URLs
                       │
                       ▼
                 ASCII string
                       │
                       ├──────────────┐
                       │              │
                       ▼              ▼
                  64-bit hash    character count
                       │
                       ▼
                 Split into blocks
                       │
             ┌─────────┼─────────┐
             ▼         ▼         ▼
          data_0    data_1    data_2 ...
             │         │         │
             └─────────┼─────────┘
                       ▼
                 block count
                       │
                       ▼
              chrome.storage.sync
                       │
              + individual settings

And on another computer:

chrome.storage.sync
        │
        ▼
   Read metadata
        │
        ▼
   Read all blocks
        │
        ▼
    Reassemble
        │
        ├── character count OK?
        │
        └── 64-bit hash OK?
                │
          ┌─────┴─────┐
          ▼           ▼
        YES           NO
          │           │
       Accept       Reject
          │           │
          ▼           ▼
      Use data     Keep local
                  data + retry

Overall goal: keep the system simple, use storage.sync efficiently, stay comfortably below its quotas, and use the checksum as a lightweight integrity check rather than building a complicated distributed synchronization system.

And
an editing flag can be a simple distributed lock for your use case, and it makes your architecture cleaner.

The basic flow could be:

Computer A wants to edit
Reads editing.
If false, sets editing = true.
Makes its changes locally.
Writes the updated blocks + metadata.
Sets editing = false.
Computer B wants to edit
Sees editing = true.
Doesn't modify the synced dataset.
Waits/retries until the lock is released

Also
on logof the local storage discrempcies beat out
on login in the sync storage discreponcies win out
discrempecies are if both have the same link but diffrent data for same links saved